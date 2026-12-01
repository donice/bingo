import { PHOTOS_BUCKET, supabase } from './supabase';

const MAX_EDGE = 1280;
const JPEG_QUALITY = 0.82;

// Downscale + re-encode to JPEG so uploads stay small on mobile data.
// Returns null when the file can't be decoded (caller shows an error).
export async function compressImage(file: File): Promise<Blob | null> {
  const bitmap = await loadImage(file);
  if (!bitmap) return null;

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, width, height);
  if ('close' in bitmap) bitmap.close();

  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', JPEG_QUALITY);
  });
}

async function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // fall through to <img> decoding
    }
  }
  return await new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

// Best-effort cleanup of every photo when the admin resets the event.
export async function clearAllPhotos(): Promise<void> {
  const bucket = supabase.storage.from(PHOTOS_BUCKET);
  try {
    const root = await bucket.list('');
    for (const folder of root.data ?? []) {
      if (!folder.name) continue;
      const inner = await bucket.list(folder.name);
      const paths = (inner.data ?? [])
        .filter((f) => f.name)
        .map((f) => `${folder.name}/${f.name}`);
      if (paths.length) await bucket.remove(paths);
    }
  } catch {
    // photos are non-critical; never block a reset on storage cleanup
  }
}
