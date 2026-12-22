import { z } from 'zod';
import { Shop } from '../models/Shop.js';
import { Subscription } from '../models/Subscription.js';
import { Plan } from '../models/Plan.js';
import { Invoice } from '../models/Invoice.js';
import { AiScan } from '../models/AiScan.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { computeEffectiveStatus, ensureDefaultPlans } from '../services/subscriptionHelper.js';

export const createPlanSchema = z.object({
  code: z.string().trim().min(2).max(20).toUpperCase(),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(200).optional().default(''),
  monthlyPricePaise: z.coerce.number().int().min(0),
  annualPricePaise: z.coerce.number().int().min(0),
  limits: z.object({
    maxItems: z.coerce.number().int().min(1),
    maxAiScansPerMonth: z.coerce.number().int().min(0),
    maxUsers: z.coerce.number().int().min(1),
  }),
  features: z.array(z.string()).optional().default([]),
  isHighlighted: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updatePlanSchema = createPlanSchema.partial();

export const updateShopStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED']),
});

export const getAdminOverview = asyncHandler(async (_req, res) => {
  await ensureDefaultPlans();
  const [totalShops, subs, invoiceTotalAgg, totalAiScans] = await Promise.all([
    Shop.countDocuments(),
    Subscription.find().populate('planId').lean(),
    Invoice.aggregate([
      { $match: { status: 'PAID' } },
      { $group: { _id: null, totalRevenuePaise: { $sum: '$amountPaise' }, count: { $sum: 1 } } },
    ]),
    AiScan.countDocuments(),
  ]);

  let activePaid = 0;
  let activeTrials = 0;
  let expired = 0;
  let mrrPaise = 0;

  for (const s of subs) {
    const eff = computeEffectiveStatus(s);
    if (eff === 'TRIALING') activeTrials += 1;
    else if (eff === 'EXPIRED') expired += 1;
    else if (eff === 'ACTIVE') {
      activePaid += 1;
      if (s.planId) {
        mrrPaise +=
          s.interval === 'ANNUAL'
            ? Math.round((s.planId.annualPricePaise || 0) / 12)
            : s.planId.monthlyPricePaise || 0;
      }
    }
  }

  const rev = invoiceTotalAgg[0] || { totalRevenuePaise: 0, count: 0 };

  res.json({
    overview: {
      totalShops,
      activePaid,
      activeTrials,
      expired,
      mrrPaise,
      arrPaise: mrrPaise * 12,
      totalCollectedPaise: rev.totalRevenuePaise,
      paidInvoicesCount: rev.count,
      totalAiScans,
    },
  });
});

export const listAllShops = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const filter = {};
  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { slug: rx }];
  }

  const shops = await Shop.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('ownerId', 'name email')
    .lean();

  const shopIds = shops.map((s) => s._id);
  const subs = await Subscription.find({ shopId: { $in: shopIds } }).populate('planId').lean();
  const subMap = new Map(subs.map((s) => [s.shopId.toString(), s]));

  const enriched = shops.map((shop) => {
    const sub = subMap.get(shop._id.toString());
    return {
      ...shop,
      subscription: sub
        ? {
            status: computeEffectiveStatus(sub),
            interval: sub.interval,
            planName: sub.planId?.name || 'Trial',
            currentPeriodEnd: sub.currentPeriodEnd,
            usage: sub.usage,
          }
        : null,
    };
  });

  res.json({ shops: enriched });
});

export const updateShopStatus = asyncHandler(async (req, res) => {
  const shop = await Shop.findByIdAndUpdate(
    req.params.id,
    { $set: { status: req.body.status } },
    { new: true }
  ).lean();

  if (!shop) {
    throw new AppError('Shop not found.', 404, 'SHOP_NOT_FOUND');
  }

  await logAudit({
    shopId: shop._id,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: req.body.status === 'SUSPENDED' ? 'SHOP_SUSPENDED' : 'SHOP_ACTIVATED',
    entityType: 'Shop',
    entityId: shop._id,
    ip: req.ip,
  });

  res.json({ shop });
});

export const listAllPlans = asyncHandler(async (_req, res) => {
  await ensureDefaultPlans();
  const plans = await Plan.find().sort({ sortOrder: 1, monthlyPricePaise: 1 }).lean();
  res.json({ plans });
});

export const createPlan = asyncHandler(async (req, res) => {
  const plan = await Plan.create(req.body);
  await logAudit({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'PLAN_CREATED',
    entityType: 'Plan',
    entityId: plan._id,
    metadata: req.body,
    ip: req.ip,
  });
  res.status(201).json({ plan });
});

export const updatePlan = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.limits) {
    for (const [k, v] of Object.entries(updates.limits)) {
      updates[`limits.${k}`] = v;
    }
    delete updates.limits;
  }

  const plan = await Plan.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  if (!plan) {
    throw new AppError('Plan not found.', 404, 'PLAN_NOT_FOUND');
  }

  await logAudit({
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'PLAN_UPDATED',
    entityType: 'Plan',
    entityId: plan._id,
    metadata: req.body,
    ip: req.ip,
  });

  res.json({ plan });
});

export const listGlobalAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find()
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('actorId', 'name email role')
    .populate('shopId', 'name')
    .lean();
  res.json({ logs });
});
