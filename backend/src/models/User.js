import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', default: null },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: undefined },
    address: { type: String, trim: true, default: '', maxlength: 300 },
    designation: { type: String, trim: true, default: '', maxlength: 60 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['SUPER_ADMIN', 'ADMIN', 'STAFF'], default: 'ADMIN' },
    isEmailVerified: { type: Boolean, default: false },
    isPhoneVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    themePreference: { type: String, enum: ['light', 'dark'], default: 'light' },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

userSchema.index({ phone: 1 }, { unique: true, sparse: true });
userSchema.index({ shopId: 1, role: 1 });

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id.toString(),
    shopId: this.shopId ? this.shopId.toString() : null,
    name: this.name,
    email: this.email,
    phone: this.phone || '',
    address: this.address || '',
    designation: this.designation || '',
    role: this.role,
    isEmailVerified: this.isEmailVerified,
    isPhoneVerified: this.isPhoneVerified,
    isActive: this.isActive,
    themePreference: this.themePreference,
    lastLoginAt: this.lastLoginAt,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
