import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Check, Sparkles, Users, Ticket, Wallet } from 'lucide-react';
import { formatEur } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

interface PromoterDashboardData {
  referralCode: string | null;
  stats: {
    referredBookings: number;
    referredGuests: number;
    commissionEarnedCents: number;
    generatedRevenueCents: number;
  };
  referrals: Array<{
    id: number;
    venueName: string;
    eventTitle: string | null;
    guestName: string;
    type: string;
    status: string;
    quantity: number;
    totalAmountCents: number;
    commissionCents: number;
    createdAt: string;
  }>;
}

export function PromoterPage() {
  const { t, locale, toast } = useApp();
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['promoter-dashboard'],
    queryFn: () => apiFetch<PromoterDashboardData>('/api/v1/promoter/dashboard'),
  });

  if (isLoading || !data) {
    return <div className="h-80 rounded-3xl glass-card animate-pulse" />;
  }

  const inviteUrl = `${window.location.origin}/events?ref=${data.referralCode || ''}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <Sparkles className="w-7 h-7 text-pink-500" />
          {t.promoter.title}
        </h1>
        <p className="text-sm text-zinc-500 mt-1">{t.promoter.subtitle}</p>
      </div>

      {/* Referral Link Box */}
      <div className="rounded-3xl p-6 club-gradient text-white shadow-2xl shadow-violet-500/25 space-y-3">
        <div className="text-xs font-bold uppercase tracking-widest opacity-85">
          {t.promoter.yourLink}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            readOnly
            value={inviteUrl}
            className="flex-1 px-4 py-3 rounded-2xl bg-black/25 border border-white/20 text-white font-mono text-sm"
          />
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(inviteUrl);
              setCopied(true);
              hapticNotification('success');
              toast(t.promoter.copied, 'success');
              setTimeout(() => setCopied(false), 2500);
            }}
            className="px-6 py-3 rounded-2xl bg-white text-violet-700 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? t.promoter.copied : t.promoter.copyLink}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-500" />
            {t.promoter.commissionEarned}
          </div>
          <div className="text-3xl font-black mt-2 text-emerald-500">
            {formatEur(data.stats.commissionEarnedCents, locale)}
          </div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-violet-500" />
            {t.promoter.referredGuests}
          </div>
          <div className="text-3xl font-black mt-2">{data.stats.referredGuests}</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500 flex items-center gap-1.5">
            <Ticket className="w-4 h-4 text-pink-500" />
            {t.promoter.referredBookings}
          </div>
          <div className="text-3xl font-black mt-2">{data.stats.referredBookings}</div>
        </div>
      </div>

      {/* Referrals Table */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-bold">{t.promoter.recentReferrals}</h2>
        {data.referrals.length === 0 ? (
          <p className="text-sm text-zinc-500">{t.common.noResults}</p>
        ) : (
          <div className="space-y-2.5">
            {data.referrals.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/8 dark:border-white/8 text-sm"
              >
                <div className="min-w-0">
                  <div className="font-bold truncate">
                    {r.guestName} · {r.eventTitle || r.venueName}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {r.venueName} · {r.quantity}× {r.type} · {new Date(r.createdAt).toLocaleDateString(locale)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black text-emerald-500">
                    +{formatEur(r.commissionCents, locale)}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    aus {formatEur(r.totalAmountCents, locale)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
