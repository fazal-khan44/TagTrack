import mongoose from 'mongoose';

const billLineItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    unitCodes: [{ type: String }],
    saleIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Sale' }],
  },
  { _id: false }
);

const customerBillSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    billNumber: { type: String, required: true, unique: true },
    customerName: { type: String, trim: true, default: 'Walk-in Customer', maxlength: 120 },
    customerEmail: { type: String, trim: true, lowercase: true, default: '', maxlength: 160 },
    customerPhone: { type: String, trim: true, default: '', maxlength: 30 },
    items: { type: [billLineItemSchema], default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    paymentMethod: { type: String, enum: ['CASH', 'UPI', 'CARD', 'OTHER'], default: 'CASH' },
    soldMethod: { type: String, enum: ['QR', 'BARCODE', 'AI', 'SEARCH'], default: 'SEARCH' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emailedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

customerBillSchema.index({ shopId: 1, createdAt: -1 });
customerBillSchema.index({ shopId: 1, billNumber: 1 });

export const CustomerBill = mongoose.model('CustomerBill', customerBillSchema);
