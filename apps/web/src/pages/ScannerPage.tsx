import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, CheckCircle2, XCircle, Search, History } from 'lucide-react';
import type { BookingDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';

interface ScanResult {
  success: boolean;
  message: string;
  booking?: BookingDTO;
}

export function ScannerPage() {
  const { t, locale } = useApp();
  const qc = useQueryClient();

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const { data: recentData } = useQuery({
    queryKey: ['recent-scans'],
    queryFn: () => apiFetch<{ scans: BookingDTO[] }>('/api/v1/bookings/recent-scans'),
  });

  const scanMutation = useMutation({
    mutationFn: async (qrToken: string): Promise<ScanResult> => {
      try {
        return await apiFetch<ScanResult>('/api/v1/bookings/scan', {
          method: 'POST',
          body: JSON.stringify({ qrToken }),
        });
      } catch (err: any) {
        return {
          success: false,
          message: err.message || 'Ungültiger QR-Code',
          booking: err.data?.booking,
        };
      }
    },
    onSuccess: (res) => {
      setLastResult(res);
      hapticNotification(res.success ? 'success' : 'error');
      qc.invalidateQueries({ queryKey: ['recent-scans'] });
      setTimeout(() => {
        setLastResult((cur) => (cur === res ? null : cur));
      }, 4500);
    },
  });

  async function startCamera() {
    setCameraError(null);
    hapticTap('medium');
    try {
      const qr = new Html5Qrcode('clubify-qr-reader');
      scannerRef.current = qr;
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          const now = Date.now();
          if (
            lastScannedRef.current.code === decodedText &&
            now - lastScannedRef.current.at < 3500
          ) {
            return;
          }
          lastScannedRef.current = { code: decodedText, at: now };
          scanMutation.mutate(decodedText.trim());
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setCameraError(err?.message || 'Kamera konnte nicht gestartet werden (Berechtigung oder HTTPS erforderlich).');
      setCameraActive(false);
    }
  }

  async function stopCamera() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">{t.scanner.title}</h1>
        <p className="text-sm text-zinc-500 mt-1">{t.scanner.subtitle}</p>
      </div>

      {/* Live Camera Viewport */}
      <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-5 relative overflow-hidden">
        <div className="relative rounded-2xl overflow-hidden bg-black min-h-[290px] flex items-center justify-center border border-white/10">
          <div id="clubify-qr-reader" className="w-full" />

          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-zinc-400">
              <Camera className="w-12 h-12 text-violet-400 opacity-80" />
              <p className="text-sm max-w-xs">
                {cameraError || 'Starte die Kamera für automatische QR-Erkennung oder gib den Ticket-Code unten ein.'}
              </p>
            </div>
          )}

          {/* Full Overlay Result Feedback */}
          {lastResult && (
            <div
              className={`absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center text-white backdrop-blur-md transition-all ${
                lastResult.success ? 'bg-emerald-600/95' : 'bg-rose-600/95'
              }`}
            >
              {lastResult.success ? (
                <CheckCircle2 className="w-16 h-16 mb-3" />
              ) : (
                <XCircle className="w-16 h-16 mb-3" />
              )}
              <div className="text-2xl font-black tracking-wide">
                {lastResult.success ? t.scanner.validAccess : t.scanner.deniedAccess}
              </div>
              <p className="text-sm mt-1.5 opacity-95 max-w-xs">{lastResult.message}</p>
              {lastResult.booking && (
                <div className="mt-4 px-4 py-2.5 rounded-2xl bg-black/25 text-xs space-y-0.5">
                  <div className="font-bold text-sm">
                    {lastResult.booking.userName} · {lastResult.booking.quantity}×{' '}
                    {lastResult.booking.ticketCategoryName || lastResult.booking.bottlePackageName || lastResult.booking.type}
                  </div>
                  <div className="opacity-85">
                    {lastResult.booking.eventTitle || lastResult.booking.venueName}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="flex-1 py-3.5 rounded-2xl club-gradient text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25"
            >
              <Camera className="w-5 h-5" />
              {t.scanner.startCamera}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="flex-1 py-3.5 rounded-2xl bg-rose-600 text-white font-bold flex items-center justify-center gap-2"
            >
              <CameraOff className="w-5 h-5" />
              {t.scanner.stopCamera}
            </button>
          )}
        </div>

        {/* Manual Code Input Fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!manualCode.trim()) return;
            scanMutation.mutate(manualCode.trim());
            setManualCode('');
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={t.scanner.manualEntry}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-white/10 border border-black/10 dark:border-white/15 text-sm font-mono text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <button
            type="submit"
            disabled={scanMutation.isPending}
            className="px-5 py-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-black font-bold text-sm"
          >
            {t.scanner.validateCode}
          </button>
        </form>
      </div>

      {/* Live Recent Scans */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <History className="w-5 h-5 text-violet-500" />
          {t.scanner.recentScans} ({recentData?.scans?.length || 0})
        </h2>
        <div className="space-y-2.5">
          {(recentData?.scans || []).map((scan) => (
            <div
              key={scan.id}
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/8 dark:border-white/8 text-sm"
            >
              <div className="min-w-0">
                <div className="font-bold truncate">
                  {scan.userName || 'Gast'} · {scan.eventTitle || scan.bottlePackageName || scan.type}
                </div>
                <div className="text-xs text-zinc-500">
                  {scan.venueName} · {scan.quantity}× {scan.ticketCategoryName || scan.type}
                </div>
              </div>
              <div className="text-right shrink-0 text-xs font-semibold text-emerald-500">
                {scan.scannedAt
                  ? new Date(scan.scannedAt).toLocaleTimeString(locale, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'OK'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
