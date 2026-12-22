import { env } from '../../config/env.js';

const SYSTEM_PROMPT = `You are a retail inventory product identifier. Analyze the image and return ONLY valid JSON with this exact shape:
{
  "name": "most probable concise product name",
  "brand": "brand name or empty string",
  "category": "single category like Electronics, Smartphones, Apparel, Grocery, Footwear, Cosmetics, Lifestyle, General",
  "barcode": "visible barcode digits or empty string",
  "description": "1-2 sentence concise retail description of the product",
  "attributes": { "color": "...", "size": "...", "material": "...", "model": "..." },
  "confidence": 0.0 to 1.0,
  "alternatives": [
    {
      "name": "similar probable product name",
      "brand": "brand name",
      "category": "category",
      "description": "short 1 sentence description",
      "attributes": { "color": "...", "model": "..." },
      "confidence": 0.0 to 1.0
    }
  ]
}
Always provide the single MOST probable match in the top-level fields AND 3 distinct similar alternatives in "alternatives" ranked by likelihood (even if visual details are partially obscured, give your best probable retail guesses).`;

function normalizeItem(obj = {}) {
  return {
    name: String(obj.name || '').trim(),
    brand: String(obj.brand || '').trim(),
    category: String(obj.category || 'General').trim(),
    barcode: String(obj.barcode || '').trim(),
    description: String(obj.description || '').trim(),
    attributes: typeof obj.attributes === 'object' && obj.attributes ? obj.attributes : {},
    confidence: Math.max(0, Math.min(1, Number(obj.confidence) || 0)),
  };
}

function parseAiJson(text) {
  const cleaned = String(text || '')
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned);
  const main = normalizeItem(parsed);
  const alternatives = Array.isArray(parsed.alternatives)
    ? parsed.alternatives.slice(0, 4).map(normalizeItem).filter((a) => a.name)
    : [];
  return { ...main, alternatives };
}

export async function identifyWithGemini(buffer, mimeType) {
  if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY.startsWith('your-')) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            { inline_data: { mime_type: mimeType, data: buffer.toString('base64') } },
          ],
        },
      ],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return { ...parseAiJson(rawText), provider: 'gemini' };
}
