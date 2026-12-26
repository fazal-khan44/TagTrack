import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { strongPasswordSchema } from '../validators/auth.validator.js';
import { verifyAndConsumeOtp } from './auth.controller.js';

export const createStaffSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email required').toLowerCase(),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit email verification OTP'),
  phone: z.string().trim().min(7, 'Staff phone number is required').max(20),
  address: z.string().trim().min(3, 'Staff address is required').max(300),
  designation: z.string().trim().max(60).optional().default('Sales Staff'),
  password: strongPasswordSchema,
});

export const updateStaffSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional(),
  address: z.string().trim().max(300).optional(),
  designation: z.string().trim().max(60).optional(),
  isActive: z.boolean().optional(),
});

export const listStaff = asyncHandler(async (req, res) => {
  const [users, sub] = await Promise.all([
    User.find({ shopId: req.shopId }).sort({ createdAt: 1 }).lean(),
    Subscription.findOne({ shopId: req.shopId }).populate('planId').lean(),
  ]);

  const activeCount = users.filter((u) => u.isActive).length;
  const maxUsers = sub?.planId?.limits?.maxUsers ?? 1;

  res.json({
    staff: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      address: u.address || '',
      designation: u.designation || '',
      role: u.role,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    })),
    quota: { activeCount, maxUsers },
  });
});

export const createStaff = asyncHandler(async (req, res) => {
  const { name, email, otp, phone, address, designation = 'Sales Staff', password } = req.body;

  const [sub, activeCount, existing] = await Promise.all([
    Subscription.findOne({ shopId: req.shopId }).populate('planId'),
    User.countDocuments({ shopId: req.shopId, isActive: true }),
    User.findOne({ email }),
  ]);

  const maxUsers = sub?.planId?.limits?.maxUsers ?? 1;
  if (activeCount >= maxUsers) {
    throw new AppError(
      `Team limit reached (${activeCount}/${maxUsers} users). Upgrade your plan to add more staff.`,
      402,
      'USER_LIMIT_REACHED',
      { activeCount, maxUsers }
    );
  }

  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  // Verify staff email via OTP before creating account
  await verifyAndConsumeOtp({ email, purpose: 'STAFF_CREATE', otp });

  const passwordHash = await bcrypt.hash(password, 12);
  const staffUser = await User.create({
    shopId: req.shopId,
    name,
    email,
    phone: phone || undefined,
    address: address || '',
    designation: designation || 'Sales Staff',
    passwordHash,
    role: 'STAFF',
    isEmailVerified: true,
    isActive: true,
  });

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'STAFF_ADDED',
    entityType: 'User',
    entityId: staffUser._id,
    metadata: { email, name },
    ip: req.ip,
  });

  res.status(201).json({ user: staffUser.toSafeJSON() });
});

export const updateStaff = asyncHandler(async (req, res) => {
  if (req.params.id === req.auth.userId && req.body.isActive === false) {
    throw new AppError('You cannot deactivate your own admin account.', 400, 'CANNOT_DEACTIVATE_SELF');
  }

  const target = await User.findOne({ _id: req.params.id, shopId: req.shopId });
  if (!target) {
    throw new AppError('Staff member not found.', 404, 'USER_NOT_FOUND');
  }

  if (req.body.isActive === true && !target.isActive) {
    const [sub, activeCount] = await Promise.all([
      Subscription.findOne({ shopId: req.shopId }).populate('planId'),
      User.countDocuments({ shopId: req.shopId, isActive: true }),
    ]);
    const maxUsers = sub?.planId?.limits?.maxUsers ?? 1;
    if (activeCount >= maxUsers) {
      throw new AppError(
        `Team limit reached (${activeCount}/${maxUsers}). Upgrade to reactivate this user.`,
        402,
        'USER_LIMIT_REACHED'
      );
    }
  }

  if (req.body.name !== undefined) target.name = req.body.name;
  if (req.body.phone !== undefined) target.phone = req.body.phone || undefined;
  if (req.body.address !== undefined) target.address = req.body.address;
  if (req.body.designation !== undefined) target.designation = req.body.designation;
  if (req.body.isActive !== undefined) target.isActive = req.body.isActive;
  await target.save();

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'STAFF_UPDATED',
    entityType: 'User',
    entityId: target._id,
    metadata: req.body,
    ip: req.ip,
  });

  res.json({ user: target.toSafeJSON() });
});

export const deactivateStaff = asyncHandler(async (req, res) => {
  if (req.params.id === req.auth.userId) {
    throw new AppError('You cannot deactivate your own account.', 400, 'CANNOT_DEACTIVATE_SELF');
  }
  const target = await User.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId },
    { $set: { isActive: false } },
    { new: true }
  );
  if (!target) {
    throw new AppError('Staff member not found.', 404, 'USER_NOT_FOUND');
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'STAFF_DEACTIVATED',
    entityType: 'User',
    entityId: target._id,
    ip: req.ip,
  });

  res.json({ user: target.toSafeJSON() });
});
