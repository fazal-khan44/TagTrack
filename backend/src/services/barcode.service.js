import { Product } from '../models/Product.js';
import { env } from '../config/env.js';

async function fetchOpenFacts(host, barcode) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(
      `https://${host}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,brands,categories,quantity,image_front_url`,
      { signal: controller.signal, headers: { 'User-Agent': 'TagTrack-Inventory/1.0' } }
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.status === 1 && json?.product?.product_name) {
      const p = json.product;
      const primaryCategory = String(p.categories || 'General')
        .split(',')[0]
        .replace(/^[a-z]{2}:/, '')
        .trim();
      return {
        name: p.product_name.trim(),
        brand: String(p.brands || '').split(',')[0].trim(),
        category: primaryCategory || 'General',
        description: '',
        attributes: p.quantity ? { weight: p.quantity } : {},
        images: p.image_front_url ? [{ url: p.image_front_url, publicId: '' }] : [],
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchUpcItemDb(barcode) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const hasKey = Boolean(env.UPCITEMDB_API_KEY);
    const url = hasKey
      ? `https://api.upcitemdb.com/prod/v1/lookup?upc=${encodeURIComponent(barcode)}`
      : `https://api.upcitemdb.com/prod/trial/lookup?upc=${encodeURIComponent(barcode)}`;
    const headers = hasKey
      ? { user_key: env.UPCITEMDB_API_KEY, key_type: '3scale' }
      : {};
    const res = await fetch(url, { signal: controller.signal, headers });
    if (!res.ok) return null;
    const json = await res.json();
    const item = json?.items?.[0];
    if (!item?.title) return null;
    return {
      name: item.title,
      brand: item.brand || '',
      category: (item.category || 'General').split('>').pop().trim() || 'General',
      description: item.description || '',
      attributes: item.size ? { size: item.size } : {},
      images: item.images?.[0] ? [{ url: item.images[0], publicId: '' }] : [],
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Barcode lookup pipeline:
 * 1) Shop's own catalog (isolated by shopId)
 * 2) Free public databases (Open Food Facts -> Open Products Facts -> UPCitemdb trial/key)
 * 3) Fallback prefilled manual form payload
 */
export async function lookupBarcode(shopId, rawCode) {
  const barcode = String(rawCode || '').trim();
  if (!barcode) {
    return { source: 'NOT_FOUND', barcode: '', suggestion: null };
  }

  // 1) Own shop catalog
  const existing = await Product.findOne({ shopId, barcode, isArchived: false }).lean();
  if (existing) {
    return { source: 'CATALOG', barcode, product: existing };
  }

  if (env.BARCODE_PROVIDER !== 'none') {
    // 2) Free no-key Open Food Facts & Open Products Facts
    const openSuggestion =
      (await fetchOpenFacts('world.openfoodfacts.org', barcode)) ||
      (await fetchOpenFacts('world.openproductsfacts.org', barcode));

    if (openSuggestion) {
      return { source: 'PUBLIC_DB', barcode, suggestion: openSuggestion };
    }

    // 3) UPCitemdb (100 free/day without key, or higher with UPCITEMDB_API_KEY)
    const upcSuggestion = await fetchUpcItemDb(barcode);
    if (upcSuggestion) {
      return { source: 'PUBLIC_DB', barcode, suggestion: upcSuggestion };
    }
  }

  // 4) Not found — prefill barcode in manual form
  return {
    source: 'NOT_FOUND',
    barcode,
    suggestion: {
      name: '',
      brand: '',
      category: 'General',
      barcode,
      attributes: {},
      images: [],
    },
  };
}
