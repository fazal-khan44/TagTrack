import mongoose from 'mongoose';

const aiScanSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    mode: { type: String, enum: ['ADD_IDENTIFY', 'SELL_MATCH'], default: 'ADD_IDENTIFY' },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    provider: { type: String, enum: ['gemini', 'openai', 'mock'], default: 'mock' },
    prediction: {
      name: { type: String, default: '' },
      brand: { type: String, default: '' },
      category: { type: String, default: 'General' },
      barcode: { type: String, default: '' },
      description: { type: String, default: '' },
      attributes: { type: mongoose.Schema.Types.Mixed, default: {} },
      confidence: { type: Number, default: 0, min: 0, max: 1 },
      alternatives: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    matchedProductIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    confirmed: { type: Boolean, default: false },
    latencyMs: { type: Number, default: 0 },
  },
  { timestamps: true }
);

aiScanSchema.index({ shopId: 1, createdAt: -1 });

export const AiScan = mongoose.model('AiScan', aiScanSchema);
