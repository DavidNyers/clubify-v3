import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  QrCode,
  CheckCircle2,
  Clock,
  WifiOff,
  Wine,
  Ticket,
  Search,
  Sun,
  Download,
  Smartphone,
  Copy,
  MapPin,
  Calendar,
  Users,
  Zap,
  X,
  Armchair,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, type BookingDTO } from '@clubify/shared';
import { apiFetch, loadOfflineTickets, saveOfflineTickets } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from '../components/ClubifyLogo';
import { WalletPassModal } from '../components/WalletPassModal';

type TicketFilter = 'all' | 'events' | 'tables' | 'scanned';

function getPassTitle(b: BookingDTO, L: (s: string) => string): string {
  if (b.eventTitle) return b.eventTitle;
  if (b.bottlePackageName) return b.bottlePackageName;
  if (b.type === 'bottle' || b.type === 'table') return `${L('VIP-Tisch')} · ${b.venueName}`;
  return `${L('Einlass-Pass')} · ${b.venueName}`;
}

export function TicketsPage() {
  const { user, t, locale, language, toast } = useApp();
  const L = (s: string | null | undefined) => localizeClubifyPhrase(s, language);

  const [offlineFallback, setOfflineFallback] = useState<BookingDTO[]>(() => loadOfflineTickets());
  const [isOffline, setIsOffline] = useState(false);
  const [filter, setFilter] = useState<TicketFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [mobilePassOpen, setMobilePassOpen] = useState(false);
  const [brightMode, setBrightMode] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['bookings'],
    queryFn: async () => {
      const res = await apiFetch<{ bookings: BookingDTO[] }>('/api/v1/bookings');
      saveOfflineTickets(res.bookings);
      return res;
    },
    enabled: Boolean(user),
    retry: 1,
  });

  useEffect(() => {
    if (isError) {
      setIsOffline(true);
      setOfflineFallback(loadOfflineTickets());
    } else if (data) {
      setIsOffline(false);
    }
  }, [isError, data]);

  const tickets = data?.bookings ?? offlineFallback;

  const counts = useMemo(() => {
    let events = 0;
    let tables = 0;
    let scanned = 0;
    for (const b of tickets) {
      if (b.status === 'scanned') scanned += 1;
      if (b.type === 'bottle' || b.type === 'table') tables += 1;
      else events += 1;
    }
    return { all: tickets.length, events, tables, scanned };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((b) => {
      if (filter === 'events' && (b.type === 'bottle' || b.type === 'table')) return false;
      if (filter === 'tables' && b.type !== 'bottle' && b.type !== 'table') return false;
      if (filter === 'scanned' && b.status !== 'scanned') return false;
      if (q) {
        const hay = `${b.eventTitle || ''} ${b.bottlePackageName || ''} ${b.venueName || ''} ${b.venueCity || ''} ${b.ticketCategoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, filter, search]);

  const activeBooking = useMemo(() => {
    if (filteredTickets.length === 0) return null;
    if (selectedId != null) {
      const match = filteredTickets.find((b) => b.id === selectedId);
      if (match) return match;
    }
    return filteredTickets.find((b) => b.status === 'paid') || filteredTickets[0];
  }, [filteredTickets, selectedId]);

  const hasActiveAlliance = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');

  async function handleDownloadPdf(booking: BookingDTO) {
    setDownloadingPdf(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([420, 600]);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);

      page.drawRectangle({ x: 0, y: 470, width: 420, height: 130, color: rgb(0.05, 0.04, 0.12) });
      page.drawText('CLUBIFY DIGITAL PASS', { x: 28, y: 562, size: 11, font: fontBold, color: rgb(0.66, 0.55, 0.98) });
      const title = getPassTitle(booking, L).slice(0, 38);
      page.drawText(title, { x: 28, y: 528, size: 19, font: fontBold, color: rgb(1, 1, 1) });
      page.drawText(`${booking.venueName} · ${booking.venueCity}`, {
        x: 28,
        y: 500,
        size: 11,
        font: fontReg,
        color: rgb(0.8, 0.8, 0.85),
      });

      page.drawText(`STATUS: ${booking.status.toUpperCase()}`, { x: 28, y: 432, size: 11, font: fontBold, color: rgb(0.06, 0.72, 0.5) });
      page.drawText(`PASS ID: #${booking.id}`, { x: 280, y: 432, size: 11, font: fontBold, color: rgb(0.35, 0.35, 0.45) });

      const svgEl = document.getElementById('clubify-wallet-qr-svg');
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
        `BETRAG: ${booking.totalAmountCents === 0 ? t.common.free : formatEur(booking.totalAmountCents, locale)}`,
        { x: 28, y: 86, size: 10, font: fontBold, color: rgb(0.49, 0.23, 0.93) },
      );

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `clubify-pass-${booking.id}.pdf`;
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

  if (!user && tickets.length === 0) {
    return (
      <div className="max-w-md mx-auto my-12 rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.08] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/15 text-violet-400 flex items-center justify-center mx-auto">
          <Ticket className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-display font-bold">{t.tickets.title}</h1>
        <p className="text-sm text-zinc-500">{t.tickets.subtitle}</p>
        <Link
          to="/login"
          className="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
        >
          {t.nav.login}
        </Link>
      </div>
    );
  }

  const renderLivePassCard = (booking: BookingDTO, isMobileModal = false) => {
    const isPaid = booking.status === 'paid';
    const isScanned = booking.status === 'scanned';
    const isTable = booking.type === 'bottle' || booking.type === 'table';
    const dateStr = booking.eventStartTime || booking.bookingDate;
    const title = getPassTitle(booking, L);

    return (
      <div className="rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/10 dark:border-white/[0.1] overflow-hidden shadow-2xl shadow-black/25">
        {/* Top Pass Header Band */}
        <div className="relative p-5 bg-gradient-to-br from-violet-950/80 via-[#110E1F] to-[#0B0B14] border-b border-white/[0.08] text-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300 inline-flex items-center gap-1.5">
              {isTable ? <Armchair className="w-3.5 h-3.5" /> : <Ticket className="w-3.5 h-3.5" />}
              {isTable ? L('VIP Tisch-Pass') : L('Clubify Digital Pass')}
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                  isPaid
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/25'
                    : isScanned
                      ? 'bg-white/10 text-zinc-300'
                      : 'bg-amber-400/20 text-amber-300'
                }`}
              >
                {isPaid ? t.tickets.valid : isScanned ? t.tickets.scanned : booking.status}
              </span>
              {isMobileModal && (
                <button
                  type="button"
                  onClick={() => setMobilePassOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xl font-display font-bold leading-tight text-white">{title}</h2>
            <p className="text-xs text-zinc-300 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              <span className="truncate">
                {booking.venueName}
                {booking.venueCity ? ` · ${booking.venueCity}` : ''}
              </span>
            </p>
          </div>
        </div>

        {/* Perforated Ticket Divider */}
        <div className="relative h-5 bg-white dark:bg-[#0D0D16] flex items-center">
          <span className="w-5 h-5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -ml-2.5 border-r border-black/10 dark:border-white/[0.1]" />
          <div className="flex-1 border-t border-dashed border-black/12 dark:border-white/[0.12] mx-2" />
          <span className="w-5 h-5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -mr-2.5 border-l border-black/10 dark:border-white/[0.1]" />
        </div>

        {/* Scannable Live QR Area */}
        <div className="px-5 pb-5 space-y-4">
          <div className="flex flex-col items-center justify-center py-2">
            <div className="p-4 rounded-2xl bg-white shadow-inner border border-black/8">
              <QRCodeSVG
                id="clubify-wallet-qr-svg"
                value={booking.qrCodeToken || `CLUBIFY-${booking.id}`}
                size={188}
                level="M"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(booking.qrCodeToken || '');
                hapticTap('light');
                toast(L('Code kopiert!'), 'success');
              }}
              className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] hover:bg-violet-600/15 text-[11px] font-mono text-zinc-500 dark:text-zinc-400 hover:text-violet-400 transition-colors cursor-pointer"
            >
              <span>{booking.qrCodeToken}</span>
              <Copy className="w-3 h-3" />
            </button>
          </div>

          {/* Crisp Pass Metadata Grid */}
          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-black/8 dark:border-white/[0.08] text-xs">
            <div className="p-2.5 rounded-xl bg-black/[0.025] dark:bg-white/[0.03]">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">{L('Datum & Uhrzeit')}</div>
              <div className="font-semibold text-zinc-950 dark:text-white mt-0.5 truncate">
                {dateStr
                  ? new Date(dateStr).toLocaleString(locale, {
                      weekday: 'short',
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '—'}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-black/[0.025] dark:bg-white/[0.03]">
              <div className="text-[10px] uppercase tracking-wider text-zinc-500">{L('Zugang')}</div>
              <div className="font-semibold text-zinc-950 dark:text-white mt-0.5 truncate">
                {booking.guestCount
                  ? `${booking.guestCount} ${L('Gäste')}`
                  : `${booking.quantity}× ${booking.ticketCategoryName || 'Ticket'}`}
              </div>
            </div>
          </div>

          {/* 1-Click Door Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                setBrightMode(true);
              }}
              className="py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sun className="w-3.5 h-3.5" />
              {L('Einlass')}
            </button>
            <button
              type="button"
              onClick={() => setWalletOpen(true)}
              className="py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/[0.12] text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-violet-400" />
              Wallet
            </button>
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={() => handleDownloadPdf(booking)}
              className="py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/10 dark:hover:bg-white/[0.12] text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-violet-400" />
              {downloadingPdf ? '...' : 'PDF'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-black/6 dark:border-white/[0.06] text-xs">
            <span className="text-zinc-500">
              {L('Betrag')}:{' '}
              <strong className="text-zinc-950 dark:text-white">
                {booking.totalAmountCents === 0 ? t.common.free : formatEur(booking.totalAmountCents, locale)}
              </strong>
            </span>
            <Link
              to={`/tickets/${booking.id}`}
              className="text-violet-500 dark:text-violet-300 font-semibold hover:underline inline-flex items-center gap-1"
            >
              {L('Vollansicht')}
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="w-full max-w-[1440px] mx-auto space-y-6 pb-20 lg:pb-8">
        {/* Top Header + Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-black/8 dark:border-white/[0.08]">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-950 dark:text-white">
                {t.tickets.title}
              </h1>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 ${
                  isOffline
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-400/25'
                    : 'bg-emerald-500/12 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                }`}
              >
                <WifiOff className="w-3 h-3" />
                {t.tickets.offlineReady}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500">{t.tickets.subtitle}</p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto">
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={L('Ticket oder Club suchen...')}
                className="w-full h-9 pl-8 pr-3 rounded-full bg-white dark:bg-[#0F0F18] border border-black/10 dark:border-white/[0.09] text-xs outline-none focus:border-violet-500/60"
              />
            </div>

            {/* Filter Pills */}
            <div className="grid grid-cols-4 sm:inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08]">
              {(
                [
                  { id: 'all' as TicketFilter, label: L('Alle'), count: counts.all },
                  { id: 'events' as TicketFilter, label: L('Events'), count: counts.events },
                  { id: 'tables' as TicketFilter, label: L('Tische'), count: counts.tables },
                  { id: 'scanned' as TicketFilter, label: t.tickets.scanned, count: counts.scanned },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    setFilter(tab.id);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.count > 0 && <span className="ml-1 opacity-75">{tab.count}</span>}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Optional Active Alliance Pass Strip */}
        {hasActiveAlliance && (
          <Link
            to="/profile?tab=alliance"
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-400/[0.07] border border-amber-400/25 hover:border-amber-400/45 transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-current" />
              </span>
              <div className="min-w-0 text-xs">
                <div className="font-semibold text-zinc-950 dark:text-white">
                  Clubify Alliance · {user?.allianceTier?.toUpperCase()}
                </div>
                <div className="text-zinc-500 dark:text-zinc-400 truncate">
                  {L('Dein VIP-Pass ist aktiv — QR-Code im Profil öffnen.')}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-amber-500 dark:text-amber-300 inline-flex items-center gap-1 shrink-0">
              {L('QR-Pass')}
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}

        {/* Main 2-Column Wallet Grid (Left: Pass Cards Grid · Right: Sticky Live QR Door Pass!) */}
        {isLoading && tickets.length === 0 ? (
          <ClubifyLoader label={t.common.loading} className="min-h-[45vh]" />
        ) : filteredTickets.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.08] p-12 text-center space-y-4">
            <Ticket className="w-10 h-10 mx-auto text-zinc-500" />
            <p className="text-sm text-zinc-500">{t.tickets.noTickets}</p>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
            >
              {t.tickets.discoverEvents}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 Cols: Crisp 2-Column Pass Grid on Ultrawide */}
            <div className="lg:col-span-7 xl:col-span-8 grid grid-cols-1 xl:grid-cols-2 gap-3.5">
              {filteredTickets.map((b) => {
                const isPaid = b.status === 'paid';
                const isScanned = b.status === 'scanned';
                const isTable = b.type === 'bottle' || b.type === 'table';
                const isSelected = activeBooking?.id === b.id;
                const dateStr = b.eventStartTime || b.bookingDate;
                const title = getPassTitle(b, L);

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setSelectedId(b.id);
                      if (window.innerWidth < 1024) {
                        setMobilePassOpen(true);
                      }
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3.5 ${
                      isSelected
                        ? 'bg-violet-600/[0.08] dark:bg-[#131122] border-violet-500/60 shadow-lg shadow-violet-950/20'
                        : 'bg-white dark:bg-[#0D0D16] border-black/8 dark:border-white/[0.08] hover:border-violet-500/35'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center border ${
                            isSelected
                              ? 'bg-violet-600 border-violet-400 text-white'
                              : isPaid
                                ? 'bg-violet-600/12 border-violet-500/25 text-violet-500 dark:text-violet-300'
                                : isScanned
                                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                  : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.08] text-zinc-400'
                          }`}
                        >
                          {isScanned ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : isTable ? (
                            <Wine className="w-5 h-5" />
                          ) : isPaid ? (
                            <QrCode className="w-5 h-5" />
                          ) : (
                            <Clock className="w-5 h-5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="font-display font-semibold text-sm sm:text-[15px] text-zinc-950 dark:text-white truncate">
                            {title}
                          </div>
                          <div className="text-xs text-zinc-500 truncate mt-0.5">
                            {b.venueName}
                            {b.ticketCategoryName ? ` · ${b.ticketCategoryName}` : ''}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          isPaid
                            ? 'bg-emerald-500/12 text-emerald-500 dark:text-emerald-400'
                            : isScanned
                              ? 'bg-zinc-500/15 text-zinc-400'
                              : 'bg-amber-400/15 text-amber-400'
                        }`}
                      >
                        {isPaid ? t.tickets.valid : isScanned ? t.tickets.scanned : b.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/6 dark:border-white/[0.06] text-xs">
                      <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400 min-w-0">
                        {dateStr && (
                          <span className="inline-flex items-center gap-1 truncate text-violet-500 dark:text-violet-300 font-medium">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            {new Date(dateStr).toLocaleString(locale, {
                              weekday: 'short',
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 shrink-0">
                          <Users className="w-3.5 h-3.5" />
                          {b.guestCount ? `${b.guestCount}` : `${b.quantity}×`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-display font-bold text-zinc-950 dark:text-white">
                          {b.totalAmountCents === 0 ? t.common.free : formatEur(b.totalAmountCents, locale)}
                        </span>
                        <span className="lg:hidden px-2 py-0.5 rounded-md bg-violet-600/15 text-violet-400 text-[11px] font-semibold">
                          QR
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right 4 Cols (Desktop Sticky): Live Scannable Apple-Wallet QR Pass! */}
            {activeBooking && (
              <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-20">
                {renderLivePassCard(activeBooking, false)}
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Mobile Full-Screen Live QR Door-Pass Sheet */}
      {mobilePassOpen && activeBooking && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setMobilePassOpen(false)}
        >
          <div className="w-full max-w-sm animate-sheet-up" onClick={(e) => e.stopPropagation()}>
            {renderLivePassCard(activeBooking, true)}
          </div>
        </div>
      )}

      {/* Bright Door-Scanner Mode (Full White Screen with High-Contrast QR!) */}
      {brightMode && activeBooking && (
        <div className="fixed inset-0 z-[70] bg-white text-zinc-950 flex flex-col items-center justify-center p-6 space-y-6">
          <div className="text-center space-y-1">
            <div className="text-xs font-bold uppercase tracking-[0.22em] text-zinc-500">CLUBIFY DOOR PASS</div>
            <h2 className="text-2xl font-display font-bold">{getPassTitle(activeBooking, L)}</h2>
            <p className="text-sm text-zinc-600">
              {activeBooking.venueName}
              {activeBooking.venueCity ? ` · ${activeBooking.venueCity}` : ''}
            </p>
          </div>

          <div className="p-5 rounded-3xl border-2 border-zinc-200 bg-white shadow-xl">
            <QRCodeSVG value={activeBooking.qrCodeToken || `CLUBIFY-${activeBooking.id}`} size={260} level="M" />
          </div>

          <div className="font-mono text-xs text-zinc-500">{activeBooking.qrCodeToken}</div>

          <button
            type="button"
            onClick={() => setBrightMode(false)}
            className="px-6 py-2.5 rounded-full bg-zinc-950 text-white text-sm font-semibold cursor-pointer"
          >
            {L('Schließen')}
          </button>
        </div>
      )}

      {activeBooking && (
        <WalletPassModal
          open={walletOpen}
          kind="ticket"
          title={getPassTitle(activeBooking, L)}
          subtitle={`${activeBooking.venueName} · ${activeBooking.venueCity}`}
          badge={activeBooking.status.toUpperCase()}
          qrValue={activeBooking.qrCodeToken || `CLUBIFY-${activeBooking.id}`}
          holderName={user?.name || 'Guest'}
          locationLabel={`${activeBooking.venueAddress}, ${activeBooking.venueCity}`}
          dateLabel={
            activeBooking.eventStartTime || activeBooking.bookingDate
              ? new Date((activeBooking.eventStartTime || activeBooking.bookingDate)!).toLocaleString(locale)
              : undefined
          }
          onClose={() => setWalletOpen(false)}
        />
      )}
    </>
  );
}
