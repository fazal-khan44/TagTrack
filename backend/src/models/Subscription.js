import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, unique: true },
    planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
    interval: { type: String, enum: ['TRIAL', 'MONTHLY', 'ANNUAL'], default: 'TRIAL' },
    status: {
      type: String,
      enum: ['TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'],
      default: 'TRIALING',
    },
    trialEndsAt: { type: Date, default: null },
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: { type: Date, required: true },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    razorpaySubscriptionId: { type: String, default: undefined },
    usage: {
      itemsCount: { type: Number, default: 0, min: 0 },
      aiScansUsed: { type: Number, default: 0, min: 0 },
      usagePeriodKey: { type: String, default: () => new Date().toISOString().slice(0, 7) },
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ razorpaySubscriptionId: 1 }, { unique: true, sparse: true });
subscriptionSchema.index({ status: 1, currentPeriodEnd: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
