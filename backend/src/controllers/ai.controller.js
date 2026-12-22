import { AiScan } from '../models/AiScan.js';
import { Product } from '../models/Product.js';
import { Subscription } from '../models/Subscription.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { identifyProductImage } from '../services/vision/index.js';
import { uploadProductImage } from '../services/cloudinary.service.js';

async function checkAndIncrementAiQuota(shopId) {
  const sub = await Subscription.findOne({ shopId }).populate('planId');
  if (!sub || !sub.planId) {
    throw new AppError('Subscription required', 402, 'SUBSCRIPTION_REQUIRED');
  }

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const maxScans = sub.planId.limits?.maxAiScansPerMonth ?? 50;

  // Reset monthly counter automatically when month rolls over
  if (sub.usage?.usagePeriodKey !== currentMonthKey) {
    sub.usage.usagePeriodKey = currentMonthKey;
    sub.usage.aiScansUsed = 0;
  }

  if ((sub.usage.aiScansUsed || 0) >= maxScans) {
    throw new AppError(
      `Monthly AI scan limit reached (${sub.usage.aiScansUsed}/${maxScans}). Upgrade your plan for more scans.`,
      402,
      'AI_QUOTA_REACHED',
      { used: sub.usage.aiScansUsed, maxScans }
    );
  }

  sub.usage.aiScansUsed = (sub.usage.aiScansUsed || 0) + 1;
  await sub.save();

  return {
    used: sub.usage.aiScansUsed,
    maxScans,
    remaining: Math.max(0, maxScans - sub.usage.aiScansUsed),
  };
}

export const identify = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload or capture an image file.', 400, 'IMAGE_REQUIRED');
  }

  const quota = await checkAndIncrementAiQuota(req.shopId);
  const startedAt = Date.now();

  const [uploadRes, aiRes] = await Promise.all([
    uploadProductImage(req.file.buffer, req.file.mimetype).catch(() => ({ url: '', publicId: '' })),
    identifyProductImage(req.file.buffer, req.file.mimetype, { fileName: req.file.originalname }),
  ]);

  const latencyMs = Date.now() - startedAt;
  const threshold = env.AI_CONFIDENCE_THRESHOLD;
  const fallbackToManual = aiRes.confidence < threshold || !aiRes.name;

  const scan = await AiScan.create({
    shopId: req.shopId,
    userId: req.auth.userId,
    mode: 'ADD_IDENTIFY',
    imageUrl: uploadRes.url || '',
    imagePublicId: uploadRes.publicId || '',
    provider: aiRes.provider || env.VISION_PROVIDER,
    prediction: {
      name: aiRes.name,
      brand: aiRes.brand,
      category: aiRes.category,
      barcode: aiRes.barcode || '',
      description: aiRes.description || '',
      attributes: aiRes.attributes || {},
      confidence: aiRes.confidence,
      alternatives: aiRes.alternatives || [],
    },
    latencyMs,
  });

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'AI_SCAN_IDENTIFY',
    entityType: 'AiScan',
    entityId: scan._id,
    metadata: { provider: scan.provider, confidence: aiRes.confidence, fallbackToManual },
    ip: req.ip,
  });

  res.json({
    scanId: scan._id,
    provider: scan.provider,
    threshold,
    fallbackToManual,
    imageUrl: uploadRes.url || '',
    prediction: scan.prediction,
    quota,
    latencyMs,
  });
});

export const matchForSell = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please upload or capture an image file.', 400, 'IMAGE_REQUIRED');
  }

  const quota = await checkAndIncrementAiQuota(req.shopId);
  const startedAt = Date.now();
  const aiRes = await identifyProductImage(req.file.buffer, req.file.mimetype, {
    fileName: req.file.originalname,
  });
  const latencyMs = Date.now() - startedAt;

  // Match prediction keywords against shop's IN_STOCK products
  const terms = [aiRes.brand, ...(aiRes.name || '').split(/\s+/)]
    .map((t) => String(t || '').trim())
    .filter((t) => t.length >= 3)
    .slice(0, 6);

  let matches = [];
  if (terms.length > 0) {
    const regexes = terms.map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    matches = await Product.find({
      shopId: req.shopId,
      isArchived: false,
      inStockCount: { $gt: 0 },
      $or: [{ name: { $in: regexes } }, { brand: { $in: regexes } }, { category: aiRes.category }],
    })
      .limit(6)
      .lean();
  }

  if (matches.length === 0) {
    matches = await Product.find({
      shopId: req.shopId,
      isArchived: false,
      inStockCount: { $gt: 0 },
      category: aiRes.category,
    })
      .limit(4)
      .lean();
  }

  const scan = await AiScan.create({
    shopId: req.shopId,
    userId: req.auth.userId,
    mode: 'SELL_MATCH',
    provider: aiRes.provider || env.VISION_PROVIDER,
    prediction: {
      name: aiRes.name,
      brand: aiRes.brand,
      category: aiRes.category,
      barcode: aiRes.barcode || '',
      description: aiRes.description || '',
      attributes: aiRes.attributes || {},
      confidence: aiRes.confidence,
      alternatives: aiRes.alternatives || [],
    },
    matchedProductIds: matches.map((m) => m._id),
    latencyMs,
  });

  res.json({
    scanId: scan._id,
    provider: scan.provider,
    prediction: scan.prediction,
    matches,
    quota,
    latencyMs,
  });
});

export const listHistory = asyncHandler(async (req, res) => {
  const scans = await AiScan.find({ shopId: req.shopId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('userId', 'name')
    .lean();
  res.json({ scans });
});
