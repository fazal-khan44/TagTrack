import { env } from '../../config/env.js';
import { identifyWithMock } from './mock.provider.js';
import { identifyWithGemini } from './gemini.provider.js';
import { identifyWithOpenAI } from './openai.provider.js';

export async function identifyProductImage(buffer, mimeType, options = {}) {
  const provider = env.VISION_PROVIDER || 'mock';
  if (provider === 'gemini') return identifyWithGemini(buffer, mimeType);
  if (provider === 'openai') return identifyWithOpenAI(buffer, mimeType);
  return identifyWithMock(buffer, mimeType, options.fileName);
}
