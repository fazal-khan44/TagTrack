import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
    env.CLOUDINARY_API_KEY &&
    env.CLOUDINARY_API_SECRET &&
    !env.CLOUDINARY_CLOUD_NAME.startsWith('your-')
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
}

export async function uploadProductImage(buffer, mimeType, folder = 'tagtrack/products') {
  if (!isConfigured) {
    // Local/dev fallback: store as inline data URL so product images work even without Cloudinary keys
    const safeMime = mimeType || 'image/jpeg';
    const base64 = buffer.toString('base64');
    return {
      url: `data:${safeMime};base64,${base64}`,
      publicId: '',
      storage: 'inline',
    };
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ width: 900, crop: 'limit', quality: 'auto' }] },
      (err, result) => {
        if (err) return reject(err);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          storage: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
}
