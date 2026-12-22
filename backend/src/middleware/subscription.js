import { Subscription } from '../models/Subscription.js';
import { AppError } from '../utils/errors.js';
import { computeEffectiveStatus } from '../services/subscriptionHelper.js';

/**
 * Blocks write mutations when a shop's trial/subscription has expired.
 * Read-only GET routes and exports remain accessible.
 */
export async function requireActiveSubscription(req, _res, next) {
  try {
    if (req.auth?.role === 'SUPER_ADMIN') return next();
    const sub = await Subscription.findOne({ shopId: req.shopId }).populate('planId');
    if (!sub) {
      throw new AppError('No active subscription found for this shop.', 402, 'SUBSCRIPTION_REQUIRED');
    }
    const status = computeEffectiveStatus(sub);
    if (status === 'EXPIRED') {
      throw new AppError(
        'Your subscription has expired. Workspace is in read-only mode (exports remain available). Upgrade to continue adding or selling stock.',
        402,
        'SUBSCRIPTION_EXPIRED'
      );
    }
    req.subscriptionDoc = sub;
    req.planDoc = sub.planId;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function assertCanAddItems(shopId, quantity = 1) {
  const sub = await Subscription.findOne({ shopId }).populate('planId');
  if (!sub || !sub.planId) {
    throw new AppError('Subscription required', 402, 'SUBSCRIPTION_REQUIRED');
  }
  const maxItems = sub.planId.limits?.maxItems ?? 50;
  const current = sub.usage?.itemsCount ?? 0;
  if (current + quantity > maxItems) {
    throw new AppError(
      `Plan limit reached: ${current}/${maxItems} items used. Upgrade your plan to add ${quantity} more unit(s).`,
      402,
      'ITEM_LIMIT_REACHED',
      { current, maxItems, requested: quantity }
    );
  }
  return sub;
}
