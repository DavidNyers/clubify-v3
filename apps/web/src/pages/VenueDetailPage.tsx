import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Search } from 'lucide-react';
import type { VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';
import { ClubifyLoader } from '../components/ClubifyLogo';
import {
  BAR_MOSAIC_FALLBACKS,
  CLUB_MOSAIC_FALLBACKS,
  VenueDetailSheet,
  type VenueDetailResponse,
} from '../components/VenueDetailSheet';
import { UnifiedCityMap } from '../components/UnifiedCityMap';

const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

/**
 * Direct-link Venue Page (/venues/:slug, /clubs/:slug, /bars/:slug)
 * Uses the exact same 3-Pane Mobile-First Master-Detail components
 * (Left City Rail + Center VenueDetailSheet + Right UnifiedCityMap)
 * so deep links match the unified Discover experience 100%.
 */
export function VenueDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { t } = useApp();
  const [railSearch, setRailSearch] = useState('');

  const cachedVenueFallback = useMemo(() => {
    if (!slug) return null;
    const fromRail = (qc.getQueriesData<{ venues: VenueListItemDTO[] }>({ queryKey: ['venue-city-rail'] }) || [])
      .flatMap(([, d]) => d?.venues || [])
      .find((v) => v.slug === slug);
    if (fromRail) return fromRail;
    const fromDiscover = (qc.getQueriesData<{ venues: VenueListItemDTO[] }>({ queryKey: ['discover-venues'] }) || [])
      .flatMap(([, d]) => d?.venues || [])
      .find((v) => v.slug === slug);
    return fromDiscover || null;
  }, [qc, slug]);

  const { data: fetchedData, isLoading } = useQuery({
    queryKey: ['venue', slug],
    queryFn: () => apiFetch<VenueDetailResponse>(`/api/v1/venues/${slug}`),
    enabled: Boolean(slug),
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  const data = useMemo<VenueDetailResponse | undefined>(() => {
    if (fetchedData && fetchedData.venue.slug === slug) return fetchedData;
    if (cachedVenueFallback) {
      return {
        venue: cachedVenueFallback,
        bottlePackages: [],
        zones: [],
        tables: [],
        allianceBenefits: [],
        reviews: [],
        upcomingEvents: [],
      };
    }
    return fetchedData;
  }, [fetchedData, cachedVenueFallback, slug]);

  const { data: cityVenuesData } = useQuery({
    queryKey: ['venue-city-rail', data?.venue?.city],
    queryFn: () =>
      apiFetch<{ venues: VenueListItemDTO[] }>(
        `/api/v1/venues?city=${encodeURIComponent(data!.venue.city)}`,
      ),
    enabled: Boolean(data?.venue?.city),
  });

  const prefetchVenue = (venueSlug: string) => {
    qc.prefetchQuery({
      queryKey: ['venue', venueSlug],
      queryFn: () => apiFetch<VenueDetailResponse>(`/api/v1/venues/${venueSlug}`),
      staleTime: 60_000,
    });
  };

  const cityVenues = useMemo(() => cityVenuesData?.venues || [], [cityVenuesData?.venues]);
  const filteredRailVenues = useMemo(() => {
    const q = railSearch.trim().toLowerCase();
    if (!q) return cityVenues.slice(0, 24);
    return cityVenues.filter(
      (v) => v.name.toLowerCase().includes(q) || v.address.toLowerCase().includes(q),
    );
  }, [cityVenues, railSearch]);

  if (isLoading && !data) {
    return <ClubifyLoader label={t.common.loading} className="min-h-[60vh]" />;
  }

  if (!data || !slug) return null;

  const { venue } = data;
  const mapVenues = cityVenues.length > 0 ? cityVenues : [venue];

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] lg:flex lg:overflow-hidden bg-white dark:bg-[#07070D]">
      {/* Pane 1 (XL/Ultrawide · w-64): City Live Rail */}
      <aside className="hidden xl:flex xl:w-64 shrink-0 h-full flex-col border-r border-black/8 dark:border-white/[0.06] bg-white/50 dark:bg-[#09090D]/90">
        <div className="p-3.5 border-b border-black/8 dark:border-white/[0.06] space-y-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              navigate('/venues');
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-violet-600/15 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:text-violet-400 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeft className="w-3.5 h-3.5" />
              {t.nav.discover}
            </span>
            <span className="text-[10px] font-bold text-zinc-500">
              {venue.city} · {cityVenues.length}
            </span>
          </button>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={railSearch}
              onChange={(e) => setRailSearch(e.target.value)}
              placeholder={`${venue.city}…`}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] text-xs outline-none focus:border-violet-500/60"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredRailVenues.map((nv) => {
            const isCurrent = nv.id === venue.id;
            const nvWait = nv.waitMinutes > 0 ? `~${nv.waitMinutes}m` : t.homeExp.discover.noWaitShort;
            const thumb =
              nv.coverImageUrl && !nv.coverImageUrl.includes('1571266028243')
                ? nv.coverImageUrl
                : nv.kind === 'bar'
                  ? BAR_MOSAIC_FALLBACKS[0]
                  : CLUB_MOSAIC_FALLBACKS[0];

            return (
              <button
                key={nv.id}
                type="button"
                onMouseEnter={() => prefetchVenue(nv.slug)}
                onClick={() => {
                  hapticTap('light');
                  navigate(`/venues/${nv.slug}`);
                }}
                className={`w-full p-2 rounded-2xl flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-violet-600/15 border border-violet-500/40'
                    : 'border border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                }`}
              >
                <img
                  src={thumb}
                  alt={nv.name}
                  className="w-10 h-10 rounded-xl object-cover shrink-0 bg-zinc-900"
                />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-xs text-zinc-950 dark:text-white truncate">{nv.name}</div>
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 mt-0.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CROWD_DOT[nv.crowdLevel] || 'bg-emerald-400'}`} />
                    <span className="truncate">{nvWait}</span>
                    <span>·</span>
                    <span className="text-amber-400 font-semibold">
                      ★ {nv.averageRating > 0 ? nv.averageRating.toFixed(1) : '5.0'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Pane 2: Native Mobile-First App Sheet */}
      <div className="w-full lg:w-[490px] xl:w-[530px] shrink-0 lg:h-full lg:border-r border-black/8 dark:border-white/[0.08] pb-20 lg:pb-0">
        <VenueDetailSheet
          slug={slug}
          initialVenue={cachedVenueFallback || venue}
          showMobileInlineMap={true}
          onOpenFullMap={() => navigate(`/map?venue=${slug}`)}
        />
      </div>

      {/* Pane 3: Persistent Interactive Live City Map */}
      <div className="hidden lg:block flex-1 h-full relative">
        <UnifiedCityMap
          venues={mapVenues}
          activeVenueSlug={venue.slug}
          cityLabel={venue.city}
          onSelectVenue={(nextSlug) => navigate(`/venues/${nextSlug}`)}
        />
      </div>
    </div>
  );
}
