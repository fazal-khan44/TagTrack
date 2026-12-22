import mongoose from 'mongoose';

const invoiceSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    subscriptionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    planName: { type: String, default: '' },
    interval: { type: String, enum: ['MONTHLY', 'ANNUAL'], default: 'MONTHLY' },
    amountPaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    status: {
      type: String,
      enum: ['PAID', 'PENDING', 'FAILED', 'REFUNDED'],
      default: 'PAID',
    },
    razorpayPaymentId: { type: String, default: undefined },
    razorpayInvoiceId: { type: String, default: '' },
    paidAt: { type: Date, default: Date.now },
    periodStart: { type: Date, default: Date.now },
    periodEnd: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

invoiceSchema.index({ shopId: 1, createdAt: -1 });
invoiceSchema.index({ razorpayPaymentId: 1 }, { unique: true, sparse: true });

export const Invoice = mongoose.model('Invoice', invoiceSchema);
