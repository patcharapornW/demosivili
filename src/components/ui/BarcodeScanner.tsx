import React, { useEffect, useRef, useState, useCallback } from 'react';

interface BarcodeScannerProps {
  onDetected: (code: string) => void;
  onClose: () => void;
}

/**
 * BarcodeScanner — uses native BarcodeDetector API + camera.
 * Falls back to manual input if camera or API is unavailable.
 */
export const BarcodeScanner: React.FC<BarcodeScannerProps> = ({ onDetected, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animRef = useRef<number>(0);
  const [manualCode, setManualCode] = useState('');
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraSupported, setCameraSupported] = useState(true);

  const stopCamera = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    setScanning(false);
  }, []);

  const startCamera = useCallback(async () => {
    setError('');

    // Check if BarcodeDetector is available
    if (!('BarcodeDetector' in window)) {
      setCameraSupported(false);
      setError('เบราว์เซอร์ไม่รองรับการสแกน Barcode ผ่านกล้อง กรุณากรอกรหัสด้านล่าง');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setScanning(true);

        const detector = new (window as any).BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e', 'qr_code'],
        });

        const detect = async () => {
          if (!videoRef.current || !streamRef.current) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes.length > 0) {
              const code = barcodes[0].rawValue;
              stopCamera();
              onDetected(code);
              return;
            }
          } catch { /* detection frame error, continue */ }
          animRef.current = requestAnimationFrame(detect);
        };
        detect();
      }
    } catch (err: any) {
      setCameraSupported(false);
      if (err.name === 'NotAllowedError') {
        setError('ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตการใช้งานกล้องแล้วลองใหม่');
      } else {
        setError('ไม่สามารถเปิดกล้องได้ กรุณากรอกรหัส Barcode ด้านล่าง');
      }
    }
  }, [onDetected, stopCamera]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (code) {
      stopCamera();
      onDetected(code);
    }
  };

  return (
    <div className="barcode-scanner-overlay" onClick={onClose}>
      <div className="barcode-scanner-modal" onClick={e => e.stopPropagation()}>
        <div className="barcode-scanner-header">
          <h3>🔍 สแกน Barcode</h3>
          <button className="btn btn--ghost btn--icon-only" onClick={() => { stopCamera(); onClose(); }}>
            ✕
          </button>
        </div>

        {/* Camera View */}
        {cameraSupported && (
          <div className="barcode-scanner-camera">
            <video ref={videoRef} playsInline muted className="barcode-scanner-video" />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            {scanning && (
              <div className="barcode-scanner-guide">
                <div className="barcode-scanner-line" />
              </div>
            )}
          </div>
        )}

        {error && <div className="barcode-scanner-error">{error}</div>}

        {/* Manual Input */}
        <form onSubmit={handleManualSubmit} className="barcode-scanner-manual">
          <label className="barcode-scanner-manual-label">หรือกรอกรหัส Barcode / SKU</label>
          <div className="barcode-scanner-manual-row">
            <input
              type="text"
              className="form-control"
              placeholder="พิมพ์รหัส Barcode หรือ SKU..."
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              autoFocus={!cameraSupported}
            />
            <button type="submit" className="btn btn--primary" disabled={!manualCode.trim()}>
              ค้นหา
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
