import mongoose from 'mongoose';

const planSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    monthlyPricePaise: { type: Number, required: true, min: 0 },
    annualPricePaise: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', uppercase: true },
    limits: {
      maxItems: { type: Number, required: true, min: 1 },
      maxAiScansPerMonth: { type: Number, required: true, min: 0 },
      maxUsers: { type: Number, required: true, min: 1 },
    },
    features: [{ type: String }],
    razorpayMonthlyPlanId: { type: String, default: '' },
    razorpayAnnualPlanId: { type: String, default: '' },
    isHighlighted: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Plan = mongoose.model('Plan', planSchema);
