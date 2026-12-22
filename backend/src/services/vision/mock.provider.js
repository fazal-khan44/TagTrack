const MOCK_SAMPLES = [
  {
    name: 'Wireless Noise-Canceling Headphones',
    brand: 'Sony',
    category: 'Electronics',
    barcode: '',
    description: 'Over-ear wireless headphones with active noise cancellation and long battery life.',
    attributes: { color: 'Matte Black', connectivity: 'Bluetooth 5.2', type: 'Over-ear' },
    confidence: 0.91,
    alternatives: [
      {
        name: 'WH-CH720N Wireless Headphones',
        brand: 'Sony',
        category: 'Electronics',
        description: 'Lightweight everyday noise-canceling over-ear headphones.',
        attributes: { color: 'Black', type: 'Over-ear' },
        confidence: 0.72,
      },
      {
        name: 'QuietComfort 45 Headphones',
        brand: 'Bose',
        category: 'Electronics',
        description: 'Plush acoustic noise-canceling Bluetooth headset.',
        attributes: { color: 'Black', connectivity: 'Bluetooth' },
        confidence: 0.64,
      },
      {
        name: 'Live 660NC Wireless Headset',
        brand: 'JBL',
        category: 'Electronics',
        description: 'Adaptive noise-canceling headphones with signature bass.',
        attributes: { color: 'Black', type: 'Over-ear' },
        confidence: 0.56,
      },
    ],
  },
  {
    name: 'Insulated Stainless Steel Bottle 750ml',
    brand: 'Hydro Flask',
    category: 'Lifestyle',
    barcode: '',
    description: 'Double-wall vacuum insulated bottle that keeps drinks cold up to 24 hours.',
    attributes: { capacity: '750ml', material: 'Stainless Steel', color: 'Slate Blue' },
    confidence: 0.87,
    alternatives: [
      {
        name: 'Thermosteel Flip Lid Flask 750ml',
        brand: 'Milton',
        category: 'Lifestyle',
        description: 'Durable stainless steel insulated water flask.',
        attributes: { capacity: '750ml', material: 'Steel' },
        confidence: 0.71,
      },
      {
        name: 'Rambler Bottle 26oz',
        brand: 'YETI',
        category: 'Lifestyle',
        description: 'Heavy-duty insulated bottle with chug cap.',
        attributes: { capacity: '769ml', color: 'Blue' },
        confidence: 0.63,
      },
    ],
  },
  {
    name: 'Classic Running Sneakers',
    brand: 'Nike',
    category: 'Footwear',
    barcode: '',
    description: 'Breathable mesh running shoes with cushioned foam midsole.',
    attributes: { size: 'UK 9', color: 'White / Orange', material: 'Mesh' },
    confidence: 0.84,
    alternatives: [
      {
        name: 'Ultraboost Light Sneakers',
        brand: 'Adidas',
        category: 'Footwear',
        description: 'Responsive running shoes with knit upper.',
        attributes: { color: 'White', material: 'Primeknit' },
        confidence: 0.69,
      },
      {
        name: 'Velocity Nitro 2',
        brand: 'Puma',
        category: 'Footwear',
        description: 'All-rounder neutral road running shoe.',
        attributes: { color: 'White / Orange', material: 'Mesh' },
        confidence: 0.58,
      },
    ],
  },
];

export async function identifyWithMock(_buffer, _mimeType, hintName = '') {
  const lower = String(hintName || '').toLowerCase();
  if (lower.includes('low') || lower.includes('blur') || lower.includes('unknown')) {
    return {
      name: 'Unlabeled Retail Item',
      brand: '',
      category: 'General',
      barcode: '',
      description: 'Lighting too low for a confident match — please review or pick a suggestion below.',
      attributes: { note: 'Low lighting' },
      confidence: 0.42,
      alternatives: MOCK_SAMPLES[0].alternatives,
      provider: 'mock',
    };
  }
  const idx = Math.floor(Math.random() * MOCK_SAMPLES.length);
  return { ...MOCK_SAMPLES[idx], provider: 'mock' };
}
