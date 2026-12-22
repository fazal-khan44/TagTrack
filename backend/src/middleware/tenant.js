import { AppError } from '../utils/errors.js';
import { Shop } from '../models/Shop.js';

/**
 * Extracts shopId strictly from the verified JWT token payload (never body/query/params).
 * Ensures the tenant shop exists and is active.
 */
export async function tenantScope(req, _res, next) {
  try {
    if (!req.auth?.shopId) {
      throw new AppError('Shop context missing from token', 403, 'TENANT_REQUIRED');
    }
    const shop = await Shop.findById(req.auth.shopId).lean();
    if (!shop) {
      throw new AppError('Shop not found', 404, 'SHOP_NOT_FOUND');
    }
    if (shop.status === 'SUSPENDED') {
      throw new AppError('This shop has been suspended. Please contact support.', 403, 'SHOP_SUSPENDED');
    }
    req.shopId = shop._id;
    req.shop = shop;
    return next();
  } catch (err) {
    return next(err);
  }
}
