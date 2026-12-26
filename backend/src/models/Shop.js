import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    businessType: { type: String, trim: true, default: '', maxlength: 80 },
    gstNumber: { type: String, trim: true, uppercase: true, default: '', maxlength: 32 },
    city: { type: String, trim: true, default: '', maxlength: 80 },
    currency: { type: String, default: 'INR', uppercase: true, trim: true },
    timezone: { type: String, default: 'Asia/Kolkata', trim: true },
    phone: { type: String, trim: true, default: '' },
    address: { type: String, trim: true, default: '' },
    logoUrl: { type: String, default: '' },
    status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE', index: true },
    lowStockDefault: { type: Number, default: 5, min: 0 },
    settings: {
      qrLabelSize: { type: String, enum: ['small', 'medium', 'large'], default: 'medium' },
      defaultTheme: { type: String, enum: ['light', 'dark'], default: 'light' },
      taxPercent: { type: Number, default: 0, min: 0, max: 100 },
    },
  },
  { timestamps: true }
);

export const Shop = mongoose.model('Shop', shopSchema);
