import { Item } from '../models/Item.js';
import { Product } from '../models/Product.js';
import { Subscription } from '../models/Subscription.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { assertCanAddItems } from '../middleware/subscription.js';
import { logAudit } from '../middleware/audit.js';
import { mintItemDocs } from '../services/qr.service.js';

export const listItems = asyncHandler(async (req, res) => {
  const { productId, status, search = '', page = '1', limit = '50' } = req.query;
  const filter = { shopId: req.shopId };
  if (productId) filter.productId = productId;
  if (status && status !== 'ALL') filter.status = status;
  if (search && String(search).trim()) {
    const q = String(search).trim();
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ uniqueCode: rx }, { serialNumber: rx }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('productId', 'name brand category barcode sellingPrice')
      .lean(),
    Item.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.max(1, Math.ceil(total / limitNum)) },
  });
});

export const getItemByCode = asyncHandler(async (req, res) => {
  let code = String(req.params.uniqueCode || '').trim();
  if (code.toLowerCase().startsWith('tagtrack://item/')) {
    code = code.slice('tagtrack://item/'.length);
  }
  code = code.toUpperCase();

  const item = await Item.findOne({ shopId: req.shopId, uniqueCode: code })
    .populate('productId', 'name brand category barcode sellingPrice costPrice images')
    .populate('soldBy', 'name')
    .lean();

  if (!item) {
    throw new AppError(`No unit found with code ${code}`, 404, 'ITEM_NOT_FOUND');
  }

  res.json({ item });
});

export const mintItemsForProduct = asyncHandler(async (req, res) => {
  const { quantity, serialNumber = '', notes = '' } = req.body;
  const product = await Product.findOne({ _id: req.params.id, shopId: req.shopId });
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  await assertCanAddItems(req.shopId, quantity);

  const docs = mintItemDocs({
    shopId: req.shopId,
    product,
    quantity,
    userId: req.auth.userId,
    serialNumber,
    notes,
  });

  const items = await Item.insertMany(docs);
  product.inStockCount += quantity;
  await product.save();

  await Subscription.updateOne(
    { shopId: req.shopId },
    { $inc: { 'usage.itemsCount': quantity } }
  );

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'ITEMS_MINTED',
    entityType: 'Product',
    entityId: product._id,
    metadata: { quantity, sampleCode: items[0]?.uniqueCode },
    ip: req.ip,
  });

  res.status(201).json({ items, inStockCount: product.inStockCount });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, shopId: req.shopId });
  if (!item) {
    throw new AppError('Item not found', 404, 'ITEM_NOT_FOUND');
  }
  if (item.status === 'SOLD' && req.body.status && req.body.status !== 'SOLD') {
    throw new AppError('Use Undo or Return on sales history to change a sold item.', 409, 'ITEM_ALREADY_SOLD');
  }

  const prevStatus = item.status;
  Object.assign(item, req.body);
  await item.save();

  if (prevStatus !== item.status) {
    if (prevStatus === 'IN_STOCK' && item.status === 'DAMAGED') {
      await Product.updateOne({ _id: item.productId, inStockCount: { $gt: 0 } }, { $inc: { inStockCount: -1 } });
    } else if (prevStatus === 'DAMAGED' && item.status === 'IN_STOCK') {
      await Product.updateOne({ _id: item.productId }, { $inc: { inStockCount: 1 } });
    }

    await logAudit({
      shopId: req.shopId,
      actorId: req.auth.userId,
      actorRole: req.auth.role,
      action: item.status === 'DAMAGED' ? 'ITEM_REMOVED' : 'ITEM_RESTORED',
      entityType: 'Item',
      entityId: item._id,
      metadata: { uniqueCode: item.uniqueCode, from: prevStatus, to: item.status, notes: item.notes || '' },
      ip: req.ip,
    });
  }

  res.json({ item });
});

export const getQrBatch = asyncHandler(async (req, res) => {
  const { productId, ids } = req.query;
  const filter = { shopId: req.shopId, status: 'IN_STOCK' };
  if (productId) filter.productId = productId;
  if (ids) {
    filter._id = { $in: String(ids).split(',').map((s) => s.trim()).filter(Boolean) };
  }

  const items = await Item.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('productId', 'name brand sellingPrice')
    .lean();

  res.json({ items });
});
