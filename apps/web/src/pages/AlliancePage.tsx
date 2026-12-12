import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  Zap,
  Check,
  MapPin,
  ShieldCheck,
  ArrowRight,
  Crown,
  History,
  QrCode,
  Sparkles,
} from 'lucide-react';
import {
  formatEur,
  localizeClubifyPhrase,
  type AllianceBenefitDTO,
  type AllianceTier,
  type AuthUser,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from '../components/ClubifyLogo';

interface AllianceOverviewResponse {
  tiers: Array<{
    id: Exclude<AllianceTier, 'none'>;
    name: string;
    priceCents: number;
    badge?: string;
    perks: string[];
  }>;
  partners: Array<{
    id: number;
    kind: 'club' | 'bar';
    name: string;
    slug: string;
    city: string;
    coverImageUrl: string | null;
    benefits: AllianceBenefitDTO[];
  }>;
  redemptions: Array<{
    id: number;
    venueName: string;
    pointsAwarded: number;
    redeemedAt: string;
  }>;
}

export function AlliancePage() {
  const { user, setUser, locale, language, toast, t, selectedCity: partnerCity, setSelectedCity: setPartnerCity } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['alliance-overview'],
    queryFn: () => apiFetch<AllianceOverviewResponse>('/api/v1/alliance/overview'),
  });

  const joinMutation = useMutation({
    mutationFn: (tier: Exclude<AllianceTier, 'none'>) =>
      apiFetch<{ user: AuthUser }>('/api/v1/alliance/join', {
        method: 'POST',
        body: JSON.stringify({ tier }),
      }),
    onSuccess: (res) => {
      setUser(res.user);
      hapticNotification('success');
      toast(`Clubify Alliance ${res.user.allianceTier.toUpperCase()} aktiviert!`, 'success');
      qc.invalidateQueries({ queryKey: ['alliance-overview'] });
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  const hasActivePass = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');
  const passToken = user ? `ALLIANCE:${user.id}` : '';

  const partnerCities = useMemo(() => {
    const set = new Set<string>();
    for (const p of data?.partners ?? []) {
      if (p.city) set.add(p.city);
    }
    return Array.from(set).sort((a, b) => {
      if (a === 'Wien') return -1;
      if (b === 'Wien') return 1;
      return a.localeCompare(b, locale);
    });
  }, [data?.partners, locale]);

  const filteredPartners = useMemo(() => {
    const list = data?.partners ?? [];
    if (!partnerCity) return list;
    const matched = list.filter((p) => p.city.toLowerCase() === partnerCity.toLowerCase());
    return matched.length > 0 ? matched : list;
  }, [data?.partners, partnerCity]);

  return (
    <div className="space-y-8 sm:space-y-10 pb-16 lg:pb-6 overflow-x-hidden">
      {/* 1. Compact Luxury Obsidian Hero + Realistic Digital Black Card */}
      <section className="relative overflow-hidden rounded-3xl border border-black/10 dark:border-white/[0.1] bg-[#0B0B12] p-5 sm:p-8 lg:p-10 text-white">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 70% at 85% 20%, rgba(139,92,246,0.18) 0%, rgba(245,158,11,0.06) 45%, transparent 72%)',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/25 text-amber-300 text-[11px] font-semibold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              {t.ui.alliance.badge}
            </span>

            <h1 className="text-2xl sm:text-4xl lg:text-[2.75rem] font-bold font-display leading-[1.08] tracking-tight">
              {t.ui.alliance.title1}{' '}
              <span className="text-violet-300">{t.ui.alliance.title2}</span>
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base max-w-xl leading-relaxed">
              {t.ui.alliance.subtitle}
            </p>

            {/* Compact 3 Metrics */}
            <div className="grid grid-cols-3 gap-2.5 max-w-md pt-1">
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-lg sm:text-xl font-bold text-white">{data?.partners.length ?? 0}+</div>
                <div className="text-[10px] sm:text-[11px] text-zinc-400 truncate">{t.ui.alliance.partners}</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-lg sm:text-xl font-bold text-amber-300">Fast-Lane</div>
                <div className="text-[10px] sm:text-[11px] text-zinc-400 truncate">{L('Einlass & Drinks')}</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08]">
                <div className="text-lg sm:text-xl font-bold text-violet-300">0 €</div>
                <div className="text-[10px] sm:text-[11px] text-zinc-400 truncate">{t.ui.alliance.commitment}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href="#tiers"
                className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                {t.ui.alliance.choosePlan}
              </a>
              <Link
                to="/venues?tab=club"
                className="px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.12] text-zinc-100 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                {t.ui.alliance.viewPartners}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right: Sleek Brushed-Metal Digital Pass Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-gradient-to-br from-[#171722] via-[#101018] to-[#09090F] border border-white/[0.14] p-5 sm:p-6 shadow-2xl space-y-4">
              {hasActivePass && user ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-amber-300">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      Clubify {user.allianceTier}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      {L('Aktiv')}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4 py-1">
                    <div className="p-3 rounded-xl bg-white shadow-lg shrink-0">
                      <QRCodeSVG value={passToken} size={136} />
                    </div>
                    <div className="space-y-1.5 text-center sm:text-left min-w-0">
                      <div className="font-display font-bold text-base text-white truncate">{user.name}</div>
                      <div className="text-[11px] font-mono text-zinc-400">{passToken}</div>
                      <div className="text-[11px] text-zinc-400">
                        {user.allianceExpiration
                          ? `${L('Gültig bis')} ${new Date(user.allianceExpiration).toLocaleDateString(locale)}`
                          : L('Unbegrenzt gültig')}
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-snug pt-1">
                        {L('Beim Einlass oder an der Bar vorzeigen — Staff scannt deinen Pass in 1 Sekunde.')}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      CLUBIFY ALLIANCE
                    </span>
                    <span className="text-[10px] uppercase tracking-widest text-zinc-500">Digital Pass</span>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-2">
                    <div className="space-y-1">
                      <div className="font-display font-bold text-lg text-white">
                        {t.ui.alliance.yourDigitalPass}
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed max-w-[230px]">
                        {t.ui.alliance.chooseBelow}
                      </p>
                    </div>
                    <div className="w-14 h-14 rounded-xl bg-white/[0.06] border border-white/[0.12] flex items-center justify-center shrink-0">
                      <QrCode className="w-7 h-7 text-zinc-200" />
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-400">
                    <span>iOS Wallet · Android · Web</span>
                    <span className="text-amber-300 font-semibold">{L('Sofort aktiv')}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Clean 3-Tier Comparison */}
      <section id="tiers" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-zinc-950 dark:text-white">
              {t.ui.alliance.chooseTitle}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{t.ui.alliance.chooseSub}</p>
          </div>
          <span className="text-xs text-zinc-500">{L('Monatlich kündbar · Keine Bindung')}</span>
        </div>

        {isLoading ? (
          <ClubifyLoader label={t.common.loading} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data?.tiers.map((tier) => {
              const isCurrent = hasActivePass && user?.allianceTier === tier.id;
              const isHighlighted = tier.id === 'premium';
              return (
                <div
                  key={tier.id}
                  className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 border transition-colors ${
                    isHighlighted
                      ? 'bg-white dark:bg-[#11111B] border-violet-500/45 shadow-lg shadow-violet-950/15'
                      : 'bg-white dark:bg-[#0E0E15] border-black/8 dark:border-white/[0.08]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold font-display text-zinc-950 dark:text-white">{tier.name}</h3>
                      {tier.badge && (
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            isHighlighted
                              ? 'bg-violet-600 text-white'
                              : 'bg-amber-400/15 text-amber-600 dark:text-amber-300'
                          }`}
                        >
                          {L(tier.badge)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold font-display text-zinc-950 dark:text-white">
                        {formatEur(tier.priceCents, locale)}
                      </span>
                      <span className="text-xs text-zinc-500">{t.ui.alliance.perMonth}</span>
                    </div>

                    <ul className="space-y-2 pt-2 border-t border-black/6 dark:border-white/[0.07]">
                      {tier.perks.map((perk, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-zinc-700 dark:text-zinc-300">
                          <Check className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                          <span>{L(perk)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || joinMutation.isPending}
                    onClick={() => {
                      hapticTap('medium');
                      if (!user) {
                        navigate('/login');
                        return;
                      }
                      joinMutation.mutate(tier.id);
                    }}
                    className={`w-full py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/25 cursor-default'
                        : isHighlighted
                          ? 'bg-violet-600 hover:bg-violet-500 text-white'
                          : 'bg-black/[0.05] dark:bg-white/[0.07] hover:bg-violet-600 hover:text-white text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {isCurrent
                      ? t.ui.alliance.activePlan
                      : joinMutation.isPending
                        ? t.common.loading
                        : hasActivePass
                          ? `${t.ui.alliance.switchTo} ${tier.name}`
                          : t.ui.alliance.activateNow}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Partner Venues & Real Benefits (Filterable by City!) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-zinc-950 dark:text-white">
              {t.ui.alliance.participatingTitle}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">{t.ui.alliance.participatingSub}</p>
          </div>
          <span className="text-xs font-semibold text-amber-500 dark:text-amber-300 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {t.ui.alliance.verifiedPartners}
          </span>
        </div>

        {/* City Pills */}
        {partnerCities.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {partnerCities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPartnerCity(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  partnerCity === c
                    ? 'bg-violet-600 text-white'
                    : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPartnerCity('')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                !partnerCity
                  ? 'bg-violet-600 text-white'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
              }`}
            >
              {t.homeExp.hero.cityAll}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPartners.slice(0, 12).map((partner) => (
            <Link
              key={partner.id}
              to={`/venues/${partner.slug}`}
              className="group rounded-2xl overflow-hidden bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] hover:border-violet-500/40 transition-colors flex flex-col"
            >
              <div className="relative h-32 bg-zinc-900 overflow-hidden">
                {partner.coverImageUrl ? (
                  <img
                    src={partner.coverImageUrl}
                    alt={partner.name}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full bg-zinc-900" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-sm text-white truncate">{partner.name}</div>
                    <div className="text-[11px] text-zinc-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-violet-400 shrink-0" />
                      {partner.city}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-semibold uppercase text-zinc-200 shrink-0">
                    {partner.kind}
                  </span>
                </div>
              </div>

              <div className="p-3.5 space-y-2 flex-1">
                {partner.benefits.length === 0 ? (
                  <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    {L('Exklusive Member-Vorteile & Fast-Lane vor Ort')}
                  </div>
                ) : (
                  partner.benefits.slice(0, 3).map((b) => (
                    <div key={b.id} className="flex items-start justify-between gap-2 text-xs">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5 fill-current" />
                        <span className="text-zinc-800 dark:text-zinc-200 font-medium truncate">
                          {L(b.name)}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-zinc-500 shrink-0">
                        Tier {b.requiredTier}+
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Redemption History (Active Members) */}
      {data && data.redemptions.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3">
          <h3 className="text-base font-bold font-display flex items-center gap-2">
            <History className="w-4 h-4 text-violet-400" />
            {L('Letzte Einlösungen')}
          </h3>
          <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
            {data.redemptions.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{r.venueName}</span>
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <span className="text-amber-500 dark:text-amber-300 font-semibold">+{r.pointsAwarded} Pkt</span>
                  <span>{new Date(r.redeemedAt).toLocaleDateString(locale)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
