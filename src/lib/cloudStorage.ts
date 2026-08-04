import { compressAndOptimizeImage, validateImageFile } from './imageUtils';
import { apiFetch } from './apiClient';

export interface CloudUploadResult {
  url: string;
  publicId?: string;
}

export interface CloudUploadOptions {
  oldImageUrl?: string;
  onProgress?: (progressPercent: number) => void;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

/**
 * Uploads an image file to cloud storage.
 * - Compresses and downscales image on client-side canvas before uploading.
 * - Attempts direct client-to-cloud upload to Cloudinary if configured.
 * - Falls back to server upload authorization endpoint.
 * - Ensures NO image binaries are saved in database or local app filesystem.
 * - Safely requests old image cloud asset retirement if oldImageUrl is supplied.
 */
export async function uploadImageToCloud(
  file: File,
  options: CloudUploadOptions = {}
): Promise<CloudUploadResult> {
  const {
    oldImageUrl,
    onProgress,
    maxWidth = 1200,
    maxHeight = 1200,
    quality = 0.82
  } = options;

  // 1. Client-side validation
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid image file.');
  }

  // 2. Client-side compression and optimization
  onProgress?.(15);
  const compressedFile = await compressAndOptimizeImage(file, {
    maxWidth,
    maxHeight,
    quality,
    mimeType: 'image/jpeg'
  });
  onProgress?.(35);

  let uploadResult: CloudUploadResult | null = null;

  // Check for client-side Cloudinary configuration
  const metaEnv = (import.meta as any).env || {};
  const viteCloudName = metaEnv.VITE_CLOUDINARY_CLOUD_NAME;
  const viteUploadPreset = metaEnv.VITE_CLOUDINARY_UPLOAD_PRESET;

  if (viteCloudName && viteUploadPreset) {
    try {
      onProgress?.(50);
      const formData = new FormData();
      formData.append('file', compressedFile);
      formData.append('upload_preset', viteUploadPreset);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${viteCloudName}/image/upload`, {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        onProgress?.(90);
        uploadResult = {
          url: data.secure_url || data.url,
          publicId: data.public_id
        };
      }
    } catch (e) {
      console.warn('Direct Cloudinary upload skipped, trying server upload endpoint...', e);
    }
  }

  // Fallback to server-authorized cloud upload endpoint
  if (!uploadResult) {
    onProgress?.(55);
    const formData = new FormData();
    formData.append('image', compressedFile);

    // Call server upload route
    // ✅ Fixed code:
    const token = localStorage.getItem('token') || localStorage.getItem('abu_auth_token');
    const response = await fetch('/api/upload-image', {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Upload failed with status ${response.status}`);
    }

    const data = await response.json();
    onProgress?.(90);
    uploadResult = {
      url: data.url,
      publicId: data.publicId
    };
  }

  onProgress?.(95);

  // Safely retire old asset if an existing image URL was replaced
  if (oldImageUrl && oldImageUrl !== uploadResult.url) {
    try {
      await apiFetch('/delete-cloud-asset', {
        method: 'POST',
        body: JSON.stringify({ imageUrl: oldImageUrl })
      }).catch(err => console.warn('Old asset retirement notice failed:', err));
    } catch {
      // Non-blocking
    }
  }

  onProgress?.(100);
  return uploadResult;
}
