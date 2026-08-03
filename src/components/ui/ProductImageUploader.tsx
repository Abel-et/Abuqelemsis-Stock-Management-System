import React, { useState, useRef, useEffect } from 'react';
import { Camera, Image as ImageIcon, Upload, X, Check, RefreshCw, AlertCircle, Link as LinkIcon } from 'lucide-react';
import { uploadImageToCloud } from '../../lib/cloudStorage';
import { validateImageFile, getResponsiveImageUrl } from '../../lib/imageUtils';

interface ProductImageUploaderProps {
  value: string;
  onChange: (imageUrl: string) => void;
  label?: string;
  className?: string;
}

export const ProductImageUploader: React.FC<ProductImageUploaderProps> = ({
  value,
  onChange,
  label = 'Product Photo (የዕቃው ፎቶ)',
  className = ''
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(value);
  const [showCameraStream, setShowCameraStream] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setPreviewUrl(value);
  }, [value]);

  // Clean up media stream on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const stopCameraStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    setShowCameraStream(false);
  };

  const startCameraStream = async () => {
    setError(null);
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        // Fallback to native camera input file element
        cameraInputRef.current?.click();
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });

      mediaStreamRef.current = stream;
      setShowCameraStream(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.warn('Video play error:', e));
        }
      }, 100);
    } catch (err: any) {
      console.warn('Live camera stream error, opening native camera input:', err);
      setCameraError('Camera stream unavailable. Switching to device camera app...');
      cameraInputRef.current?.click();
    }
  };

  const capturePhotoFromStream = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 800;
    canvas.height = video.videoHeight || 600;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(blob => {
      stopCameraStream();
      if (!blob) return;

      const file = new File([blob], `camera_${Date.now()}.jpg`, { type: 'image/jpeg' });
      processAndUploadFile(file);
    }, 'image/jpeg', 0.90);
  };

  const processAndUploadFile = async (file: File) => {
    setError(null);

    // Immediate local preview before saving
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file.');
      return;
    }

    const localObjUrl = URL.createObjectURL(file);
    setPreviewUrl(localObjUrl);
    setUploading(true);
    setUploadProgress(10);
    setStatusMessage('Compressing and optimizing photo...');

    try {
      const result = await uploadImageToCloud(file, {
        oldImageUrl: value, // Notify system to safely retire old cloud asset if replaced
        onProgress: (pct) => {
          setUploadProgress(pct);
          if (pct < 40) setStatusMessage('Downscaling camera resolution...');
          else if (pct < 85) setStatusMessage('Uploading to cloud image storage...');
          else setStatusMessage('Finalizing cloud URL...');
        }
      });

      URL.revokeObjectURL(localObjUrl);
      setPreviewUrl(result.url);
      onChange(result.url);
      setStatusMessage('Uploaded ✓');
    } catch (err: any) {
      console.error('Photo processing failed:', err);
      setError(err.message || 'Failed to upload image. Please try again.');
      setPreviewUrl(value); // Revert on failure
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processAndUploadFile(file);
    }
    // Reset input so re-selecting same file triggers change
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processAndUploadFile(file);
    }
  };

  const handleRemoveImage = () => {
    if (previewUrl && previewUrl !== value) {
      try {
        URL.revokeObjectURL(previewUrl);
      } catch {
        // Safe
      }
    }
    setPreviewUrl('');
    onChange('');
    setError(null);
  };

  const handleTestCloudConnection = async () => {
    setError(null);
    setUploading(true);
    setUploadProgress(20);
    setStatusMessage('Checking Cloudinary / Cloud Storage API status...');

    try {
      // 1. Fetch server endpoint status
      const statusRes = await fetch('/api/upload-status', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('abu_auth_token')}`
        }
      });
      const statusData = await statusRes.json();

      setUploadProgress(60);
      setStatusMessage('Simulating client image compression & cloud upload...');

      // 2. Generate a 200x200 canvas test image
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 200;
      testCanvas.height = 200;
      const ctx = testCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#8c7853';
        ctx.fillRect(0, 0, 200, 200);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('TEST IMAGE', 100, 105);
      }

      const blob = await new Promise<Blob | null>(resolve => testCanvas.toBlob(resolve, 'image/jpeg', 0.8));
      if (blob) {
        const testFile = new File([blob], 'cloudinary_test.jpg', { type: 'image/jpeg' });
        const result = await uploadImageToCloud(testFile, {
          onProgress: (p) => setUploadProgress(60 + Math.round(p * 0.35))
        });

        setPreviewUrl(result.url);
        onChange(result.url);
        setStatusMessage(`API Test Passed ✓ Mode: ${statusData.status} | URL generated successfully`);
      } else {
        setStatusMessage(`API Check Passed ✓ Mode: ${statusData.status}`);
      }
    } catch (err: any) {
      console.error('Cloud API Test error:', err);
      setError(`Cloud Storage API test notice: ${err.message || 'Error running test'}`);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    setPreviewUrl(customUrl.trim());
    onChange(customUrl.trim());
    setShowUrlInput(false);
    setCustomUrl('');
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-[#5a5a40] uppercase tracking-wide">
          {label}
        </label>
        {previewUrl && !uploading && (
          <button
            type="button"
            onClick={handleRemoveImage}
            className="text-[11px] font-medium text-rose-600 hover:text-rose-800 flex items-center gap-1 transition-colors"
          >
            <X className="w-3 h-3" /> Remove / Replace
          </button>
        )}
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Camera Live Stream Drawer/Modal */}
      {showCameraStream && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-between p-4 backdrop-blur-md">
          <div className="w-full max-w-md flex justify-between items-center text-white pt-2">
            <span className="font-serif font-bold text-sm tracking-wide">Take Product Photo</span>
            <button
              type="button"
              onClick={stopCameraStream}
              className="p-2 text-stone-400 hover:text-white rounded-full bg-stone-800/80"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative w-full max-w-md aspect-3/4 bg-stone-900 rounded-2xl overflow-hidden shadow-2xl border border-stone-800 my-auto flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="w-full h-full object-cover"
            />
            {/* Viewfinder crosshairs */}
            <div className="absolute inset-8 border border-white/30 rounded-xl pointer-events-none flex flex-col justify-between p-2">
              <div className="flex justify-between">
                <div className="w-4 h-4 border-t-2 border-l-2 border-amber-400"></div>
                <div className="w-4 h-4 border-t-2 border-r-2 border-amber-400"></div>
              </div>
              <div className="flex justify-between">
                <div className="w-4 h-4 border-b-2 border-l-2 border-amber-400"></div>
                <div className="w-4 h-4 border-b-2 border-r-2 border-amber-400"></div>
              </div>
            </div>
          </div>

          <div className="w-full max-w-md flex items-center justify-center pb-6 gap-4">
            <button
              type="button"
              onClick={stopCameraStream}
              className="px-4 py-2.5 rounded-xl bg-stone-800 text-stone-200 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={capturePhotoFromStream}
              className="w-16 h-16 rounded-full bg-amber-500 hover:bg-amber-400 border-4 border-white shadow-xl flex items-center justify-center active:scale-95 transition-all"
            >
              <Camera className="w-7 h-7 text-stone-900" />
            </button>
          </div>
        </div>
      )}

      {/* Main Image Box & Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-4 transition-all duration-200 ${
          isDragOver
            ? 'border-amber-600 bg-amber-50/70 shadow-md scale-[1.01]'
            : 'border-[#d5ccb9] bg-[#fbf9f4] hover:bg-[#f8f5ed]'
        }`}
      >
        {previewUrl ? (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            {/* Image Preview Thumbnail */}
            <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-stone-200 border border-[#d5ccb9] shrink-0 shadow-xs group">
              <img
                src={getResponsiveImageUrl(previewUrl, 'card', 'Product')}
                alt="Product Preview"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform group-hover:scale-105"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getResponsiveImageUrl(null, 'card', 'Product');
                }}
              />

              {uploading && (
                <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-2xs flex flex-col items-center justify-center p-2 text-center">
                  <RefreshCw className="w-5 h-5 text-amber-400 animate-spin mb-1" />
                  <span className="text-[10px] font-bold text-white tracking-wide">
                    {uploadProgress}%
                  </span>
                </div>
              )}
            </div>

            {/* Info & Quick Actions */}
            <div className="flex-1 space-y-2 text-center sm:text-left w-full">
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-1.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <Check className="w-3 h-3" /> Local Preview Ready
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-200 text-stone-700">
                    Cloud Storage
                  </span>
                </div>
                <p className="text-xs text-[#7a7a6a] mt-1 line-clamp-1 break-all font-mono">
                  {previewUrl.startsWith('data:') ? 'Compressed client image blob' : previewUrl}
                </p>
              </div>

              {/* Upload Progress Bar */}
              {uploading && (
                <div className="space-y-1">
                  <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-600 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-amber-800 animate-pulse">
                    {statusMessage}
                  </p>
                </div>
              )}

              {/* Action Buttons to re-take/change */}
              {!uploading && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={startCameraStream}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#d5ccb9] text-[11px] font-bold text-[#2d2d2d] hover:bg-stone-50 flex items-center gap-1 shadow-2xs"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-700" />
                    Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#d5ccb9] text-[11px] font-bold text-[#2d2d2d] hover:bg-stone-50 flex items-center gap-1 shadow-2xs"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-stone-700" />
                    Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlInput(!showUrlInput)}
                    className="px-2 py-1.5 rounded-lg bg-white border border-[#d5ccb9] text-[11px] font-medium text-[#5a5a40] hover:bg-stone-50 flex items-center gap-1"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    URL
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Empty Dropzone State */
          <div className="text-center py-4 px-2 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100/80 text-amber-800 flex items-center justify-center mx-auto shadow-2xs">
              <Upload className="w-6 h-6" />
            </div>

            <div>
              <p className="text-xs font-bold text-[#2d2d2d]">
                Take or Upload Product Photo
              </p>
              <p className="text-[11px] text-[#7a7a6a] mt-0.5">
                Camera snapshot, device gallery, or drag & drop desktop photo
              </p>
            </div>

            {/* Action Buttons Grid */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={startCameraStream}
                className="px-3.5 py-2 rounded-xl bg-[#8c7853] text-white text-xs font-bold hover:bg-[#786644] transition-colors flex items-center gap-1.5 shadow-xs active:scale-95"
              >
                <Camera className="w-4 h-4" />
                Take Photo
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#d5ccb9] text-[#2d2d2d] text-xs font-bold hover:bg-stone-50 transition-colors flex items-center gap-1.5 shadow-xs active:scale-95"
              >
                <ImageIcon className="w-4 h-4 text-stone-600" />
                Select Gallery
              </button>

              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="px-3 py-2 rounded-xl bg-stone-100 text-stone-700 text-xs font-semibold hover:bg-stone-200 transition-colors flex items-center gap-1"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                Paste Link
              </button>

              <button
                type="button"
                onClick={handleTestCloudConnection}
                className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors flex items-center gap-1"
                title="Run diagnostic test of Cloud Storage & Image Pipeline"
              >
                <RefreshCw className="w-3.5 h-3.5 text-amber-700" />
                Test Cloud API
              </button>
            </div>
          </div>
        )}

        {/* Custom URL Input Accordion */}
        {showUrlInput && (
          <form onSubmit={handleApplyCustomUrl} className="mt-3 pt-3 border-t border-[#e2dacb] flex gap-2">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-[#d5ccb9] bg-white text-[#2d2d2d] focus:outline-hidden focus:ring-2 focus:ring-amber-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-stone-800 text-white text-xs font-bold hover:bg-stone-900"
            >
              Set
            </button>
          </form>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
