import { Subscription } from '../models/Subscription.js';
import { Plan } from '../models/Plan.js';

export function computeEffectiveStatus(sub) {
  if (!sub) return 'EXPIRED';
  const now = Date.now();
  const endMs = sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).getTime() : 0;
  if (sub.status === 'TRIALING') {
    const trialEnd = sub.trialEndsAt ? new Date(sub.trialEndsAt).getTime() : endMs;
    return now > trialEnd ? 'EXPIRED' : 'TRIALING';
  }
  if (['ACTIVE', 'PAST_DUE', 'CANCELLED'].includes(sub.status) && endMs && now > endMs) {
    return 'EXPIRED';
  }
  return sub.status;
}

export async function getSubscriptionSnapshot(shopId) {
  if (!shopId) return null;
  const sub = await Subscription.findOne({ shopId }).populate('planId').lean();
  if (!sub) return null;

  const effectiveStatus = computeEffectiveStatus(sub);
  const plan = sub.planId;
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const aiScansUsed = sub.usage?.usagePeriodKey === currentMonthKey ? sub.usage?.aiScansUsed || 0 : 0;

  return {
    id: sub._id.toString(),
    status: effectiveStatus,
    rawStatus: sub.status,
    interval: sub.interval,
    isReadOnly: effectiveStatus === 'EXPIRED',
    trialEndsAt: sub.trialEndsAt,
    currentPeriodStart: sub.currentPeriodStart,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    plan: plan
      ? {
          id: plan._id.toString(),
          code: plan.code,
          name: plan.name,
          monthlyPricePaise: plan.monthlyPricePaise,
          annualPricePaise: plan.annualPricePaise,
          currency: plan.currency,
          limits: plan.limits,
        }
      : null,
    usage: {
      itemsCount: sub.usage?.itemsCount || 0,
      aiScansUsed,
      usagePeriodKey: currentMonthKey,
    },
  };
}

export async function ensureDefaultPlans() {
  const defaults = [
    {
      code: 'TRIAL',
      name: 'Free Trial',
      description: '14-day full access to explore AI scanning and QR inventory tracking.',
      monthlyPricePaise: 0,
      annualPricePaise: 0,
      currency: 'INR',
      limits: { maxItems: 20000, maxAiScansPerMonth: 50, maxUsers: 1 },
      features: [
        '14 days free, no card required',
        'Up to 20,000 physical items',
        '50 AI product scans',
        '1 admin user',
        'Barcode & QR label printing',
      ],
      isHighlighted: false,
      isActive: true,
      sortOrder: 0,
    },
    {
      code: 'STARTER',
      name: 'Starter',
      description: 'For independent boutiques and solo retail shops.',
      monthlyPricePaise: 99900,
      annualPricePaise: 959000,
      currency: 'INR',
      limits: { maxItems: 50000, maxAiScansPerMonth: 300, maxUsers: 3 },
      features: [
        'Up to 50,000 physical items',
        '300 AI product scans / month',
        'Up to 3 team members',
        'Barcode lookup & CSV import',
        'Sales history, undo & returns',
      ],
      isHighlighted: false,
      isActive: true,
      sortOrder: 1,
    },
    {
      code: 'GROWTH',
      name: 'Growth',
      description: 'Built for busy multi-staff stores scaling fast.',
      monthlyPricePaise: 249900,
      annualPricePaise: 2399000,
      currency: 'INR',
      limits: { maxItems: 100000, maxAiScansPerMonth: 1500, maxUsers: 10 },
      features: [
        'Up to 100,000 physical items',
        '1,500 AI product scans / month',
        'Up to 10 team members',
        'AI sell-match & analytics reports',
        'CSV / PDF exports & priority support',
      ],
      isHighlighted: true,
      isActive: true,
      sortOrder: 2,
    },
    {
      code: 'PRO',
      name: 'Pro',
      description: 'High-volume warehouses and retail chains.',
      monthlyPricePaise: 599900,
      annualPricePaise: 5759000,
      currency: 'INR',
      limits: { maxItems: 200000, maxAiScansPerMonth: 10000, maxUsers: 50 },
      features: [
        'Up to 200,000 physical items',
        '10,000 AI product scans / month',
        'Up to 50 team members',
        'Full audit logs & custom QR sheets',
        'Dedicated onboarding support',
      ],
      isHighlighted: false,
      isActive: true,
      sortOrder: 3,
    },
  ];

  for (const plan of defaults) {
    await Plan.updateOne({ code: plan.code }, { $setOnInsert: plan }, { upsert: true });
  }
}
