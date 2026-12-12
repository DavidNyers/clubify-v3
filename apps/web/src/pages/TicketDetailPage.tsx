import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ArrowLeft, Sun, CheckCircle2, Copy, WifiOff, Download, Smartphone } from 'lucide-react';
import { formatEur, type BookingDTO } from '@clubify/shared';
import { apiFetch, loadOfflineTickets } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { WalletPassModal } from '../components/WalletPassModal';

export function TicketDetailPage({ isSuccessBanner = false }: { isSuccessBanner?: boolean }) {
  const { id } = useParams();
  const { user, t, locale, toast } = useApp();
  const [brightMode, setBrightMode] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);

  const cached = loadOfflineTickets().find((x) => String(x.id) === String(id));

  const { data, isLoading } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => apiFetch<{ booking: BookingDTO }>(`/api/v1/bookings/${id}`),
    enabled: Boolean(id),
    retry: 1,
  });

  const booking = data?.booking || cached;

  async function handleDownloadPdf() {
    if (!booking) return;
    setDownloadingPdf(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([420, 600]);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      // Dark header band
      page.drawRectangle({ x: 0, y: 470, width: 420, height: 130, color: rgb(0.05, 0.04, 0.12) });
      page.drawText('CLUBIFY DIGITAL PASS', { x: 28, y: 562, size: 11, font: fontBold, color: rgb(0.66, 0.55, 0.98) });
      const title = (booking.eventTitle || booking.bottlePackageName || booking.venueName).slice(0, 38);
      page.drawText(title, { x: 28, y: 528, size: 20, font: fontBold, color: rgb(1, 1, 1) });
      page.drawText(`${booking.venueName} · ${booking.venueCity}`, { x: 28, y: 500, size: 11, font: fontReg, color: rgb(0.8, 0.8, 0.85) });

      // Status pill
      page.drawText(`STATUS: ${booking.status.toUpperCase()}`, { x: 28, y: 432, size: 11, font: fontBold, color: rgb(0.06, 0.72, 0.5) });
      page.drawText(`PASS ID: #${booking.id}`, { x: 280, y: 432, size: 11, font: fontBold, color: rgb(0.35, 0.35, 0.45) });

      // Render QR SVG into PNG data URL via Canvas so PDF contains real scannable QR
      const svgEl = document.getElementById('clubify-ticket-qr-svg');
      if (svgEl) {
        const xml = new XMLSerializer().serializeToString(svgEl);
        const img = new Image();
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('QR render failed'));
          img.src = url;
        });
        const canvas = document.createElement('canvas');
        canvas.width = 440;
        canvas.height = 440;
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 440, 440);
        ctx.drawImage(img, 20, 20, 400, 400);
        URL.revokeObjectURL(url);
        const pngBytes = await fetch(canvas.toDataURL('image/png')).then((r) => r.arrayBuffer());
        const pngImage = await pdfDoc.embedPng(pngBytes);
        page.drawImage(pngImage, { x: 110, y: 205, width: 200, height: 200 });
      }

      page.drawText(`QR TOKEN: ${booking.qrCodeToken}`, { x: 28, y: 175, size: 9, font: fontReg, color: rgb(0.35, 0.35, 0.45) });
      page.drawText(`ADRESSE: ${booking.venueAddress}, ${booking.venueCity}`, { x: 28, y: 140, size: 10, font: fontReg, color: rgb(0.15, 0.15, 0.2) });
      const dateStr = booking.eventStartTime || booking.bookingDate;
      page.drawText(`DATUM: ${dateStr ? new Date(dateStr).toLocaleString(locale) : '-'}`, { x: 28, y: 118, size: 10, font: fontReg, color: rgb(0.15, 0.15, 0.2) });
      page.drawText(
        `UMFANG: ${booking.guestCount ? `${booking.guestCount} Gaeste (VIP)` : `${booking.quantity}x ${booking.ticketCategoryName || 'Ticket'}`}`,
        { x: 28, y: 96, size: 10, font: fontBold, color: rgb(0.15, 0.15, 0.2) }
      );
      page.drawText(
        `BETRAG: ${booking.totalAmountCents === 0 ? 'Kostenlos' : formatEur(booking.totalAmountCents, locale)}`,
        { x: 28, y: 74, size: 10, font: fontBold, color: rgb(0.49, 0.23, 0.93) }
      );
      page.drawText('Bitte am Einlass vorzeigen · Powered by Clubify', { x: 28, y: 32, size: 9, font: fontReg, color: rgb(0.5, 0.5, 0.55) });

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `clubify-ticket-${booking.id}.pdf`;
      link.click();
      URL.revokeObjectURL(link.href);
      hapticNotification('success');
      toast('PDF-Ticket heruntergeladen!', 'success');
    } catch (err: any) {
      toast(err.message || 'PDF-Export fehlgeschlagen.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (isLoading && !booking) {
    return <div className="max-w-md mx-auto h-[520px] rounded-3xl glass-card animate-pulse" />;
  }

  if (!booking) {
    return (
      <div className="max-w-md mx-auto glass-card rounded-3xl p-8 text-center">
        <p className="text-zinc-500">Ticket nicht gefunden.</p>
        <Link to="/tickets" className="inline-block mt-4 text-violet-500 font-bold">
          ← {t.tickets.title}
        </Link>
      </div>
    );
  }

  const dateStr = booking.eventStartTime || booking.bookingDate;

  return (
    <div
      className={`max-w-md mx-auto space-y-5 transition-colors ${
        brightMode ? 'fixed inset-0 z-50 max-w-none bg-white text-black p-6 overflow-y-auto flex flex-col justify-center' : ''
      }`}
    >
      <div className="max-w-md mx-auto w-full space-y-5">
        <div className="flex items-center justify-between gap-2">
          {!brightMode ? (
            <Link
              to="/tickets"
              className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-violet-500"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.tickets.title}
            </Link>
          ) : (
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">CLUBIFY DOOR PASS</span>
          )}
          <div className="flex items-center gap-2">
            {!brightMode && (
              <>
                <button
                  type="button"
                  onClick={() => setWalletOpen(true)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border border-black/15 dark:border-white/15 bg-black/5 dark:bg-white/10 hover:bg-violet-500/20 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Wallet
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingPdf ? '...' : 'PDF'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                setBrightMode((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                brightMode
                  ? 'bg-black text-white border-black'
                  : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/5'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              {t.tickets.brightMode}
            </button>
          </div>
        </div>

        {isSuccessBanner && !brightMode && (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 shrink-0" />
            <div>
              <div className="font-bold">{t.tickets.bookingConfirmed}</div>
              <div className="text-xs opacity-90">{t.tickets.offlineReady}</div>
            </div>
          </div>
        )}

        {/* Digital Ticket Stub */}
        <div
          className={`rounded-3xl overflow-hidden shadow-2xl border ${
            brightMode
              ? 'bg-white text-black border-zinc-200'
              : 'bg-white dark:bg-[#10101A] border-black/10 dark:border-white/10'
          }`}
        >
          <div className="relative h-40 bg-zinc-900">
            {booking.eventCoverImageUrl ? (
              <img
                src={booking.eventCoverImageUrl}
                alt={booking.eventTitle || booking.venueName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full club-gradient opacity-60" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider">
                  {booking.type}
                </span>
                {booking.ticketCategoryName && (
                  <span className="px-2 py-0.5 rounded-md club-gradient text-[10px] font-bold uppercase tracking-wider">
                    {booking.ticketCategoryName}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold leading-tight">
                {booking.eventTitle || booking.bottlePackageName || booking.venueName}
              </h1>
            </div>
          </div>

          <div className="p-6 text-center border-b border-dashed border-zinc-300 dark:border-white/15 space-y-4">
            <div className="flex items-center justify-center gap-2">
              <span
                className={`px-3.5 py-1 rounded-full text-xs font-black tracking-widest uppercase inline-flex items-center gap-1.5 ${
                  booking.status === 'paid'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : booking.status === 'scanned'
                      ? 'bg-zinc-500/20 text-zinc-500'
                      : 'bg-amber-500/15 text-amber-500'
                }`}
              >
                {booking.status === 'paid' && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
                {booking.status === 'paid'
                  ? t.tickets.valid
                  : booking.status === 'scanned'
                    ? t.tickets.scanned
                    : booking.status}
              </span>
            </div>

            <div className="inline-block p-4 bg-white rounded-3xl shadow-inner border border-zinc-200">
              <QRCodeSVG id="clubify-ticket-qr-svg" value={booking.qrCodeToken} size={220} level="M" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-zinc-500">{t.tickets.showAtDoor}</p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(booking.qrCodeToken);
                  hapticTap('light');
                  toast('QR-Token kopiert!', 'success');
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono text-zinc-400 hover:text-violet-500 cursor-pointer"
              >
                <span>{booking.qrCodeToken}</span>
                <Copy className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-[11px] font-bold uppercase text-zinc-500">Location</div>
              <div className="font-bold">{booking.venueName}</div>
              <div className="text-xs text-zinc-500">
                {booking.venueAddress}, {booking.venueCity}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase text-zinc-500">Datum &amp; Zeit</div>
              <div className="font-bold">
                {dateStr
                  ? new Date(dateStr).toLocaleString(locale, {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '-'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase text-zinc-500">Umfang</div>
              <div className="font-bold">
                {booking.guestCount ? `${booking.guestCount} Gäste (VIP)` : `${booking.quantity}× Ticket`}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase text-zinc-500">{t.events.total}</div>
              <div className="font-bold">
                {booking.totalAmountCents === 0 ? t.common.free : formatEur(booking.totalAmountCents, locale)}
              </div>
            </div>
            {booking.notes && (
              <div className="col-span-2 pt-2 border-t border-black/8 dark:border-white/8 text-xs text-zinc-500">
                Notiz: {booking.notes}
              </div>
            )}
            {booking.scannedAt && (
              <div className="col-span-2 pt-2 border-t border-black/8 dark:border-white/8 text-xs font-semibold text-emerald-500">
                {t.tickets.scannedAt}: {new Date(booking.scannedAt).toLocaleString(locale)}
              </div>
            )}
          </div>
        </div>

        {!brightMode && (
          <p className="text-center text-xs text-zinc-500 flex items-center justify-center gap-1.5">
            <WifiOff className="w-3.5 h-3.5" />
            {t.tickets.offlineReady}
          </p>
        )}
      </div>

      <WalletPassModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        kind="ticket"
        title={booking.eventTitle || booking.bottlePackageName || booking.venueName}
        subtitle={`${booking.venueName} · ${booking.venueCity}`}
        holderName={user?.name || 'Clubify Gast'}
        qrValue={booking.qrCodeToken}
        dateLabel={dateStr ? new Date(dateStr).toLocaleDateString(locale) : undefined}
        locationLabel={booking.venueName}
        badge={booking.ticketCategoryName || booking.type}
      />
    </div>
  );
}
