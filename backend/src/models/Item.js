import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    uniqueCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    qrPayload: { type: String, required: true },
    status: {
      type: String,
      enum: ['IN_STOCK', 'SOLD', 'RETURNED', 'DAMAGED'],
      default: 'IN_STOCK',
    },
    costPrice: { type: Number, default: 0, min: 0 },
    sellingPrice: { type: Number, default: 0, min: 0 },
    serialNumber: { type: String, trim: true, default: '' },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    soldAt: { type: Date, default: null },
    soldBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    activeSaleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', default: null },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

itemSchema.index({ shopId: 1, productId: 1, status: 1 });
itemSchema.index({ shopId: 1, status: 1, soldAt: -1 });
itemSchema.index({ shopId: 1, createdAt: -1 });

export const Item = mongoose.model('Item', itemSchema);
