import crypto from 'crypto';
import { z } from 'zod';
import { Plan } from '../models/Plan.js';
import { Subscription } from '../models/Subscription.js';
import { Invoice } from '../models/Invoice.js';
import { WebhookEvent } from '../models/WebhookEvent.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { getSubscriptionSnapshot } from '../services/subscriptionHelper.js';
import {
  createCheckoutSession,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from '../services/razorpay.service.js';

export const checkoutSchema = z.object({
  planCode: z.string().trim().toUpperCase(),
  interval: z.enum(['MONTHLY', 'ANNUAL']),
});

export const verifyPaymentSchema = z.object({
  planCode: z.string().trim().toUpperCase(),
  interval: z.enum(['MONTHLY', 'ANNUAL']),
  razorpayPaymentId: z.string().trim().min(1),
  razorpaySubscriptionId: z.string().trim().min(1),
  razorpaySignature: z.string().trim().optional().default('test_sig'),
});

async function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const count = await Invoice.countDocuments();
  return `INV-${year}-${String(count + 1).padStart(4, '0')}`;
}

export const getBillingSubscription = asyncHandler(async (req, res) => {
  const [subscription, activeUsers] = await Promise.all([
    getSubscriptionSnapshot(req.shopId),
    User.countDocuments({ shopId: req.shopId, isActive: true }),
  ]);
  res.json({
    subscription,
    activeUsers,
  });
});

export const startCheckout = asyncHandler(async (req, res) => {
  const { planCode, interval } = req.body;
  const plan = await Plan.findOne({ code: planCode, isActive: true });
  if (!plan || plan.code === 'TRIAL') {
    throw new AppError('Please choose a valid paid plan.', 400, 'INVALID_PLAN');
  }

  const session = await createCheckoutSession({ shop: req.shop, plan, interval });
  res.json({ checkout: session });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { planCode, interval, razorpayPaymentId, razorpaySubscriptionId, razorpaySignature } = req.body;

  const isValid = verifyPaymentSignature({
    razorpayPaymentId,
    razorpaySubscriptionId,
    razorpaySignature,
  });
  if (!isValid) {
    throw new AppError('Invalid Razorpay payment signature.', 400, 'INVALID_SIGNATURE');
  }

  const plan = await Plan.findOne({ code: planCode, isActive: true });
  if (!plan) {
    throw new AppError('Plan not found.', 404, 'PLAN_NOT_FOUND');
  }

  const now = new Date();
  const periodDays = interval === 'ANNUAL' ? 365 : 30;
  const periodEnd = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);
  const amountPaise = interval === 'ANNUAL' ? plan.annualPricePaise : plan.monthlyPricePaise;

  const sub = await Subscription.findOneAndUpdate(
    { shopId: req.shopId },
    {
      $set: {
        planId: plan._id,
        interval,
        status: 'ACTIVE',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
        razorpaySubscriptionId,
      },
    },
    { new: true }
  );

  // Idempotent invoice creation by razorpayPaymentId
  let invoice = await Invoice.findOne({ razorpayPaymentId });
  if (!invoice) {
    invoice = await Invoice.create({
      shopId: req.shopId,
      subscriptionId: sub._id,
      invoiceNumber: await generateInvoiceNumber(),
      planName: plan.name,
      interval,
      amountPaise,
      currency: plan.currency || 'INR',
      status: 'PAID',
      razorpayPaymentId,
      paidAt: now,
      periodStart: now,
      periodEnd,
    });
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SUBSCRIPTION_ACTIVATED',
    entityType: 'Subscription',
    entityId: sub._id,
    metadata: { planCode, interval, amountPaise, razorpayPaymentId },
    ip: req.ip,
  });

  const snapshot = await getSubscriptionSnapshot(req.shopId);
  res.json({ subscription: snapshot, invoice });
});

export const cancelSubscription = asyncHandler(async (req, res) => {
  const sub = await Subscription.findOne({ shopId: req.shopId });
  if (!sub) {
    throw new AppError('Subscription not found.', 404, 'SUBSCRIPTION_NOT_FOUND');
  }

  sub.cancelAtPeriodEnd = true;
  if (sub.status === 'ACTIVE') {
    sub.status = 'CANCELLED';
  }
  await sub.save();

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SUBSCRIPTION_CANCELLED',
    entityType: 'Subscription',
    entityId: sub._id,
    metadata: { currentPeriodEnd: sub.currentPeriodEnd },
    ip: req.ip,
  });

  const snapshot = await getSubscriptionSnapshot(req.shopId);
  res.json({ subscription: snapshot });
});

export const listInvoices = asyncHandler(async (req, res) => {
  const invoices = await Invoice.find({ shopId: req.shopId }).sort({ createdAt: -1 }).lean();
  res.json({ invoices });
});

/**
 * Verified & Idempotent Razorpay Webhook handler.
 * Duplicate event deliveries return 200 without double-processing.
 */
export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.get('x-razorpay-signature') || '';
  const rawBody = req.rawBody || JSON.stringify(req.body || {});

  if (!verifyWebhookSignature(rawBody, signature)) {
    throw new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const eventType = req.body?.event || 'unknown';
  const rzpSubId = req.body?.payload?.subscription?.entity?.id;
  const rzpPayId = req.body?.payload?.payment?.entity?.id;
  const eventId =
    req.get('x-razorpay-event-id') ||
    req.body?.id ||
    crypto.createHash('sha256').update(`${eventType}:${rzpSubId || ''}:${rzpPayId || ''}:${rawBody}`).digest('hex');

  // Idempotency check
  const existingEvent = await WebhookEvent.findOne({ eventId });
  if (existingEvent) {
    return res.json({ ok: true, idempotent: true });
  }

  let status = 'IGNORED';
  if (rzpSubId) {
    const sub = await Subscription.findOne({ razorpaySubscriptionId: rzpSubId }).populate('planId');
    if (sub) {
      if (eventType === 'subscription.charged' || eventType === 'subscription.activated') {
        const days = sub.interval === 'ANNUAL' ? 365 : 30;
        const now = new Date();
        sub.status = 'ACTIVE';
        sub.cancelAtPeriodEnd = false;
        sub.currentPeriodStart = now;
        sub.currentPeriodEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
        await sub.save();

        if (rzpPayId && !(await Invoice.findOne({ razorpayPaymentId: rzpPayId }))) {
          const amountPaise =
            req.body?.payload?.payment?.entity?.amount ||
            (sub.interval === 'ANNUAL' ? sub.planId?.annualPricePaise : sub.planId?.monthlyPricePaise) ||
            0;
          await Invoice.create({
            shopId: sub.shopId,
            subscriptionId: sub._id,
            invoiceNumber: await generateInvoiceNumber(),
            planName: sub.planId?.name || '',
            interval: sub.interval === 'ANNUAL' ? 'ANNUAL' : 'MONTHLY',
            amountPaise,
            currency: sub.planId?.currency || 'INR',
            status: 'PAID',
            razorpayPaymentId: rzpPayId,
            paidAt: now,
            periodStart: now,
            periodEnd: sub.currentPeriodEnd,
          });
        }
        status = 'PROCESSED';
      } else if (eventType === 'subscription.halted' || eventType === 'payment.failed') {
        sub.status = 'PAST_DUE';
        await sub.save();
        status = 'PROCESSED';
      } else if (eventType === 'subscription.cancelled' || eventType === 'subscription.completed') {
        sub.status = 'CANCELLED';
        await sub.save();
        status = 'PROCESSED';
      }
    }
  }

  await WebhookEvent.create({
    provider: 'razorpay',
    eventId,
    eventType,
    payload: req.body,
    status,
  });

  res.json({ ok: true, status });
});
