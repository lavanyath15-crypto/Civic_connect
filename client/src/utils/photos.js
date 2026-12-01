import { MAX_PHOTO_BYTES, PHOTO_TYPES } from './complaints';

const MAX_SIDE = 1600;

// Re-encodes a photo as a JPEG no larger than 1600 px on its longest side, so ordinary phone
// photos fit the 2 MB-per-photo rule and a whole upload stays under Vercel's 4.5 MB request limit.
async function shrink(file) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error(`${file.name} could not be read as an image`);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // transparent PNG areas become white instead of black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error(`${file.name} could not be prepared for upload`);
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}

// Checks the chosen files, shrinks them, and returns upload-ready files. Throws an Error with a user-facing message.
export async function preparePhotos(files) {
  const bad = files.find(file => !PHOTO_TYPES.includes(file.type));
  if (bad) throw new Error(`${bad.name} is not a JPG, PNG or WebP image`);
  const ready = await Promise.all(files.map(shrink));
  const big = ready.find(file => file.size > MAX_PHOTO_BYTES);
  if (big) throw new Error(`${big.name} is still larger than 2 MB after resizing`);
  return ready;
}
