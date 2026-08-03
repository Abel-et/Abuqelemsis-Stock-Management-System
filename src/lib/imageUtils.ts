/**
 * Image processing utilities for client-side optimization, compression,
 * file validation, and responsive variant formatting.
 */

export const MAX_IMAGE_INPUT_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif'
];

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  mimeType?: string;
}

/**
 * Validates an image file type and size.
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: 'No image file provided.' };
  }

  // Check file type
  const isImageMime = file.type.startsWith('image/') || ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase());
  if (!isImageMime) {
    return {
      valid: false,
      error: `Invalid file type "${file.type}". Please upload a valid image (JPEG, PNG, WebP, GIF).`
    };
  }

  // Check file size
  if (file.size > MAX_IMAGE_INPUT_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Image size (${sizeMb}MB) exceeds the maximum limit of 10MB.`
    };
  }

  return { valid: true };
}

/**
 * Compresses and resizes an image on an HTML5 canvas before uploading.
 * High-megapixel mobile camera photos are downscaled (e.g. to max 1200x1200px)
 * and encoded as JPEG at 0.82 quality to ensure high speed & lightweight network payload.
 */
export async function compressAndOptimizeImage(
  file: File,
  options: CompressOptions = {}
): Promise<File> {
  const {
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.82,
    mimeType = 'image/jpeg'
  } = options;

  // Validate before processing
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  // Skip compression for small files (< 150KB) that are already optimized
  if (file.size < 150 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/webp')) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let width = img.width;
      let height = img.height;

      // Calculate aspect ratio downscaling
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        // Fallback to original file if canvas context unavailable
        resolve(file);
        return;
      }

      // Smooth image rendering
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Draw background white to avoid black canvas for transparent PNGs converted to JPEG
      if (mimeType === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        blob => {
          if (!blob) {
            resolve(file); // Fallback to original if blob creation fails
            return;
          }

          const fileName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
          const compressedFile = new File([blob], fileName, {
            type: mimeType,
            lastModified: Date.now()
          });

          resolve(compressedFile);
        },
        mimeType,
        quality
      );
    };

    img.onerror = err => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image for compression. The image may be corrupted.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Returns a default SVG placeholder for products when image is absent or fails to load.
 */
export function getDefaultProductPlaceholder(name: string = 'Product'): string {
  const initial = (name.trim()[0] || 'P').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
    <rect width="100%" height="100%" fill="#f4f1ea"/>
    <rect x="20" y="20" width="260" height="260" rx="16" fill="#eae4d8" stroke="#d5ccb9" stroke-width="2" stroke-dasharray="6 6"/>
    <circle cx="150" cy="130" r="45" fill="#8c7853" opacity="0.15"/>
    <text x="150" y="145" font-family="Georgia, serif" font-size="44" font-weight="bold" fill="#8c7853" text-anchor="middle">${initial}</text>
    <text x="150" y="220" font-family="sans-serif" font-size="14" font-weight="600" fill="#a0937d" text-anchor="middle">አቡቀለምሲስ</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Transforms an image URL to serve responsive variants:
 * - 'thumb': thumbnail (150px) for lists/tables
 * - 'card': medium card (400px) for POS grids
 * - 'detail': large high-res (800px) for inspection dialogs
 */
export function getResponsiveImageUrl(
  url: string | undefined | null,
  variant: 'thumb' | 'card' | 'detail' = 'card',
  fallbackName: string = 'Product'
): string {
  if (!url || !url.trim()) {
    return getDefaultProductPlaceholder(fallbackName);
  }

  const cleanUrl = url.trim();

  // Cloudinary URL dynamic transformations
  if (cleanUrl.includes('cloudinary.com') && cleanUrl.includes('/upload/')) {
    let transformation = '';
    switch (variant) {
      case 'thumb':
        transformation = 'upload/c_fill,w_150,h_150,q_auto,f_auto/';
        break;
      case 'card':
        transformation = 'upload/c_fill,w_400,h_400,q_auto,f_auto/';
        break;
      case 'detail':
        transformation = 'upload/c_limit,w_800,h_800,q_auto,f_auto/';
        break;
    }
    return cleanUrl.replace('/upload/', `/${transformation}`);
  }

  // Unsplash URL dynamic width parameters
  if (cleanUrl.includes('images.unsplash.com')) {
    const width = variant === 'thumb' ? 150 : variant === 'card' ? 400 : 800;
    try {
      const parsed = new URL(cleanUrl);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('q', '80');
      return parsed.toString();
    } catch {
      return cleanUrl;
    }
  }

  return cleanUrl;
}
