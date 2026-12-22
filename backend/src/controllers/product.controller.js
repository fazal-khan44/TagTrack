import { Product } from '../models/Product.js';
import { Item } from '../models/Item.js';
import { Subscription } from '../models/Subscription.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { logAudit } from '../middleware/audit.js';
import { assertCanAddItems } from '../middleware/subscription.js';
import { mintItemDocs } from '../services/qr.service.js';
import { lookupBarcode } from '../services/barcode.service.js';
import { uploadProductImage } from '../services/cloudinary.service.js';

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    lowStock = '',
    archived = 'false',
    page = '1',
    limit = '24',
  } = req.query;

  const filter = { shopId: req.shopId, isArchived: archived === 'true' };
  if (category && category !== 'ALL') {
    filter.category = category;
  }
  if (lowStock === 'true') {
    filter.$expr = { $lte: ['$inStockCount', '$lowStockThreshold'] };
  }
  if (search && String(search).trim()) {
    const q = String(search).trim();
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { category: rx }, { barcode: rx }, { sku: rx }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [products, total, categories] = await Promise.all([
    Product.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limitNum).lean(),
    Product.countDocuments(filter),
    Product.distinct('category', { shopId: req.shopId, isArchived: false }),
  ]);

  res.json({
    products,
    categories: categories.filter(Boolean).sort(),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

export const getProductDetail = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, shopId: req.shopId }).lean();
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const items = await Item.find({ shopId: req.shopId, productId: product._id })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('addedBy', 'name')
    .populate('soldBy', 'name')
    .lean();

  const statusCounts = { IN_STOCK: 0, SOLD: 0, RETURNED: 0, DAMAGED: 0 };
  for (const item of items) {
    statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
  }

  res.json({ product, items, statusCounts });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { quantity = 1, serialNumber = '', ...payload } = req.body;
  if (quantity > 0) {
    await assertCanAddItems(req.shopId, quantity);
  }

  const lowStockThreshold = payload.lowStockThreshold ?? req.shop?.lowStockDefault ?? 5;
  const product = await Product.create({
    ...payload,
    lowStockThreshold,
    shopId: req.shopId,
    inStockCount: quantity,
    soldCount: 0,
  });

  let createdItems = [];
  if (quantity > 0) {
    const docs = mintItemDocs({
      shopId: req.shopId,
      product,
      quantity,
      userId: req.auth.userId,
      serialNumber,
    });
    createdItems = await Item.insertMany(docs);
    await Subscription.updateOne(
      { shopId: req.shopId },
      { $inc: { 'usage.itemsCount': quantity } }
    );
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'PRODUCT_CREATED',
    entityType: 'Product',
    entityId: product._id,
    metadata: { name: product.name, source: product.source, initialQuantity: quantity },
    ip: req.ip,
  });

  res.status(201).json({ product, items: createdItems });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId },
    { $set: req.body },
    { new: true, runValidators: true }
  ).lean();

  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'PRODUCT_UPDATED',
    entityType: 'Product',
    entityId: product._id,
    metadata: req.body,
    ip: req.ip,
  });

  res.json({ product });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, shopId: req.shopId },
    { $set: { isArchived: true } },
    { new: true }
  ).lean();

  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'PRODUCT_ARCHIVED',
    entityType: 'Product',
    entityId: product._id,
    ip: req.ip,
  });

  res.json({ product });
});

export const barcodeLookup = asyncHandler(async (req, res) => {
  const result = await lookupBarcode(req.shopId, req.params.code);
  res.json(result);
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select an image file.', 400, 'IMAGE_REQUIRED');
  }
  const uploaded = await uploadProductImage(req.file.buffer, req.file.mimetype, 'tagtrack/products');
  res.status(201).json({ url: uploaded.url, publicId: uploaded.publicId });
});

const PLAN_CSV_ROW_UNIT_LIMIT = {
  TRIAL: 50,
  STARTER: 50,
  GROWTH: 500,
  PRO: 1000,
};

export const importCsvProducts = asyncHandler(async (req, res) => {
  const { rows } = req.body;
  const sub = await Subscription.findOne({ shopId: req.shopId }).populate('planId').lean();
  const planCode = sub?.planId?.code || 'TRIAL';
  const maxUnitsPerRow = PLAN_CSV_ROW_UNIT_LIMIT[planCode] ?? 50;

  const overLimitRow = rows.find((r) => (Number(r.quantity) || 0) > maxUnitsPerRow);
  if (overLimitRow) {
    throw new AppError(
      `Row "${overLimitRow.name}" has qty ${overLimitRow.quantity}, exceeding your ${planCode} plan limit of ${maxUnitsPerRow} units per row. Upgrade to import larger batches.`,
      402,
      'CSV_ROW_LIMIT_REACHED',
      { planCode, maxUnitsPerRow, rowName: overLimitRow.name, quantity: overLimitRow.quantity }
    );
  }

  const totalUnits = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);
  if (totalUnits > 0) {
    await assertCanAddItems(req.shopId, totalUnits);
  }

  const results = { created: 0, updated: 0, unitsMinted: 0, errors: [] };

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    try {
      const qty = Number(row.quantity) || 0;
      let product = null;
      if (row.barcode) {
        product = await Product.findOne({ shopId: req.shopId, barcode: row.barcode });
      }
      if (!product) {
        product = await Product.create({
          shopId: req.shopId,
          name: row.name,
          brand: row.brand || '',
          category: row.category || 'General',
          sku: row.sku || '',
          barcode: row.barcode || '',
          costPrice: row.costPrice || 0,
          sellingPrice: row.sellingPrice || 0,
          lowStockThreshold: row.lowStockThreshold ?? 5,
          source: 'CSV',
          inStockCount: qty,
          soldCount: 0,
        });
        results.created += 1;
      } else {
        product.inStockCount += qty;
        await product.save();
        results.updated += 1;
      }

      if (qty > 0) {
        const docs = mintItemDocs({
          shopId: req.shopId,
          product,
          quantity: qty,
          userId: req.auth.userId,
        });
        await Item.insertMany(docs);
        results.unitsMinted += qty;
      }
    } catch (err) {
      results.errors.push({ row: i + 1, name: row.name, message: err.message });
    }
  }

  if (results.unitsMinted > 0) {
    await Subscription.updateOne(
      { shopId: req.shopId },
      { $inc: { 'usage.itemsCount': results.unitsMinted } }
    );
  }

  await logAudit({
    shopId: req.shopId,
    actorId: req.auth.userId,
    actorRole: req.auth.role,
    action: 'CSV_IMPORT',
    entityType: 'Product',
    metadata: results,
    ip: req.ip,
  });

  res.status(201).json(results);
});
