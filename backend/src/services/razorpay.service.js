import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';

export const isRazorpayConfigured = Boolean(
  env.RAZORPAY_KEY_ID &&
    env.RAZORPAY_KEY_SECRET &&
    !env.RAZORPAY_KEY_ID.includes('xxxx') &&
    !env.RAZORPAY_KEY_SECRET.startsWith('your-')
);

const client = isRazorpayConfigured
  ? new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET })
  : null;

export async function createCheckoutSession({ shop, plan, interval }) {
  const amountPaise = interval === 'ANNUAL' ? plan.annualPricePaise : plan.monthlyPricePaise;
  const rzpPlanId =
    interval === 'ANNUAL' ? plan.razorpayAnnualPlanId : plan.razorpayMonthlyPlanId;

  if (isRazorpayConfigured && client && rzpPlanId) {
    const sub = await client.subscriptions.create({
      plan_id: rzpPlanId,
      total_count: interval === 'ANNUAL' ? 10 : 120,
      customer_notify: 1,
      notes: {
        shopId: shop._id.toString(),
        planCode: plan.code,
        interval,
      },
    });
    return {
      mode: 'razorpay',
      keyId: env.RAZORPAY_KEY_ID,
      razorpaySubscriptionId: sub.id,
      amountPaise,
      currency: plan.currency || 'INR',
      planName: plan.name,
      interval,
    };
  }

  // Test/Sandbox mode when Razorpay keys or plan IDs are not configured yet
  const mockSubId = `sub_test_${crypto.randomBytes(6).toString('hex')}`;
  return {
    mode: 'test',
    keyId: 'rzp_test_sandbox',
    razorpaySubscriptionId: mockSubId,
    amountPaise,
    currency: plan.currency || 'INR',
    planName: plan.name,
    interval,
  };
}

export function verifyPaymentSignature({
  razorpayPaymentId,
  razorpaySubscriptionId,
  razorpaySignature,
}) {
  if (!isRazorpayConfigured) return true;
  if (!razorpayPaymentId || !razorpaySubscriptionId || !razorpaySignature) return false;
  const body = `${razorpayPaymentId}|${razorpaySubscriptionId}`;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(razorpaySignature));
}

export function verifyWebhookSignature(rawBody, signature) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || env.RAZORPAY_WEBHOOK_SECRET.startsWith('your-')) {
    return env.NODE_ENV !== 'production';
  }
  if (!signature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}
