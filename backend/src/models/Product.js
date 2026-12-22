import mongoose from 'mongoose';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    brand: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: 'General' },
    sku: { type: String, trim: true, default: '' },
    barcode: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
    costPrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    images: { type: [productImageSchema], default: [] },
    source: { type: String, enum: ['AI', 'BARCODE', 'MANUAL', 'CSV'], default: 'MANUAL' },
    inStockCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index(
  { shopId: 1, barcode: 1 },
  { unique: true, partialFilterExpression: { barcode: { $gt: '' } } }
);
productSchema.index(
  { shopId: 1, sku: 1 },
  { unique: true, partialFilterExpression: { sku: { $gt: '' } } }
);
productSchema.index({ shopId: 1, category: 1, isArchived: 1 });
productSchema.index({ shopId: 1, inStockCount: 1, lowStockThreshold: 1 });
productSchema.index({ name: 'text', brand: 'text', category: 'text', barcode: 'text' });

export const Product = mongoose.model('Product', productSchema);
