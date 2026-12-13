import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarPlus,
  ImageDown,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import { localizeClubifyPhrase } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLogo } from './ClubifyLogo';

interface WalletPassModalProps {
  open: boolean;
  onClose: () => void;
  kind: 'ticket' | 'alliance';
  title: string;
  subtitle: string;
  holderName: string;
  qrValue: string;
  dateLabel?: string;
  locationLabel?: string;
  badge?: string;
}

export function WalletPassModal({
  open,
  onClose,
  kind,
  title,
  subtitle,
  holderName,
  qrValue,
  dateLabel,
  locationLabel,
  badge,
}: WalletPassModalProps) {
  const { t, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const [busy, setBusy] = useState<'google' | 'apple' | 'png' | null>(null);
  const [certHint, setCertHint] = useState<string | null>(null);

  if (!open) return null;

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);

  async function handleGoogleWallet() {
    hapticTap('light');
    setBusy('google');
    setCertHint(null);
    try {
      const res = await apiFetch<{ configured: boolean; saveUrl: string | null; message?: string }>(
        '/api/v1/wallet/google',
        {
          method: 'POST',
          body: JSON.stringify({ kind, title, subtitle, holderName, qrValue, dateLabel, locationLabel, badge }),
        }
      );
      if (res.configured && res.saveUrl) {
        hapticNotification('success');
        window.open(res.saveUrl, '_blank', 'noopener,noreferrer');
      } else {
        setCertHint(
          'Google Wallet wird aktiv, sobald Issuer ID & Service-Account in den Server-Variablen hinterlegt sind. Nutze bis dahin „Pass als Bild speichern“ für dein Handy!'
        );
      }
    } catch (err: any) {
      toast(err.message || 'Google Wallet Fehler', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleAppleWallet() {
    hapticTap('light');
    setBusy('apple');
    setCertHint(null);
    try {
      const res = await apiFetch<{ configured: boolean; message?: string }>('/api/v1/wallet/apple', {
        method: 'POST',
        body: JSON.stringify({ kind, title, subtitle, holderName, qrValue, dateLabel, locationLabel, badge }),
      });
      if (!res.configured) {
        setCertHint(
          'Apple Wallet (.pkpass) benötigt ein signiertes Apple Developer Pass-Zertifikat auf dem Server. Nutze bis dahin „Pass als Bild speichern“ oder „In Kalender speichern“!'
        );
      }
    } catch (err: any) {
      toast(err.message || 'Apple Wallet Fehler', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleSavePassPng() {
    hapticTap('light');
    setBusy('png');
    try {
      const svgEl = document.getElementById('clubify-wallet-modal-qr');
      if (!svgEl) throw new Error('QR not ready');

      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d')!;

      // Obsidian gradient background
      const grad = ctx.createLinearGradient(0, 0, 760, 1080);
      grad.addColorStop(0, '#141028');
      grad.addColorStop(0.55, '#0b0a16');
      grad.addColorStop(1, '#07070d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 760, 1080);

      // Violet top accent line
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(0, 0, 760, 10);

      ctx.fillStyle = '#a78bfa';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('CLUBIFY DIGITAL PASS', 56, 86);

      if (badge) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(badge.toUpperCase(), 56, 124);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(title.slice(0, 28), 56, 200);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '24px sans-serif';
      ctx.fillText(subtitle.slice(0, 44), 56, 244);

      // Holder & Date
      ctx.fillStyle = '#a78bfa';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(t.ui.wallet.holder.toUpperCase(), 56, 316);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(holderName.slice(0, 24), 56, 352);

      if (dateLabel) {
        ctx.fillStyle = '#a78bfa';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(t.ui.wallet.validDate.toUpperCase(), 420, 316);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(dateLabel.slice(0, 22), 420, 352);
      }

      // White QR container
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(160, 420, 440, 440, 36);
      ctx.fill();

      const xml = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR render failed'));
        img.src = svgUrl;
      });
      ctx.drawImage(img, 195, 455, 370, 370);
      URL.revokeObjectURL(svgUrl);

      ctx.fillStyle = '#a1a1aa';
      ctx.font = '20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(qrValue.slice(0, 36), 380, 915);

      if (locationLabel) {
        ctx.fillStyle = '#34d399';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(locationLabel, 380, 975);
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG export failed');

      const filename = `clubify-pass-${qrValue.slice(0, 10).toLowerCase()}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      // Prefer native iOS/Android Share Sheet (Save to Photos / Share) when supported!
      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Clubify Pass · ${title}` });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      }
      hapticNotification('success');
      toast(L('Pass-Bild gespeichert!'), 'success');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        toast(err?.message || 'Export fehlgeschlagen', 'error');
      }
    } finally {
      setBusy(null);
    }
  }

  function handleAddToCalendar() {
    hapticTap('light');
    const now = new Date();
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const start = now;
    const end = new Date(start.getTime() + 4 * 3600_000);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Clubify//Digital Pass//DE',
      'BEGIN:VEVENT',
      `UID:${qrValue}@clubify.at`,
      `DTSTAMP:${fmt(now)}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${title} (Clubify)`,
      `LOCATION:${locationLabel || subtitle}`,
      `DESCRIPTION:Clubify Pass (${badge || kind}) · Inhaber: ${holderName} · QR-Code: ${qrValue}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `clubify-${qrValue.slice(0, 10).toLowerCase()}.ics`;
    link.click();
    URL.revokeObjectURL(url);
    hapticNotification('success');
    toast(L('Kalendereintrag (.ics) erstellt!'), 'success');
  }

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center sm:p-4">
      <button
        type="button"
        aria-label={L('Schließen')}
        onClick={onClose}
        className="fixed inset-0 cursor-pointer"
      />
      <div className="relative z-10 w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-[2rem] bg-[#0B0A16] text-white border border-white/15 shadow-2xl pb-[var(--safe-bottom)] sm:pb-0">
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300">
            <Smartphone className="w-4 h-4" />
            {t.ui.wallet.header}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={L('Schließen')}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Realistic Wallet Pass Preview */}
        <div className="p-5 space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#171230] via-[#100D22] to-[#080710] border border-violet-500/35 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <ClubifyLogo size="sm" forceLightText animated={false} />
              {badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 text-[10px] font-bold uppercase">
                  {badge}
                </span>
              )}
            </div>

            <div>
              <div className="text-lg font-bold leading-tight">{title}</div>
              <div className="text-xs text-zinc-400 mt-0.5">{subtitle}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <div className="text-[10px] uppercase text-violet-300 font-bold">{t.ui.wallet.holder}</div>
                <div className="font-semibold truncate">{holderName}</div>
              </div>
              {dateLabel && (
                <div>
                  <div className="text-[10px] uppercase text-violet-300 font-bold">{t.ui.wallet.validDate}</div>
                  <div className="font-semibold truncate">{dateLabel}</div>
                </div>
              )}
            </div>

            <div className="flex justify-center pt-1">
              <div className="p-3 bg-white rounded-2xl">
                <QRCodeSVG id="clubify-wallet-modal-qr" value={qrValue} size={152} />
              </div>
            </div>

            {locationLabel && (
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {t.ui.wallet.geoFence} {locationLabel}
              </div>
            )}
          </div>

          {/* Native Wallet Buttons (Apple Wallet / Google Wallet) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleAppleWallet}
              className={`h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                isIOS
                  ? 'bg-white text-black shadow-lg'
                  : 'bg-white/90 text-black hover:bg-white'
              }`}
            >
              {busy === 'apple' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wallet className="w-3.5 h-3.5" />}
              Apple Wallet
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleGoogleWallet}
              className={`h-11 px-3 rounded-2xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                isAndroid
                  ? 'bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-600/30'
                  : 'bg-violet-600/90 hover:bg-violet-500 text-white'
              }`}
            >
              {busy === 'google' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wallet className="w-3.5 h-3.5" />}
              Google Wallet
            </button>
          </div>

          {certHint && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-200 leading-relaxed">
              {certHint}
            </div>
          )}

          {/* Instant Works-Today Mobile Actions: Save PNG to Photos / Share + Calendar (.ics) */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSavePassPng}
              className="h-10 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              {busy === 'png' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImageDown className="w-3.5 h-3.5 text-violet-400" />}
              <span className="truncate">{L('Pass als Bild speichern')}</span>
            </button>
            <button
              type="button"
              onClick={handleAddToCalendar}
              className="h-10 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-zinc-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5 text-violet-400" />
              <span className="truncate">{L('In Kalender speichern')}</span>
            </button>
          </div>

          <p className="text-[11px] text-center text-zinc-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            {t.ui.wallet.offlineSigned}
          </p>
        </div>
      </div>
    </div>
  );
}
