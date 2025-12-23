import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScanBarcode, Camera, X, Keyboard } from 'lucide-react';
import { toast } from 'sonner';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
}

export function BarcodeScanner({ onScan }: BarcodeScannerProps) {
  const [open, setOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [mode, setMode] = useState<'camera' | 'manual'>('manual');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (e) {
        // Scanner already stopped
      }
    }
    setScanning(false);
  }, []);

  const startScanner = useCallback(async () => {
    try {
      const scanner = new Html5Qrcode('barcode-reader');
      scannerRef.current = scanner;
      setScanning(true);

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 100 },
        },
        (decodedText) => {
          onScan(decodedText);
          stopScanner();
          setOpen(false);
          toast.success(`Scanned: ${decodedText}`);
        },
        () => {} // Ignore errors during scanning
      );
    } catch (error) {
      console.error('Scanner error:', error);
      toast.error('Could not access camera. Please check permissions.');
      setScanning(false);
    }
  }, [onScan, stopScanner]);

  useEffect(() => {
    if (open && mode === 'camera') {
      // Small delay to ensure DOM element exists
      setTimeout(startScanner, 100);
    } else {
      stopScanner();
    }
    
    return () => {
      stopScanner();
    };
  }, [open, mode, startScanner, stopScanner]);

  useEffect(() => {
    if (open && mode === 'manual' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open, mode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      onScan(manualCode.trim());
      setManualCode('');
      setOpen(false);
    }
  };

  const handleClose = () => {
    stopScanner();
    setOpen(false);
    setManualCode('');
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      else setOpen(true);
    }}>
      <DialogTrigger asChild>
        <Button variant="default" className='h-9 w-9 ml-2' title="Scan Barcode">
          <ScanBarcode className="w-2 h-2" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5" />
            Barcode Scanner
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mb-4">
          <Button
            variant={mode === 'manual' ? 'default' : 'outline'}
            size="sm"
            className="flex-1"
            onClick={() => setMode('manual')}
          >
            <Keyboard className="w-4 h-4 mr-2" />
            Manual / USB
          </Button>
          <Button
            variant={mode === 'camera' ? 'default' : 'outline'}
            size="sm"
            className="flex-1"
            onClick={() => setMode('camera')}
          >
            <Camera className="w-4 h-4 mr-2" />
            Camera
          </Button>
        </div>

        {mode === 'manual' ? (
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <Input
                ref={inputRef}
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Enter or scan barcode/SKU..."
                className="text-lg font-mono"
                autoFocus
              />
              <p className="text-xs text-muted-foreground mt-2">
                Type the SKU or use a USB barcode scanner
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={!manualCode.trim()}>
              Add Product
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <div 
              id="barcode-reader" 
              className="w-full h-64 bg-secondary rounded-lg overflow-hidden"
            />
            {scanning ? (
              <div className="text-center">
                <p className="text-sm text-muted-foreground animate-pulse">
                  Position barcode in the frame...
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                  onClick={stopScanner}
                >
                  <X className="w-4 h-4 mr-2" />
                  Stop Scanning
                </Button>
              </div>
            ) : (
              <Button onClick={startScanner} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Start Camera
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}