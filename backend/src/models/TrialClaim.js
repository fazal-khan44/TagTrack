import mongoose from 'mongoose';

const trialClaimSchema = new mongoose.Schema(
  {
    emailHash: { type: String, required: true, unique: true },
    phoneHash: { type: String, default: undefined },
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    claimedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

trialClaimSchema.index({ phoneHash: 1 }, { unique: true, sparse: true });

export const TrialClaim = mongoose.model('TrialClaim', trialClaimSchema);
