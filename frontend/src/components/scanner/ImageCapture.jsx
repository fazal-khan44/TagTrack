import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, RotateCcw, Upload } from 'lucide-react';
import { Button } from '../ui/Button.jsx';

/**
 * Supports:
 * - Phone rear camera / webcam live snapshot
 * - Image file upload (JPEG / PNG / WebP, max 5MB)
 */
export function ImageCapture({ onCapture, loading = false, actionLabel = 'Identify with AI' }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [capturedFile, setCapturedFile] = useState(null);
  const [error, setError] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera unavailable here. Please upload an image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
    } catch {
      setError('Camera permission denied or unavailable. Use image upload below.');
    }
  };

  const takeSnapshot = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `scan-${Date.now()}.jpg`, { type: 'image/jpeg' });
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(file));
        setCapturedFile(file);
        stopCamera();
      },
      'image/jpeg',
      0.88
    );
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setCapturedFile(file);
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    setCapturedFile(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-black/85 aspect-[4/3] max-h-[320px] w-full flex items-center justify-center">
        {previewUrl ? (
          <img src={previewUrl} alt="Captured product" className="w-full h-full object-contain bg-black" />
        ) : (
          <video
            ref={videoRef}
            className={cameraActive ? 'w-full h-full object-cover' : 'hidden'}
            muted
            playsInline
          />
        )}

        {!previewUrl && !cameraActive && (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-white/85">
            <Camera className="w-8 h-8 opacity-80" />
            <p className="text-xs max-w-xs">
              Snap a clear photo of the product or upload an image from your device.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="accent" size="sm" onClick={startCamera}>
                <Camera className="w-4 h-4" />
                Open Camera
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="text-white border-white/30 bg-white/10"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" />
                Upload Photo
              </Button>
            </div>
          </div>
        )}

        {cameraActive && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2 px-3">
            <Button variant="accent" size="sm" onClick={takeSnapshot}>
              <Camera className="w-4 h-4" />
              Capture Photo
            </Button>
            <Button variant="danger" size="sm" onClick={stopCamera}>
              <CameraOff className="w-4 h-4" />
              Cancel
            </Button>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {error && (
        <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs">
          {error}
        </div>
      )}

      {capturedFile && (
        <div className="flex flex-col sm:flex-row gap-2">
          <Button
            className="flex-1"
            size="lg"
            loading={loading}
            onClick={() => onCapture?.(capturedFile)}
          >
            {actionLabel}
          </Button>
          <Button variant="secondary" size="lg" onClick={handleReset} disabled={loading}>
            <RotateCcw className="w-4 h-4" />
            Retake
          </Button>
        </div>
      )}
    </div>
  );
}
