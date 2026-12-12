import { QRCodeSVG } from 'qrcode.react';
import { X, Smartphone, MapPin, Download, ShieldCheck } from 'lucide-react';
import { useApp } from '../lib/context';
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
  const { t, toast } = useApp();
  if (!open) return null;

  function downloadPassManifest(platform: 'apple' | 'google') {
    const manifest = {
      formatVersion: 1,
      platform,
      passTypeIdentifier: kind === 'alliance' ? 'pass.at.clubify.alliance' : 'pass.at.clubify.eventTicket',
      serialNumber: qrValue,
      organizationName: 'Clubify Nightlife',
      description: title,
      foregroundColor: 'rgb(255, 255, 255)',
      backgroundColor: 'rgb(11, 10, 24)',
      labelColor: 'rgb(167, 139, 250)',
      relevantDate: dateLabel || new Date().toISOString(),
      locations: [{ relevantText: `${title} — Pass bereit am Eingang!` }],
      barcode: { format: 'PKBarcodeFormatQR', message: qrValue, messageEncoding: 'iso-8859-1' },
      holder: holderName,
      venue: locationLabel || 'Clubify Partner',
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `clubify-${platform}-wallet-${qrValue.slice(0, 12).toLowerCase()}.pkpass.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    toast(
      platform === 'apple'
        ? 'Apple Wallet Pass-Paket (.pkpass.json) exportiert!'
        : 'Google Wallet Pass-Objekt exportiert!',
      'success'
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[2rem] bg-[#0B0A16] text-white border border-white/15 shadow-2xl overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-300">
            <Smartphone className="w-4 h-4" />
            {t.ui.wallet.header}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Realistic Wallet Pass Preview */}
        <div className="p-6 space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-[#171230] via-[#100D22] to-[#080710] border border-violet-500/35 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <ClubifyLogo size="sm" forceLightText animated={false} />
              {badge && (
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 text-[10px] font-black uppercase">
                  {badge}
                </span>
              )}
            </div>

            <div>
              <div className="text-xl font-bold leading-tight">{title}</div>
              <div className="text-xs text-zinc-400 mt-0.5">{subtitle}</div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
              <div>
                <div className="text-[10px] uppercase text-violet-300 font-bold">{t.ui.wallet.holder}</div>
                <div className="font-bold truncate">{holderName}</div>
              </div>
              {dateLabel && (
                <div>
                  <div className="text-[10px] uppercase text-violet-300 font-bold">{t.ui.wallet.validDate}</div>
                  <div className="font-bold truncate">{dateLabel}</div>
                </div>
              )}
            </div>

            <div className="flex justify-center pt-1">
              <div className="p-3 bg-white rounded-2xl">
                <QRCodeSVG value={qrValue} size={150} />
              </div>
            </div>

            {locationLabel && (
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {t.ui.wallet.geoFence} {locationLabel}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => downloadPassManifest('apple')}
              className="py-3 px-4 rounded-2xl bg-white text-black text-xs font-black inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Apple Wallet
            </button>
            <button
              type="button"
              onClick={() => downloadPassManifest('google')}
              className="py-3 px-4 rounded-2xl club-gradient text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg shadow-violet-500/25 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Google Wallet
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
