import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productNameSnapshot: { type: String, required: true },
    uniqueCodeSnapshot: { type: String, required: true },
    soldPrice: { type: Number, required: true, min: 0 },
    costPriceSnapshot: { type: Number, default: 0, min: 0 },
    soldMethod: {
      type: String,
      enum: ['QR', 'BARCODE', 'AI', 'SEARCH'],
      default: 'SEARCH',
    },
    soldBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    soldAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['COMPLETED', 'UNDONE', 'RETURNED', 'EXCHANGED'],
      default: 'COMPLETED',
    },
    reversalReason: { type: String, default: '', maxlength: 500 },
    reversedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reversedAt: { type: Date, default: null },
    exchangeInfo: {
      replacementSaleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', default: null },
      replacementProductName: { type: String, default: '' },
      replacementCode: { type: String, default: '' },
      exchangedFromSaleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', default: null },
      originalPrice: { type: Number, default: 0 },
      newPrice: { type: Number, default: 0 },
      priceDifference: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

saleSchema.index({ shopId: 1, soldAt: -1 });
saleSchema.index({ shopId: 1, status: 1, soldAt: -1 });
saleSchema.index({ shopId: 1, productId: 1, status: 1 });
saleSchema.index({ itemId: 1, soldAt: -1 });

export const Sale = mongoose.model('Sale', saleSchema);
