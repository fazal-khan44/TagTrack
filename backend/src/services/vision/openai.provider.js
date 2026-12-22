import { env } from '../../config/env.js';

export async function identifyWithOpenAI(buffer, mimeType) {
  if (!env.OPENAI_API_KEY || env.OPENAI_API_KEY.startsWith('your-')) {
    throw new Error('OPENAI_API_KEY is not configured on the server.');
  }

  const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL,
      response_format: { type: 'json_object' },
      temperature: 0.2,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Identify this retail product. Return JSON with most probable match AND 3 similar alternatives: {"name":"","brand":"","category":"","barcode":"","description":"","attributes":{},"confidence":0.0,"alternatives":[{"name":"","brand":"","category":"","description":"","attributes":{},"confidence":0.0}]}',
            },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const raw = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
  const norm = (o = {}) => ({
    name: String(o.name || '').trim(),
    brand: String(o.brand || '').trim(),
    category: String(o.category || 'General').trim(),
    barcode: String(o.barcode || '').trim(),
    description: String(o.description || '').trim(),
    attributes: typeof o.attributes === 'object' && o.attributes ? o.attributes : {},
    confidence: Math.max(0, Math.min(1, Number(o.confidence) || 0)),
  });
  return {
    ...norm(raw),
    alternatives: Array.isArray(raw.alternatives) ? raw.alternatives.slice(0, 4).map(norm).filter((a) => a.name) : [],
    provider: 'openai',
  };
}
