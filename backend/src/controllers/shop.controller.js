import { Shop } from '../models/Shop.js';
import { Plan } from '../models/Plan.js';
import { asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { ensureDefaultPlans } from '../services/subscriptionHelper.js';

export const getShop = asyncHandler(async (req, res) => {
  if (req.auth.role === 'STAFF') {
    return res.json({
      shop: {
        _id: req.shop?._id,
        name: req.shop?.name || '',
        address: req.shop?.address || '',
      },
    });
  }
  res.json({ shop: req.shop });
});

export const updateShop = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  if (updates.settings) {
    for (const [k, v] of Object.entries(updates.settings)) {
      updates[`settings.${k}`] = v;
    }
    delete updates.settings;
  }

  const shop = await Shop.findByIdAndUpdate(
    req.shopId,
    { $set: updates },
    { new: true, runValidators: true }
  ).lean();

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SHOP_UPDATED',
    entityType: 'Shop',
    entityId: req.shopId,
    metadata: updates,
    ip: req.ip,
  });

  res.json({ shop });
});

export const listPublicPlans = asyncHandler(async (_req, res) => {
  await ensureDefaultPlans();
  const plans = await Plan.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
  res.json({ plans });
});
