import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { Camera, CameraOff, Keyboard } from 'lucide-react';
import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';

const SUPPORTED_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_93,
  BarcodeFormat.ITF,
  BarcodeFormat.CODABAR,
  BarcodeFormat.QR_CODE,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.AZTEC,
  BarcodeFormat.PDF_417,
];

/**
 * Dual-mode scanner (EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, QR, Data Matrix, etc.):
 * - Phone / webcam live scanning via ZXing
 * - USB / Bluetooth HID barcode scanner (keyboard wedge) + manual code entry
 */
export function CameraScanner({
  onDetected,
  label = 'Scan EAN-13, EAN-8, UPC-A/E, Code 128/39, or QR Code',
  placeholder = 'Scan with USB scanner or type code...',
}) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const [manualCode, setManualCode] = useState('');

  const stopCamera = () => {
    try {
      controlsRef.current?.stop();
    } catch {
      // ignore cleanup error
    }
    controlsRef.current = null;
    setActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  // Global USB/Bluetooth HID keyboard-wedge barcode listener (captures rapid scans even if input isn't focused)
  useEffect(() => {
    let buffer = '';
    let lastKeyTime = 0;

    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const now = Date.now();
      if (now - lastKeyTime > 120) buffer = '';
      lastKeyTime = now;

      if (e.key === 'Enter' && buffer.length >= 4) {
        e.preventDefault();
        const scanned = buffer.trim();
        buffer = '';
        onDetectedRef.current?.(scanned);
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const startCamera = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera API unavailable on this device/origin. Use HTTPS or manual/USB input below.');
      return;
    }

    try {
      setActive(true);
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);
      hints.set(DecodeHintType.TRY_HARDER, true);

      const reader = new BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 120,
      });

      controlsRef.current = await reader.decodeFromConstraints(
        {
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        videoRef.current,
        (result, err) => {
          if (result) {
            const text = result.getText();
            stopCamera();
            onDetectedRef.current?.(text);
          } else if (err && err.name && err.name !== 'NotFoundException') {
            // ignore routine frame-not-found errors
          }
        }
      );
    } catch (e) {
      stopCamera();
      setError(e?.message || 'Could not access camera. Check permissions and try again.');
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    setManualCode('');
    onDetected?.(cleaned);
  };

  return (
    <div className="space-y-4">
      {/* Camera Viewport */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-black/90 aspect-[4/3] max-h-[300px] w-full flex items-center justify-center">
        <video
          ref={videoRef}
          className={active ? 'w-full h-full object-cover' : 'hidden'}
          muted
          playsInline
        />
        {active ? (
          <div className="pointer-events-none absolute inset-6 border-2 border-[var(--accent)] rounded-xl opacity-80" />
        ) : (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-white/80">
            <Camera className="w-8 h-8 opacity-75" />
            <p className="text-xs max-w-xs">{label}</p>
            <Button variant="accent" size="sm" onClick={startCamera}>
              <Camera className="w-4 h-4" />
              Start Camera
            </Button>
          </div>
        )}
        {active && (
          <div className="absolute bottom-3 right-3">
            <Button variant="danger" size="sm" onClick={stopCamera}>
              <CameraOff className="w-4 h-4" />
              Stop
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-[var(--radius-input)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs">
          {error}
        </div>
      )}

      {/* USB Scanner / Manual Fallback */}
      <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2">
        <div className="flex-1">
          <Input
            placeholder={placeholder}
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            aria-label="Barcode or QR code"
          />
        </div>
        <Button type="submit" variant="secondary" className="shrink-0">
          <Keyboard className="w-4 h-4" />
          Lookup
        </Button>
      </form>
      <p className="text-[11px] text-[var(--text-muted)]">
        Supports EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, ITF, QR Code &amp; USB/Bluetooth barcode scanners.
      </p>
    </div>
  );
}
