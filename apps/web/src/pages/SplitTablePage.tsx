import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Split, Users, CheckCircle2, Copy, MapPin, Calendar, Sparkles, ArrowLeft } from 'lucide-react';
import { formatEur } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';

export function SplitTablePage() {
  const { token } = useParams();
  const qc = useQueryClient();
  const { user, locale, toast, t } = useApp();

  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [myPass, setMyPass] = useState<{ guestName: string; qrCodeToken: string; amountCents: number } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['table-split', token],
    queryFn: () => apiFetch<{ split: any; shares: any[] }>(`/api/v1/social/splits/${token}`),
    enabled: Boolean(token),
  });

  const payMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ share: any }>(`/api/v1/social/splits/${token}/pay`, {
        method: 'POST',
        body: JSON.stringify({ guestName, guestEmail }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setMyPass(res.share);
      toast('Dein VIP-Anteil ist bezahlt! QR-Pass erstellt.', 'success');
      qc.invalidateQueries({ queryKey: ['table-split', token] });
    },
    onError: (e: any) => {
      hapticNotification('error');
      toast(e.message, 'error');
    },
  });

  if (isLoading || !data) {
    return <div className="max-w-3xl mx-auto h-96 rounded-3xl glass-card animate-pulse" />;
  }

  const { split, shares } = data;
  const pct = Math.min(100, Math.round((split.paidCount / split.splitCount) * 100));

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-violet-500">
        <ArrowLeft className="w-4 h-4" />
        Zur Startseite
      </Link>

      {/* Hero Banner */}
      <div className="relative rounded-[2rem] overflow-hidden border border-violet-500/25 bg-[#090814] text-white p-6 sm:p-10 shadow-2xl">
        {split.venueCover && (
          <img
            src={split.venueCover}
            alt={split.venueName}
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/25 border border-violet-400/30 text-violet-200 text-xs font-bold">
              <Split className="w-3.5 h-3.5" />
              {t.ui.split.badge}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold font-display">{split.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-violet-400" />
                {split.venueName}, {split.venueCity}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-pink-400" />
                {new Date(split.bookingDate).toLocaleString(locale, {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span>Host: {split.hostName}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href);
              hapticTap('light');
              toast('Split-Link kopiert! Jetzt in WhatsApp teilen.', 'success');
            }}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-end"
          >
            <Copy className="w-3.5 h-3.5" />
            {t.ui.split.copyLink}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Progress & Crew Status */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-zinc-500">{t.ui.split.totalAmount}</div>
              <div className="text-3xl font-black">{formatEur(split.totalCents, locale)}</div>
            </div>
            <div className="text-right">
              <div className="text-xs font-bold uppercase text-violet-500">{t.ui.split.perPerson}</div>
              <div className="text-3xl font-black text-violet-500">{formatEur(split.perPersonCents, locale)}</div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-violet-500" />
                {split.paidCount} / {split.splitCount} {t.ui.split.paidSpots}
              </span>
              <span className="text-emerald-500">{pct}%</span>
            </div>
            <div className="h-3 rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
              <div className="h-full club-gradient rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{t.ui.split.paidMembers}</h2>
            {shares.map((sh: any) => (
              <div
                key={sh.id}
                className="p-3.5 rounded-2xl border border-black/8 dark:border-white/8 flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-bold">{sh.guestName}</div>
                    <div className="text-[11px] text-zinc-500">VIP QR-Pass ausgestellt</div>
                  </div>
                </div>
                <span className="font-bold text-emerald-500">{formatEur(sh.amountCents, locale)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Join & Pay My Share */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-5 h-fit">
          {myPass ? (
            <div className="text-center space-y-4">
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-bold uppercase">
                Anteil bezahlt!
              </span>
              <h2 className="text-xl font-bold">Dein persönlicher VIP-Einlass</h2>
              <div className="inline-block p-4 bg-white rounded-2xl border border-zinc-200">
                <QRCodeSVG value={myPass.qrCodeToken} size={184} />
              </div>
              <div className="text-xs font-mono text-zinc-500">{myPass.qrCodeToken}</div>
              <p className="text-xs text-zinc-500">
                Einfach am VIP-Eingang von {split.venueName} vorzeigen.
              </p>
            </div>
          ) : split.remainingSpots <= 0 ? (
            <div className="text-center py-6 space-y-2">
              <Sparkles className="w-8 h-8 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-bold">Tisch vollständig bezahlt!</h2>
              <p className="text-xs text-zinc-500">Alle {split.splitCount} Plätze wurden übernommen.</p>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                payMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-xl font-bold">{t.ui.split.takeShare}</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {split.remainingSpots} {t.ui.split.spotsLeftHint}
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Dein Name *</label>
                <input
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  required
                  minLength={2}
                  placeholder="z.B. Lukas M."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">E-Mail (für Beleg)</label>
                <input
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="lukas@example.at"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={payMutation.isPending}
                className="w-full py-3.5 rounded-2xl club-gradient text-white font-bold text-sm shadow-xl shadow-violet-500/25 cursor-pointer"
              >
                {payMutation.isPending
                  ? t.common.loading
                  : `${formatEur(split.perPersonCents, locale)} — ${t.ui.split.payAndGetPass}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
