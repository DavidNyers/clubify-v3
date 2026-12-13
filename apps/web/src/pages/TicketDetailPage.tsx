import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  ShieldCheck,
  Smartphone,
  Sun,
  Ticket,
  Users,
  WifiOff,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, type BookingDTO } from '@clubify/shared';
import { apiFetch, loadOfflineTickets } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { WalletPassModal } from '../components/WalletPassModal';
import { ClubifyLoader } from '../components/ClubifyLogo';

export function TicketDetailPage({ isSuccessBanner = false }: { isSuccessBanner?: boolean }) {
  const { id } = useParams();
  const { user, t, locale, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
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

      page.drawRectangle({ x: 0, y: 470, width: 420, height: 130, color: rgb(0.05, 0.04, 0.12) });
      page.drawText('CLUBIFY DIGITAL PASS', { x: 28, y: 562, size: 11, font: fontBold, color: rgb(0.66, 0.55, 0.98) });
      const title = (booking.eventTitle || booking.bottlePackageName || booking.venueName).slice(0, 38);
      page.drawText(title, { x: 28, y: 528, size: 20, font: fontBold, color: rgb(1, 1, 1) });
      page.drawText(`${booking.venueName} · ${booking.venueCity}`, { x: 28, y: 500, size: 11, font: fontReg, color: rgb(0.8, 0.8, 0.85) });

      page.drawText(`STATUS: ${booking.status.toUpperCase()}`, { x: 28, y: 432, size: 11, font: fontBold, color: rgb(0.06, 0.72, 0.5) });
      page.drawText(`PASS ID: #${booking.id}`, { x: 280, y: 432, size: 11, font: fontBold, color: rgb(0.35, 0.35, 0.45) });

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
      const dateStrPdf = booking.eventStartTime || booking.bookingDate;
      page.drawText(`DATUM: ${dateStrPdf ? new Date(dateStrPdf).toLocaleString(locale) : '-'}`, { x: 28, y: 118, size: 10, font: fontReg, color: rgb(0.15, 0.15, 0.2) });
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
      toast(L('PDF-Ticket heruntergeladen!'), 'success');
    } catch (err: any) {
      toast(err.message || 'PDF-Export fehlgeschlagen.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  }

  if (isLoading && !booking) {
    return <ClubifyLoader label={t.common.loading} className="min-h-[55vh]" />;
  }

  if (!booking) {
    return (
      <div className="max-w-md mx-auto my-12 rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.08] p-8 text-center space-y-4">
        <Ticket className="w-10 h-10 mx-auto text-zinc-500" />
        <p className="text-sm text-zinc-500">{t.tickets.noTickets}</p>
        <Link
          to="/tickets"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-600 text-white text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t.tickets.title}
        </Link>
      </div>
    );
  }

  const dateStr = booking.eventStartTime || booking.bookingDate;
  const passTitle = booking.eventTitle || booking.bottlePackageName || booking.venueName;
  const isPaid = booking.status === 'paid';
  const isScanned = booking.status === 'scanned';
  const isTable = booking.type === 'table' || booking.type === 'bottle' || Boolean(booking.bottlePackageName);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${booking.venueName}, ${booking.venueAddress}, ${booking.venueCity}`
  )}`;
  const userNote = booking.notes && !booking.notes.startsWith('payment:') ? booking.notes : null;

  // Dedicated Full-Screen Pure-White Door Scanner Mode
  if (brightMode) {
    return (
      <div className="fixed inset-0 z-[80] bg-white text-zinc-950 p-6 flex flex-col items-center justify-center gap-6 overflow-y-auto">
        <div className="w-full max-w-sm flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">CLUBIFY DOOR PASS</span>
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              setBrightMode(false);
            }}
            className="h-9 px-4 rounded-full bg-zinc-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5" />
            {L('Schließen')}
          </button>
        </div>

        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold font-display">{passTitle}</h1>
          <p className="text-xs text-zinc-500">
            {booking.venueName} · {booking.ticketCategoryName || booking.type.toUpperCase()} · {booking.quantity}×
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-white border-2 border-zinc-200 shadow-lg">
          <QRCodeSVG id="clubify-ticket-qr-svg" value={booking.qrCodeToken} size={250} level="M" />
        </div>

        <p className="text-xs font-mono text-zinc-500">{booking.qrCodeToken}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20 md:pb-10 space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/tickets"
          className="h-9 px-3.5 rounded-full bg-white dark:bg-[#10101A] border border-black/10 dark:border-white/[0.1] hover:border-violet-500/45 inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          {t.tickets.title}
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setWalletOpen(true)}
            className="h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border border-black/10 dark:border-white/[0.1] bg-white dark:bg-[#10101A] hover:border-violet-500/45 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Smartphone className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            Wallet
          </button>
          <button
            type="button"
            disabled={downloadingPdf}
            onClick={handleDownloadPdf}
            className="h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border border-violet-500/30 bg-violet-600/12 text-violet-600 dark:text-violet-300 hover:bg-violet-600/20 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            {downloadingPdf ? '...' : 'PDF'}
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              setBrightMode(true);
            }}
            className="h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border border-black/10 dark:border-white/[0.1] bg-white dark:bg-[#10101A] hover:border-amber-400/50 whitespace-nowrap cursor-pointer transition-colors"
          >
            <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            {t.tickets.brightMode}
          </button>
        </div>
      </div>

      {/* Confirmation Banner (only on checkout success) */}
      {isSuccessBanner && (
        <div className="px-4 sm:px-5 py-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-emerald-600 dark:text-emerald-300">
                {t.tickets.bookingConfirmed}
              </div>
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                {L('Sofortiger QR-Code & PDF')} · {t.tickets.offlineReady}
              </div>
            </div>
          </div>
          <span className="text-[11px] font-mono font-semibold text-emerald-500 dark:text-emerald-300">
            PASS #{booking.id}
          </span>
        </div>
      )}

      {/* Main 12-Column Boarding Pass Grid (Balanced on Ultrawide & Clean on Mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* LEFT COLUMN: Cover + Structured Booking Details */}
        <div className="lg:col-span-7 space-y-5">
          {/* Cover Card */}
          <div className="relative h-52 sm:h-64 rounded-3xl overflow-hidden border border-black/10 dark:border-white/[0.1] bg-[#0B0B13] shadow-xl">
            {booking.eventCoverImageUrl ? (
              <img src={booking.eventCoverImageUrl} alt={passTitle} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-violet-950 via-[#0E0E18] to-[#08080D]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#07070D] via-[#07070D]/45 to-transparent" />

            <div className="absolute inset-x-5 bottom-5 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider border border-white/10">
                  {isTable ? L('VIP-Tisch') : L('Einlass-Pass')}
                </span>
                {booking.ticketCategoryName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-bold uppercase tracking-wider">
                    {booking.ticketCategoryName}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold font-display text-white leading-tight">{passTitle}</h1>
              <p className="text-xs sm:text-sm text-zinc-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>
                  {booking.venueName} · {booking.venueAddress}, {booking.venueCity}
                </span>
              </p>
            </div>
          </div>

          {/* Structured 2x2 Details Card */}
          <div className="rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.06] space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-violet-400" />
                  {L('Datum & Uhrzeit')}
                </div>
                <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {dateStr
                    ? new Date(dateStr).toLocaleString(locale, {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '-'}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.06] space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-violet-400" />
                  {L('Zugang')}
                </div>
                <div className="text-sm font-semibold text-zinc-950 dark:text-white">
                  {booking.guestCount
                    ? `${booking.guestCount} Gäste (VIP)`
                    : `${booking.quantity}× ${booking.ticketCategoryName || 'Ticket'}`}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.06] space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-violet-400" />
                  Location
                </div>
                <div className="text-sm font-semibold text-zinc-950 dark:text-white truncate">{booking.venueName}</div>
                <div className="text-xs text-zinc-500 truncate">
                  {booking.venueAddress}, {booking.venueCity}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.06] space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-500" />
                  {t.events.total}
                </div>
                <div className="text-lg font-bold font-display text-zinc-950 dark:text-white">
                  {booking.totalAmountCents === 0 ? t.common.free : formatEur(booking.totalAmountCents, locale)}
                </div>
                <div className="text-[11px] text-zinc-500 font-mono">#{booking.id}</div>
              </div>
            </div>

            {userNote && (
              <div className="px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-xs text-zinc-500">
                {userNote}
              </div>
            )}

            {booking.scannedAt && (
              <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-500">
                {t.tickets.scannedAt}: {new Date(booking.scannedAt).toLocaleString(locale)}
              </div>
            )}

            {/* Quick Links */}
            <div className="pt-2 border-t border-black/6 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/8 dark:hover:bg-white/[0.1] border border-black/8 dark:border-white/[0.08] text-xs font-semibold inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-violet-400" />
                  {L('Route')}
                </a>
                {booking.venueSlug && (
                  <Link
                    to={`/venues/${booking.venueSlug}`}
                    className="h-9 px-3.5 rounded-xl bg-violet-600/12 hover:bg-violet-600/20 border border-violet-500/25 text-xs font-semibold inline-flex items-center gap-1 text-violet-600 dark:text-violet-300 transition-colors"
                  >
                    Location
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1.5">
                <WifiOff className="w-3.5 h-3.5 text-emerald-500" />
                {t.tickets.offlineReady}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Dedicated Perforated Digital QR Door Pass */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-3xl overflow-hidden bg-white dark:bg-[#0D0D16] border border-black/10 dark:border-white/[0.1] shadow-2xl">
            {/* Pass Header */}
            <div className="px-5 py-4 bg-gradient-to-br from-[#16132B] via-[#100E1E] to-[#0B0B13] text-white flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-violet-300">
                {isTable ? L('VIP Tisch-Pass') : L('Clubify Digital Pass')}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${
                  isPaid
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/25'
                    : isScanned
                      ? 'bg-white/10 text-zinc-300'
                      : 'bg-amber-400/20 text-amber-300'
                }`}
              >
                {isPaid && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
                {isPaid ? t.tickets.valid : isScanned ? t.tickets.scanned : booking.status}
              </span>
            </div>

            {/* Perforated Ticket Divider */}
            <div className="relative h-5 bg-white dark:bg-[#0D0D16] flex items-center">
              <span className="w-5 h-5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -ml-2.5 border-r border-black/10 dark:border-white/[0.1]" />
              <div className="flex-1 border-t border-dashed border-black/12 dark:border-white/[0.12] mx-2" />
              <span className="w-5 h-5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -mr-2.5 border-l border-black/10 dark:border-white/[0.1]" />
            </div>

            {/* QR Area */}
            <div className="px-5 pb-6 pt-1 flex flex-col items-center text-center space-y-4">
              <div className="p-4 rounded-2xl bg-white shadow-inner border border-black/10">
                <QRCodeSVG id="clubify-ticket-qr-svg" value={booking.qrCodeToken} size={210} level="M" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-500">{t.tickets.showAtDoor}</p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(booking.qrCodeToken);
                    hapticTap('light');
                    toast(L('Code kopiert!'), 'success');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] hover:bg-violet-600/15 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 hover:text-violet-400 transition-colors cursor-pointer"
                >
                  <span>{booking.qrCodeToken}</span>
                  <Copy className="w-3 h-3" />
                </button>
              </div>

              <div className="w-full grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBrightMode(true)}
                  className="h-10 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/8 dark:hover:bg-white/[0.1] border border-black/8 dark:border-white/[0.09] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  {L('Einlass')}
                </button>
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadPdf}
                  className="h-10 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-md shadow-violet-600/25 cursor-pointer transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {downloadingPdf ? '...' : 'PDF'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <WalletPassModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        kind="ticket"
        title={passTitle}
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
