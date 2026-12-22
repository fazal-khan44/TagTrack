import crypto from 'crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

/**
 * Generates a globally unique, human-friendly TagTrack unit code.
 * Example: TT-4K9M-8X2P7Q
 */
export function generateUniqueItemCode() {
  return `TT-${randomToken(4)}-${randomToken(6)}`;
}

export function buildQrPayload(uniqueCode) {
  return `tagtrack://item/${uniqueCode}`;
}

export function mintItemDocs({ shopId, product, quantity, userId, serialNumber = '', notes = '' }) {
  const docs = [];
  for (let i = 0; i < quantity; i += 1) {
    const uniqueCode = generateUniqueItemCode();
    docs.push({
      shopId,
      productId: product._id,
      uniqueCode,
      qrPayload: buildQrPayload(uniqueCode),
      status: 'IN_STOCK',
      costPrice: product.costPrice || 0,
      sellingPrice: product.sellingPrice || 0,
      serialNumber: quantity === 1 ? serialNumber : '',
      addedBy: userId || null,
      notes,
    });
  }
  return docs;
}
