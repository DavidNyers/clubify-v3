import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Crown, MapPin, Rocket, Sparkles } from 'lucide-react';
import {
  PROMOTION_PRICES_CENTS,
  SUBSCRIPTION_PRICES_CENTS,
  formatEur,
  type PromotionType,
  type SubscriptionPlan,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

export function SubscriptionsPage() {
  const { t, locale, toast } = useApp();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['organizer-dashboard'],
    queryFn: () =>
      apiFetch<{
        venues: Array<{
          id: number;
          name: string;
          currentPlan: SubscriptionPlan;
          activePromotions: Array<{ id: number; type: string; endsAt: string | null }>;
        }>;
      }>('/api/v1/organizer/dashboard'),
  });

  const subMutation = useMutation({
    mutationFn: ({ venueId, planName }: { venueId: number; planName: SubscriptionPlan }) =>
      apiFetch(`/api/v1/organizer/venues/${venueId}/subscribe`, {
        method: 'POST',
        body: JSON.stringify({ planName }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Plan erfolgreich aktiviert!', 'success');
      qc.invalidateQueries({ queryKey: ['organizer-dashboard'] });
      qc.invalidateQueries({ queryKey: ['venues'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const promoMutation = useMutation({
    mutationFn: ({ venueId, type }: { venueId: number; type: PromotionType }) =>
      apiFetch(`/api/v1/organizer/venues/${venueId}/promote`, {
        method: 'POST',
        body: JSON.stringify({ type }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Boost für 7 Tage aktiviert!', 'success');
      qc.invalidateQueries({ queryKey: ['organizer-dashboard'] });
      qc.invalidateQueries({ queryKey: ['venues'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data) {
    return <div className="h-96 rounded-3xl glass-card animate-pulse" />;
  }

  const plans: Array<{ id: SubscriptionPlan; title: string; badge?: string; features: string[] }> = [
    {
      id: 'basic',
      title: 'Basic',
      features: ['Club-Profil & Öffnungszeiten', 'Unbegrenzte Events', 'QR-Ticket-Scanner'],
    },
    {
      id: 'premium',
      title: 'Premium',
      badge: 'Beliebt',
      features: ['Alle Basic Features', 'Bevorzugtes Ranking', 'Echtzeit-Analytics & Staff-Verwaltung'],
    },
    {
      id: 'elite',
      title: 'Elite',
      badge: 'VIP',
      features: ['Alle Premium Features', 'Höchste Priorität im Feed', 'VIP Bottle & Promoter Suite'],
    },
  ];

  return (
    <div className="space-y-10">
      <div className="text-center max-w-2xl mx-auto">
        <span className="px-3 py-1 rounded-full bg-violet-500/15 text-violet-500 text-xs font-bold uppercase tracking-widest">
          Clubify Pro
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold mt-2">{t.organizer.plansTitle}</h1>
        <p className="text-sm sm:text-base text-zinc-500 mt-1">{t.organizer.plansSubtitle}</p>
      </div>

      {data.venues.map((venue) => (
        <section key={venue.id} className="space-y-5">
          <div className="flex items-center justify-between border-b border-black/10 dark:border-white/10 pb-3">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Crown className="w-6 h-6 text-violet-500" />
              {venue.name}
            </h2>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-violet-500/15 text-violet-500">
              {t.organizer.currentPlan}: {venue.currentPlan}
            </span>
          </div>

          {/* Subscription Plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((p) => {
              const active = venue.currentPlan === p.id;
              const priceCents = SUBSCRIPTION_PRICES_CENTS[p.id];
              return (
                <div
                  key={p.id}
                  className={`rounded-3xl p-6 flex flex-col justify-between gap-6 border transition-all ${
                    p.id === 'premium'
                      ? 'club-gradient text-white border-transparent shadow-2xl shadow-violet-500/25'
                      : active
                        ? 'glass-card border-violet-500 ring-2 ring-violet-500/40'
                        : 'glass-card'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xl font-bold">{p.title}</h3>
                      {p.badge && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-black/25 text-white">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-3xl font-black mb-5">
                      {priceCents === 0 ? t.common.free : formatEur(priceCents, locale)}
                      {priceCents > 0 && <span className="text-xs font-normal opacity-80"> /Monat</span>}
                    </div>
                    <ul className="space-y-2.5 text-sm">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={active || subMutation.isPending}
                    onClick={() => subMutation.mutate({ venueId: venue.id, planName: p.id })}
                    className={`w-full py-3 rounded-2xl font-bold text-sm transition-all ${
                      active
                        ? 'opacity-60 cursor-not-allowed bg-black/20'
                        : p.id === 'premium'
                          ? 'bg-white text-violet-700 hover:bg-zinc-100 shadow-lg'
                          : 'club-gradient text-white shadow-lg shadow-violet-500/20'
                    }`}
                  >
                    {active ? t.organizer.currentPlan : t.organizer.selectPlan}
                  </button>
                </div>
              );
            })}
          </div>

          {/* 7-Day Boosts */}
          <div className="glass-card rounded-3xl p-6 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Rocket className="w-4 h-4 text-pink-500" />
              {t.organizer.boostTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  {
                    type: 'top_list' as PromotionType,
                    title: t.organizer.topList,
                    desc: 'Pinnt deine Location ganz oben auf der Startseite inkl. Featured-Badge.',
                    icon: Sparkles,
                  },
                  {
                    type: 'map_highlight' as PromotionType,
                    title: t.organizer.mapHighlight,
                    desc: 'Pulsierender Glow-Marker auf der interaktiven Club-Karte.',
                    icon: MapPin,
                  },
                ] as const
              ).map((boost) => {
                const Icon = boost.icon;
                const isRunning = venue.activePromotions.some((pr) => pr.type === boost.type);
                return (
                  <div
                    key={boost.type}
                    className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold flex items-center gap-1.5">
                          <Icon className="w-4 h-4 text-pink-500" />
                          {boost.title}
                        </span>
                        <span className="font-black text-violet-500">
                          {formatEur(PROMOTION_PRICES_CENTS[boost.type], locale)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">{boost.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={promoMutation.isPending}
                      onClick={() => promoMutation.mutate({ venueId: venue.id, type: boost.type })}
                      className={`py-2.5 rounded-xl text-xs font-bold ${
                        isRunning
                          ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                          : 'bg-zinc-900 dark:bg-white text-white dark:text-black'
                      }`}
                    >
                      {isRunning ? '✓ Aktiv (+7 Tage verlängern)' : t.organizer.activateBoost}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}
