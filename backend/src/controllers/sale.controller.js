import { Item } from '../models/Item.js';
import { Product } from '../models/Product.js';
import { Sale } from '../models/Sale.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';

/**
 * Atomic sell: transitions IN_STOCK -> SOLD via findOneAndUpdate with status guard.
 * Supports selling 1 specific unit (itemId / uniqueCode) OR multiple units of a product (quantity).
 * Even under concurrent requests from multiple staff phones, each unit can only be sold ONCE.
 */
export const sellItem = asyncHandler(async (req, res) => {
  const { itemId, uniqueCode, productId, quantity = 1, soldPrice, soldMethod = 'SEARCH' } = req.body;
  const qty = Math.max(1, Math.min(100, Number(quantity) || 1));

  // Determine target productId when selling multiple units or by productId
  let resolvedProductId = productId || null;
  let firstSpecificItemId = null;

  if (itemId) {
    firstSpecificItemId = itemId;
  } else if (uniqueCode) {
    const clean = String(uniqueCode).trim().replace(/^tagtrack:\/\/item\//i, '').toUpperCase();
    const match = await Item.findOne({ shopId: req.shopId, uniqueCode: clean }).lean();
    if (!match) {
      throw new AppError(`No unit found with code ${clean}.`, 404, 'ITEM_NOT_FOUND');
    }
    firstSpecificItemId = match._id;
    resolvedProductId = match.productId;
  }

  if (firstSpecificItemId && !resolvedProductId) {
    const found = await Item.findOne({ shopId: req.shopId, _id: firstSpecificItemId }).lean();
    if (!found) {
      throw new AppError('Physical unit not found in your shop.', 404, 'ITEM_NOT_FOUND');
    }
    resolvedProductId = found.productId;
  }

  if (qty > 1 && resolvedProductId) {
    const availableCount = await Item.countDocuments({
      shopId: req.shopId,
      productId: resolvedProductId,
      status: 'IN_STOCK',
    });
    if (availableCount < qty) {
      throw new AppError(
        `Only ${availableCount} unit(s) available in stock. Cannot sell ${qty}.`,
        409,
        'INSUFFICIENT_STOCK'
      );
    }
  }

  const now = new Date();
  const soldItems = [];
  const sales = [];

  for (let i = 0; i < qty; i += 1) {
    const query = { shopId: req.shopId, status: 'IN_STOCK' };
    if (i === 0 && firstSpecificItemId) {
      query._id = firstSpecificItemId;
    } else if (resolvedProductId) {
      query.productId = resolvedProductId;
    }

    const soldItem = await Item.findOneAndUpdate(
      query,
      {
        $set: {
          status: 'SOLD',
          soldAt: now,
          soldBy: req.auth.userId,
          ...(soldPrice !== undefined ? { sellingPrice: soldPrice } : {}),
        },
      },
      { new: true }
    );

    if (!soldItem) {
      if (soldItems.length === 0) {
        if (firstSpecificItemId) {
          const existing = await Item.findOne({ shopId: req.shopId, _id: firstSpecificItemId }).lean();
          if (existing) {
            throw new AppError(
              `Unit ${existing.uniqueCode} cannot be sold (current status: ${existing.status}).`,
              409,
              'ITEM_ALREADY_SOLD'
            );
          }
        }
        throw new AppError('No IN_STOCK units available to sell.', 409, 'OUT_OF_STOCK');
      }
      break;
    }

    const product = await Product.findOneAndUpdate(
      { _id: soldItem.productId, shopId: req.shopId },
      { $inc: { soldCount: 1, inStockCount: -1 } },
      { new: true }
    ).lean();

    if (product && product.inStockCount < 0) {
      await Product.updateOne({ _id: product._id }, { $set: { inStockCount: 0 } });
    }

    const finalPrice = soldPrice !== undefined ? soldPrice : soldItem.sellingPrice || product?.sellingPrice || 0;

    const sale = await Sale.create({
      shopId: req.shopId,
      itemId: soldItem._id,
      productId: soldItem.productId,
      productNameSnapshot: product?.name || 'Product',
      uniqueCodeSnapshot: soldItem.uniqueCode,
      soldPrice: finalPrice,
      costPriceSnapshot: soldItem.costPrice || product?.costPrice || 0,
      soldMethod,
      soldBy: req.auth.userId,
      soldAt: now,
      status: 'COMPLETED',
    });

    await Item.updateOne({ _id: soldItem._id }, { $set: { activeSaleId: sale._id } });

    await logAudit({
      shopId: req.shopId,
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      action: 'ITEM_SOLD',
      entityType: 'Sale',
      entityId: sale._id,
      metadata: { uniqueCode: soldItem.uniqueCode, soldPrice: finalPrice, soldMethod, batchQty: qty },
      ip: req.ip,
    });

    soldItems.push(soldItem);
    sales.push(sale);
  }

  const totalAmount = sales.reduce((sum, s) => sum + (s.soldPrice || 0), 0);

  res.status(201).json({
    sale: sales[0],
    sales,
    item: soldItems[0],
    items: soldItems,
    soldCount: sales.length,
    totalAmount,
  });
});

export const undoSale = asyncHandler(async (req, res) => {
  const sale = await Sale.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId, status: 'COMPLETED' },
    {
      $set: {
        status: 'UNDONE',
        reversedBy: req.auth.userId,
        reversedAt: new Date(),
        reversalReason: 'Undone by staff/admin',
      },
    },
    { new: true }
  );

  if (!sale) {
    throw new AppError('Sale not found or already reversed.', 409, 'SALE_NOT_REVERSIBLE');
  }

  await Item.updateOne(
    { _id: sale.itemId, shopId: req.shopId },
    { $set: { status: 'IN_STOCK', soldAt: null, soldBy: null, activeSaleId: null } }
  );

  await Product.updateOne(
    { _id: sale.productId, shopId: req.shopId },
    { $inc: { inStockCount: 1, soldCount: -1 } }
  );

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SALE_UNDONE',
    entityType: 'Sale',
    entityId: sale._id,
    metadata: { uniqueCode: sale.uniqueCodeSnapshot },
    ip: req.ip,
  });

  res.json({ sale });
});

export const returnSale = asyncHandler(async (req, res) => {
  const { reason, restock = true } = req.body;

  const sale = await Sale.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId, status: 'COMPLETED' },
    {
      $set: {
        status: 'RETURNED',
        reversalReason: reason,
        reversedBy: req.auth.userId,
        reversedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!sale) {
    throw new AppError('Sale not found or already returned/undone.', 409, 'SALE_NOT_REVERSIBLE');
  }

  await Item.updateOne(
    { _id: sale.itemId, shopId: req.shopId },
    {
      $set: {
        status: restock ? 'IN_STOCK' : 'RETURNED',
        activeSaleId: null,
        ...(restock ? { soldAt: null, soldBy: null } : {}),
      },
    }
  );

  await Product.updateOne(
    { _id: sale.productId, shopId: req.shopId },
    { $inc: restock ? { inStockCount: 1, soldCount: -1 } : { soldCount: -1 } }
  );

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SALE_RETURNED',
    entityType: 'Sale',
    entityId: sale._id,
    metadata: { uniqueCode: sale.uniqueCodeSnapshot, reason, restock },
    ip: req.ip,
  });

  res.json({ sale });
});

export const exchangeSale = asyncHandler(async (req, res) => {
  const {
    replacementProductId,
    replacementItemId,
    newPrice,
    reason = 'Customer exchange',
    restock = true,
    soldMethod = 'SEARCH',
  } = req.body;

  // 1) Check replacement availability first before reversing the original sale
  const repQuery = { shopId: req.shopId, status: 'IN_STOCK' };
  if (replacementItemId) repQuery._id = replacementItemId;
  else if (replacementProductId) repQuery.productId = replacementProductId;

  const now = new Date();
  const replacementItem = await Item.findOneAndUpdate(
    repQuery,
    {
      $set: {
        status: 'SOLD',
        soldAt: now,
        soldBy: req.auth.userId,
        ...(newPrice !== undefined ? { sellingPrice: newPrice } : {}),
      },
    },
    { new: true }
  );

  if (!replacementItem) {
    throw new AppError('Selected replacement item is out of stock.', 409, 'REPLACEMENT_OUT_OF_STOCK');
  }

  // 2) Atomically mark original sale as EXCHANGED
  const originalSale = await Sale.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId, status: 'COMPLETED' },
    {
      $set: {
        status: 'EXCHANGED',
        reversalReason: reason,
        reversedBy: req.auth.userId,
        reversedAt: now,
      },
    },
    { new: true }
  );

  if (!originalSale) {
    // Roll back replacement item reservation
    await Item.updateOne(
      { _id: replacementItem._id },
      { $set: { status: 'IN_STOCK', soldAt: null, soldBy: null } }
    );
    throw new AppError('Original sale not found or already reversed/exchanged.', 409, 'SALE_NOT_REVERSIBLE');
  }

  // 3) Return/restock the original item
  await Item.updateOne(
    { _id: originalSale.itemId, shopId: req.shopId },
    {
      $set: {
        status: restock ? 'IN_STOCK' : 'RETURNED',
        activeSaleId: null,
        ...(restock ? { soldAt: null, soldBy: null } : {}),
      },
    }
  );

  await Product.updateOne(
    { _id: originalSale.productId, shopId: req.shopId },
    { $inc: restock ? { inStockCount: 1, soldCount: -1 } : { soldCount: -1 } }
  );

  // 4) Update replacement product counters & create new COMPLETED sale
  const repProduct = await Product.findOneAndUpdate(
    { _id: replacementItem.productId, shopId: req.shopId },
    { $inc: { soldCount: 1, inStockCount: -1 } },
    { new: true }
  ).lean();

  if (repProduct && repProduct.inStockCount < 0) {
    await Product.updateOne({ _id: repProduct._id }, { $set: { inStockCount: 0 } });
  }

  const finalNewPrice =
    newPrice !== undefined ? Number(newPrice) : replacementItem.sellingPrice || repProduct?.sellingPrice || 0;
  const priceDifference = finalNewPrice - (originalSale.soldPrice || 0);

  const replacementSale = await Sale.create({
    shopId: req.shopId,
    itemId: replacementItem._id,
    productId: replacementItem.productId,
    productNameSnapshot: repProduct?.name || 'Product',
    uniqueCodeSnapshot: replacementItem.uniqueCode,
    soldPrice: finalNewPrice,
    costPriceSnapshot: replacementItem.costPrice || repProduct?.costPrice || 0,
    soldMethod,
    soldBy: req.auth.userId,
    soldAt: now,
    status: 'COMPLETED',
    exchangeInfo: {
      exchangedFromSaleId: originalSale._id,
      originalPrice: originalSale.soldPrice || 0,
      newPrice: finalNewPrice,
      priceDifference,
    },
  });

  await Item.updateOne({ _id: replacementItem._id }, { $set: { activeSaleId: replacementSale._id } });

  originalSale.exchangeInfo = {
    replacementSaleId: replacementSale._id,
    replacementProductName: repProduct?.name || 'Product',
    replacementCode: replacementItem.uniqueCode,
    originalPrice: originalSale.soldPrice || 0,
    newPrice: finalNewPrice,
    priceDifference,
  };
  await originalSale.save();

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'SALE_EXCHANGED',
    entityType: 'Sale',
    entityId: originalSale._id,
    metadata: {
      fromCode: originalSale.uniqueCodeSnapshot,
      toCode: replacementItem.uniqueCode,
      originalPrice: originalSale.soldPrice,
      newPrice: finalNewPrice,
      priceDifference,
      restock,
    },
    ip: req.ip,
  });

  res.status(201).json({
    originalSale,
    replacementSale,
    priceDifference,
  });
});

export const listSales = asyncHandler(async (req, res) => {
  const { status = 'ALL', method = 'ALL', productId = '', itemId = '', from = '', to = '', page = '1', limit = '30' } = req.query;
  const filter = { shopId: req.shopId };
  if (status && status !== 'ALL') filter.status = status;
  if (method && method !== 'ALL') filter.soldMethod = method;
  if (productId) filter.productId = productId;
  if (itemId) filter.itemId = itemId;
  if (from || to) {
    filter.soldAt = {};
    if (from) filter.soldAt.$gte = new Date(from);
    if (to) {
      const end = new Date(to);
      end.setHours(23, 59, 59, 999);
      filter.soldAt.$lte = end;
    }
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));

  const [sales, total] = await Promise.all([
    Sale.find(filter)
      .sort({ soldAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('soldBy', 'name')
      .populate('reversedBy', 'name')
      .lean(),
    Sale.countDocuments(filter),
  ]);

  res.json({
    sales,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});
