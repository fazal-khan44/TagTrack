import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { Subscription } from '../models/Subscription.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { TrialClaim } from '../models/TrialClaim.js';
import { EmailOtp } from '../models/EmailOtp.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  generateOpaqueToken,
  generateSlug,
  getRefreshCookieOptions,
  sha256,
  signAccessToken,
} from '../utils/crypto.js';
import { logAudit } from '../middleware/audit.js';
import { ensureDefaultPlans, getSubscriptionSnapshot } from '../services/subscriptionHelper.js';
import { isBrevoConfigured, sendEmail } from '../services/email.service.js';

const REFRESH_COOKIE_NAME = 'sl_refresh';

export async function verifyAndConsumeOtp({ email, purpose, otp }) {
  const record = await EmailOtp.findOne({
    email: String(email || '').trim().toLowerCase(),
    purpose,
    consumedAt: null,
    expiresAt: { $gt: new Date() },
  }).sort({ createdAt: -1 });

  if (!record || record.otpHash !== sha256(String(otp || '').trim())) {
    throw new AppError('Invalid or expired OTP code. Please request a new OTP.', 400, 'INVALID_OTP');
  }

  record.consumedAt = new Date();
  await record.save();
  return true;
}

export const sendOtp = asyncHandler(async (req, res) => {
  const { email, purpose = 'SIGNUP' } = req.body;
  const existingUser = await User.findOne({ email });

  if (purpose === 'PASSWORD_RESET') {
    if (!existingUser || !existingUser.isActive) {
      throw new AppError('No active account found with this email address.', 404, 'USER_NOT_FOUND');
    }
  } else if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Invalidate prior unused OTPs for this email + purpose
  await EmailOtp.updateMany(
    { email, purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );

  await EmailOtp.create({
    email,
    purpose,
    otpHash: sha256(code),
    expiresAt,
  });

  const subject =
    purpose === 'PASSWORD_RESET'
      ? 'TagTrack Password Reset OTP'
      : purpose === 'STAFF_CREATE'
      ? 'TagTrack Staff Email Verification OTP'
      : 'TagTrack Shop Admin Signup OTP';
  const descriptionText =
    purpose === 'PASSWORD_RESET'
      ? 'Use this code to reset your TagTrack account password:'
      : purpose === 'STAFF_CREATE'
      ? 'Use this code to verify your new staff account email:'
      : 'Use this code to verify your email and create your shop:';
  const text = `Your TagTrack verification OTP is ${code}. It expires in 10 minutes. If you did not request this, ignore this email.`;
  const html = `<div style="font-family:Arial,sans-serif;padding:20px;color:#111"><h2 style="margin:0 0 8px">TagTrack Verification</h2><p style="margin:0 0 16px;color:#555">${descriptionText}</p><div style="display:inline-block;padding:12px 24px;font-size:24px;font-weight:700;letter-spacing:6px;background:#E8E6DF;border-radius:8px">${code}</div><p style="margin:16px 0 0;font-size:12px;color:#777">This code expires in 10 minutes.</p></div>`;

  let deliveryMode = 'preview';
  if (isBrevoConfigured()) {
    await sendEmail({ to: email, subject, text, html });
    deliveryMode = 'brevo';
  }

  res.json({
    ok: true,
    deliveryMode,
    message:
      deliveryMode === 'brevo'
        ? `6-digit OTP sent to ${email}.`
        : `OTP generated for ${email} (configure Brevo to send live emails).`,
    ...(deliveryMode === 'preview' ? { devOtp: code } : {}),
  });
});

async function issueSessionTokens(user, req, res, familyId = null) {
  const accessToken = signAccessToken(user);
  const rawRefresh = generateOpaqueToken(48);
  const tokenHash = sha256(rawRefresh);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId: familyId || generateOpaqueToken(16),
    userAgent: req.get('user-agent') || '',
    ip: req.ip || '',
    expiresAt,
  });

  res.cookie(REFRESH_COOKIE_NAME, rawRefresh, getRefreshCookieOptions());
  return accessToken;
}

export const signup = asyncHandler(async (req, res) => {
  const {
    shopName,
    businessType = '',
    gstNumber = '',
    shopAddress = '',
    city = '',
    taxPercent = 0,
    name,
    email,
    otp,
    phone,
    password,
    currency,
  } = req.body;
  const normalizedPhone = phone ? phone.replace(/\s+/g, '') : undefined;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
  }

  // Verify email OTP before creating shop & admin account
  await verifyAndConsumeOtp({ email, purpose: 'SIGNUP', otp });

  const emailHash = sha256(email);
  const phoneHash = normalizedPhone ? sha256(normalizedPhone) : undefined;

  // Enforce one free trial per verified email/phone
  const existingClaim = await TrialClaim.findOne({
    $or: [{ emailHash }, ...(phoneHash ? [{ phoneHash }] : [])],
  });
  if (existingClaim) {
    throw new AppError(
      'A free trial has already been used with this email or phone number.',
      409,
      'TRIAL_ALREADY_CLAIMED'
    );
  }

  await ensureDefaultPlans();
  const trialPlan = await Plan.findOne({ code: 'TRIAL' });
  if (!trialPlan) {
    throw new AppError('Trial plan is not configured', 500, 'PLAN_MISSING');
  }

  const shop = await Shop.create({
    name: shopName,
    slug: generateSlug(shopName),
    businessType,
    gstNumber,
    address: shopAddress,
    city,
    currency: currency || 'INR',
    phone: normalizedPhone || '',
    settings: { taxPercent: Number(taxPercent) || 0 },
  });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    shopId: shop._id,
    name,
    email,
    phone: normalizedPhone,
    address: shopAddress,
    designation: 'Owner / Admin',
    passwordHash,
    role: 'ADMIN',
    isEmailVerified: true, // Hook real email verification token flow in production mail service
    isPhoneVerified: Boolean(normalizedPhone),
    lastLoginAt: new Date(),
  });

  shop.ownerId = user._id;
  await shop.save();

  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await Subscription.create({
    shopId: shop._id,
    planId: trialPlan._id,
    interval: 'TRIAL',
    status: 'TRIALING',
    trialEndsAt,
    currentPeriodStart: new Date(),
    currentPeriodEnd: trialEndsAt,
    usage: {
      itemsCount: 0,
      aiScansUsed: 0,
      usagePeriodKey: new Date().toISOString().slice(0, 7),
    },
  });

  await TrialClaim.create({
    emailHash,
    ...(phoneHash ? { phoneHash } : {}),
    shopId: shop._id,
  });

  const accessToken = await issueSessionTokens(user, req, res);
  const subscription = await getSubscriptionSnapshot(shop._id);

  await logAudit({
    shopId: shop._id,
    actorId: user._id,
    actorRole: user.role,
    action: 'SHOP_SIGNUP',
    entityType: 'Shop',
    entityId: shop._id,
    metadata: { email, trialEndsAt },
    ip: req.ip,
  });

  res.status(201).json({
    accessToken,
    user: user.toSafeJSON(),
    shop,
    subscription,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, expectedRole } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Enforce separate Admin/Shop vs Staff login portals
  if (expectedRole === 'STAFF' && user.role !== 'STAFF') {
    throw new AppError('This account is an Admin account. Please use Admin / Shop Login.', 403, 'WRONG_LOGIN_PORTAL');
  }
  if (expectedRole === 'ADMIN' && user.role === 'STAFF') {
    throw new AppError('This account is a Staff account. Please switch to Staff Login.', 403, 'WRONG_LOGIN_PORTAL');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = await issueSessionTokens(user, req, res);
  const shop = user.shopId ? await Shop.findById(user.shopId).lean() : null;
  const subscription = user.shopId ? await getSubscriptionSnapshot(user.shopId) : null;

  await logAudit({
    shopId: user.shopId,
    actorId: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    ip: req.ip,
  });

  res.json({
    accessToken,
    user: user.toSafeJSON(),
    shop,
    subscription,
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawToken) {
    throw new AppError('Refresh token missing', 401, 'REFRESH_MISSING');
  }

  const tokenHash = sha256(rawToken);
  const stored = await RefreshToken.findOne({ tokenHash });
  if (!stored) {
    throw new AppError('Invalid refresh token', 401, 'REFRESH_INVALID');
  }

  // Token reuse detection: revoke the entire family
  if (stored.revokedAt) {
    await RefreshToken.updateMany(
      { familyId: stored.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
    throw new AppError('Session compromised. Please log in again.', 401, 'REFRESH_REUSED');
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    throw new AppError('Refresh token expired', 401, 'REFRESH_EXPIRED');
  }

  const user = await User.findById(stored.userId);
  if (!user || !user.isActive) {
    throw new AppError('User inactive or removed', 401, 'UNAUTHORIZED');
  }

  stored.revokedAt = new Date();
  await stored.save();

  const accessToken = await issueSessionTokens(user, req, res, stored.familyId);
  const shop = user.shopId ? await Shop.findById(user.shopId).lean() : null;
  const subscription = user.shopId ? await getSubscriptionSnapshot(user.shopId) : null;

  res.json({
    accessToken,
    user: user.toSafeJSON(),
    shop,
    subscription,
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = sha256(rawToken);
    const stored = await RefreshToken.findOne({ tokenHash });
    if (stored) {
      await RefreshToken.updateMany(
        { familyId: stored.familyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  }
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth' });
  res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  const user = req.user;
  const shop = user.shopId ? await Shop.findById(user.shopId).lean() : null;
  const subscription = user.shopId ? await getSubscriptionSnapshot(user.shopId) : null;
  res.json({
    user: user.toSafeJSON(),
    shop,
    subscription,
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  req.user.themePreference = req.body.themePreference;
  await req.user.save();
  res.json({ user: req.user.toSafeJSON() });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword, expectedRole } = req.body;
  const user = await User.findOne({ email });
  if (!user || !user.isActive) {
    throw new AppError('No active account found with this email address.', 404, 'USER_NOT_FOUND');
  }

  if (expectedRole === 'STAFF' && user.role !== 'STAFF') {
    throw new AppError('This account is an Admin account. Please reset from Admin / Shop Login.', 403, 'WRONG_LOGIN_PORTAL');
  }
  if (expectedRole === 'ADMIN' && user.role === 'STAFF') {
    throw new AppError('This account is a Staff account. Please switch to Staff Login to reset.', 403, 'WRONG_LOGIN_PORTAL');
  }

  await verifyAndConsumeOtp({ email, purpose: 'PASSWORD_RESET', otp });

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  // Revoke all existing refresh tokens so old sessions must sign in with the new password
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  await logAudit({
    shopId: user.shopId,
    actorId: user._id,
    actorRole: user.role,
    action: 'PASSWORD_RESET',
    entityType: 'User',
    entityId: user._id,
    metadata: { email },
    ip: req.ip,
  });

  res.json({ ok: true, message: 'Password reset successfully. You can now sign in with your new password.' });
});
