import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import {
  Search,
  MapPin,
  QrCode,
  Zap,
  Star,
  Clock,
  ArrowRight,
  Calendar,
  Activity,
  Music2,
  Wine,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Smartphone,
  List,
  Map as MapIcon,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, pickLocalized } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { CustomSelect } from '../components/ui/CustomSelect';

const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

const CITY_CENTERS: Record<string, { center: [number, number]; zoom: number }> = {
  Wien: { center: [16.3738, 48.2082], zoom: 12.1 },
  Graz: { center: [15.4395, 47.0707], zoom: 12.4 },
  Salzburg: { center: [13.055, 47.8095], zoom: 12.4 },
  Linz: { center: [14.2858, 48.3069], zoom: 12.4 },
  Innsbruck: { center: [11.4041, 47.2692], zoom: 12.4 },
  München: { center: [11.582, 48.1351], zoom: 11.9 },
  Zürich: { center: [8.5417, 47.3769], zoom: 12.2 },
  all: { center: [14.5, 47.7], zoom: 5.8 },
};

function DealCountdown({ expiresAt, label }: { expiresAt: string; label: string }) {
  const [mins, setMins] = useState(() =>
    Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000))
  );
  useEffect(() => {
    const id = setInterval(() => {
      setMins(Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 60_000)));
    }, 30_000);
    return () => clearInterval(id);
  }, [expiresAt]);

  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return (
      <span>
        {h}h {String(m).padStart(2, '0')}m
      </span>
    );
  }
  return (
    <span>
      {mins} {label}
    </span>
  );
}

export function HomePage() {
  const {
    user,
    toast,
    language,
    locale,
    theme,
    t,
    selectedCity,
    setSelectedCity,
    globalSearch: query,
    setGlobalSearch: setQuery,
  } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const hx = t.homeExp;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const city = selectedCity || 'all';
  const [discoverTab, setDiscoverTab] = useState<'clubs' | 'bars' | 'events'>('clubs');
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  const [mobileShowMap, setMobileShowMap] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);

  const { data: home, isLoading } = useQuery({
    queryKey: ['home-data'],
    queryFn: () => apiFetch<any>('/api/v1/public/home'),
  });

  const { data: flashData } = useQuery({
    queryKey: ['live-flash-deals'],
    queryFn: () => apiFetch<{ deals: any[] }>('/api/v1/social/flash-deals'),
  });

  const claimDealMutation = useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ booking: { id: number } }>(`/api/v1/social/flash-deals/${id}/claim`, { method: 'POST' }),
    onSuccess: (res) => {
      hapticNotification('success');
      toast(L('Flash-Deal gesichert! QR-Pass bereit.'), 'success');
      qc.invalidateQueries({ queryKey: ['live-flash-deals'] });
      navigate(`/tickets/${res.booking.id}`);
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const allVenues: any[] = home?.showcase || [];
  const upcomingEvents: any[] = home?.upcomingEvents || [];
  const deals: any[] = flashData?.deals || [];

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allVenues.filter((v) => {
      if (city !== 'all' && v.city !== city) return false;
      if (discoverTab === 'clubs' && v.kind !== 'club') return false;
      if (discoverTab === 'bars' && v.kind !== 'bar') return false;
      if (q) {
        return (
          v.name.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q) ||
          (v.address || '').toLowerCase().includes(q) ||
          (v.musicGenres || []).some((g: string) => g.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [allVenues, city, discoverTab, query]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return upcomingEvents.filter((ev) => {
      if (city !== 'all' && ev.venueCity !== city) return false;
      if (q) {
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.venueName || '').toLowerCase().includes(q) ||
          (ev.genre || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [upcomingEvents, city, query]);

  const mapVenues = useMemo(() => {
    const base = discoverTab === 'events' ? allVenues.filter((v) => city === 'all' || v.city === city) : filteredVenues;
    return base.filter((v) => typeof v.lat === 'number' && typeof v.lng === 'number');
  }, [discoverTab, allVenues, city, filteredVenues]);

  const selectedVenue = useMemo(
    () => mapVenues.find((v) => v.id === selectedVenueId) || mapVenues[0] || allVenues[0] || null,
    [mapVenues, selectedVenueId, allVenues]
  );

  const heroClub = allVenues.find((v) => v.kind === 'club') || allVenues[0] || null;
  const heroBar = allVenues.find((v) => v.kind === 'bar') || allVenues[1] || null;
  const heroBg =
    heroClub?.coverImageUrl ||
    'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1800&q=80';

  const geoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: mapVenues.map((v) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
        properties: {
          id: v.id,
          name: v.name,
          crowdLevel: v.crowdLevel || 'busy',
          selected: selectedVenue?.id === v.id ? 1 : 0,
        },
      })),
    }),
    [mapVenues, selectedVenue?.id]
  );

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const styleUrl =
      theme === 'dark'
        ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
        : 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: styleUrl,
      center: (CITY_CENTERS[city] || CITY_CENTERS.Wien).center,
      zoom: (CITY_CENTERS[city] || CITY_CENTERS.Wien).zoom,
      attributionControl: false,
    });
    mapRef.current = map;
    mapLoadedRef.current = false;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      mapLoadedRef.current = true;
      map.addSource('clubify-home-venues', {
        type: 'geojson',
        data: geoJson as any,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 42,
      });

      map.addLayer({
        id: 'home-clusters',
        type: 'circle',
        source: 'clubify-home-venues',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#8b5cf6',
          'circle-radius': ['step', ['get', 'point_count'], 16, 8, 21, 20, 26],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'home-cluster-count',
        type: 'symbol',
        source: 'clubify-home-venues',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-size': 12,
        },
        paint: { 'text-color': '#ffffff' },
      });

      map.addLayer({
        id: 'home-pins',
        type: 'circle',
        source: 'clubify-home-venues',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'selected'], 1], 10, 7.5],
          'circle-color': [
            'match',
            ['get', 'crowdLevel'],
            'chill', '#34d399',
            'busy', '#fbbf24',
            'packed', '#f97316',
            'full', '#f43f5e',
            '#8b5cf6',
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      });

      map.on('click', 'home-pins', (e) => {
        const id = Number(e.features?.[0]?.properties?.id);
        if (id) {
          hapticTap('light');
          setSelectedVenueId(id);
        }
      });

      map.on('mouseenter', 'home-pins', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'home-pins', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    const el = mapContainerRef.current;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.resize())
        : null;
    if (ro && el) ro.observe(el);

    return () => {
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    const src = map.getSource('clubify-home-venues') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(geoJson as any);
  }, [geoJson]);

  useEffect(() => {
    if (mobileShowMap) {
      setTimeout(() => mapRef.current?.resize(), 50);
    }
  }, [mobileShowMap]);

  useEffect(() => {
    const target = CITY_CENTERS[city] || CITY_CENTERS.all;
    mapRef.current?.flyTo({ center: target.center, zoom: target.zoom, duration: 650 });
  }, [city]);

  const handleCitySelect = (nextCity: string) => {
    hapticTap('light');
    setSelectedCity(nextCity === 'all' ? '' : nextCity);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap('light');
    const el = document.getElementById('live-discovery');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleClaim = (dealId: number) => {
    hapticTap('medium');
    if (!user) {
      navigate('/login');
      return;
    }
    claimDealMutation.mutate(dealId);
  };

  return (
    <div className="w-full overflow-x-hidden pb-20 lg:pb-0">
      {/* =====================================================================
          1. SEAMLESS EDGE-TO-EDGE FULL-BLEED NIGHTLIFE HERO (ZERO FLOATING BOX!)
             Melts smoothly across 100% of Mobile, Desktop & Ultrawide screens
         ===================================================================== */}
      <section className="relative w-full overflow-hidden bg-[#06060C] text-white">
        <img
          src={heroBg}
          alt="Clubify Nightlife Experience"
          className="absolute inset-0 w-full h-full object-cover opacity-40 scale-[1.03]"
        />
        {/* Seamless cinematic vignette: rich depth on sides + invisible fade into page bg at bottom */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,8,0.62) 0%, rgba(7,7,14,0.78) 58%, rgba(5,5,8,1) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 65% at 72% 45%, rgba(139,92,246,0.22) 0%, rgba(236,72,153,0.10) 40%, transparent 72%)',
          }}
        />

        <div className="relative z-10 max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-12 pt-20 pb-10 sm:pt-24 sm:pb-16 lg:pt-28 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left: Pitch + Clean Search Pill + Borderless Value Strip */}
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.08] border border-white/12 backdrop-blur-md text-[10px] sm:text-[11px] font-bold tracking-wider text-zinc-200">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">{hx.hero.eyebrow}</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-[1.9rem] sm:text-5xl lg:text-[3.5rem] xl:text-[4rem] font-bold font-display tracking-tight leading-[1.04]">
                  <span className="block text-white">{hx.hero.headline}</span>
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-violet-300 via-pink-300 to-amber-200">
                    {hx.hero.headlineAccent}
                  </span>
                </h1>
                <p className="text-xs sm:text-base lg:text-lg text-zinc-300/90 max-w-xl leading-relaxed">
                  {hx.hero.subline}
                </p>
              </div>

              {/* Compact Single-Row Search Pill */}
              <form
                onSubmit={handleSearchSubmit}
                className="rounded-full bg-white text-zinc-900 p-1 sm:p-1.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.65)] flex items-center gap-1 max-w-xl"
              >
                <div className="flex items-center gap-1 pl-2.5 sm:pl-3.5 pr-1 sm:pr-2 py-0.5 border-r border-zinc-200 shrink-0">
                  <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-600 shrink-0" />
                  <CustomSelect
                    value={city}
                    onChange={handleCitySelect}
                    ariaLabel="Stadt"
                    variant="ghost"
                    size="sm"
                    buttonClassName="!text-zinc-900 !px-1.5 !py-1"
                    options={Object.keys(CITY_CENTERS).map((c) => ({
                      value: c,
                      label: c === 'all' ? hx.hero.cityAll : c,
                    }))}
                  />
                </div>

                <div className="flex items-center gap-1.5 px-2 sm:px-3 flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0 hidden sm:block" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={hx.hero.searchPlaceholder}
                    className="w-full bg-transparent text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  aria-label={hx.hero.searchCta}
                  className="w-9 h-9 sm:w-auto sm:h-auto sm:px-6 sm:py-2.5 rounded-full bg-zinc-950 hover:bg-violet-600 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                >
                  <Search className="w-4 h-4 sm:hidden" />
                  <span className="hidden sm:inline">{hx.hero.searchCta}</span>
                </button>
              </form>

              {/* Mobile-Only Quick Action Pills — single-line, equal height, zero wrapping */}
              <div className="grid grid-cols-2 gap-2.5 lg:hidden pt-0.5">
                <Link
                  to="/map"
                  className="py-2.5 px-3 rounded-xl bg-white text-zinc-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                  <span className="truncate">{hx.discover.navMap}</span>
                </Link>
                <Link
                  to="/alliance"
                  className="py-2.5 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{hx.discover.navAlliance}</span>
                </Link>
              </div>

              {/* Clean 3-Benefit Strip — stacks cleanly on mobile (zero right-edge cut-off!) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 pt-3 border-t border-white/10">
                {[
                  { icon: MapPin, title: hx.hero.benefit1Title, sub: hx.hero.benefit1Sub, accent: 'text-violet-400' },
                  { icon: QrCode, title: hx.hero.benefit2Title, sub: hx.hero.benefit2Sub, accent: 'text-violet-300' },
                  { icon: Zap, title: hx.hero.benefit3Title, sub: hx.hero.benefit3Sub, accent: 'text-amber-400' },
                ].map((b) => {
                  const Icon = b.icon;
                  return (
                    <div key={b.title} className="flex items-start gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${b.accent}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white leading-tight">{b.title}</div>
                        <div className="text-[11px] text-zinc-400 leading-snug mt-0.5">{b.sub}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Floating iPhone App Preview (Desktop/Ultrawide ONLY) */}
            <div className="hidden lg:flex lg:col-span-5 justify-center items-center">
              <div className="relative w-full max-w-[360px]">
                <div className="pointer-events-none absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-violet-600/25 via-pink-500/15 to-transparent blur-2xl" />
                <div className="relative rounded-[2.25rem] bg-[#0E0E17]/95 backdrop-blur-xl border border-white/15 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9)] p-4 space-y-3">
                  {/* Phone Status Bar */}
                  <div className="flex items-center justify-between px-1.5 text-[10px] font-bold text-zinc-400">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {hx.hero.phoneBadge}
                    </span>
                    <span className="font-mono text-zinc-300">23:15</span>
                  </div>

                  {/* Featured Club Card */}
                  {heroClub && (
                    <Link
                      to={`/venues/${heroClub.slug}`}
                      className="block relative rounded-2xl overflow-hidden aspect-[16/10] bg-zinc-900 group"
                    >
                      {heroClub.coverImageUrl && (
                        <img
                          src={heroClub.coverImageUrl}
                          alt={heroClub.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md text-[10px] font-bold text-white inline-flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[heroClub.crowdLevel] || 'bg-amber-400'}`} />
                        {t.ui.crowd[(heroClub.crowdLevel as keyof typeof t.ui.crowd) || 'busy']}
                      </span>
                      <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-violet-300">{hx.hero.phoneLiveNow}</div>
                          <div className="font-bold text-sm text-white truncate">{heroClub.name}</div>
                        </div>
                        <span className="px-2 py-1 rounded-lg bg-white text-black text-[10px] font-black shrink-0">
                          {heroClub.waitMinutes > 0 ? `~${heroClub.waitMinutes}m` : hx.whereSection.noWait}
                        </span>
                      </div>
                    </Link>
                  )}

                  {/* Second Live Bar Row */}
                  {heroBar && (
                    <Link
                      to={`/venues/${heroBar.slug}`}
                      className="p-2.5 rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/8 flex items-center justify-between gap-2.5 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-900 shrink-0">
                          {heroBar.coverImageUrl && (
                            <img src={heroBar.coverImageUrl} alt={heroBar.name} className="w-full h-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{heroBar.name}</div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            {heroBar.city} · {t.ui.crowd[(heroBar.crowdLevel as keyof typeof t.ui.crowd) || 'busy']}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    </Link>
                  )}

                  {/* Instant QR Pass Advantage Card */}
                  <Link
                    to="/alliance"
                    className="p-3 rounded-2xl bg-gradient-to-r from-violet-600/30 to-pink-600/25 border border-violet-400/30 flex items-center justify-between gap-3 hover:border-violet-300/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Clubify Alliance
                      </div>
                      <div className="text-xs font-bold text-white mt-0.5 truncate">{hx.hero.phoneQrReady}</div>
                      <div className="text-[10px] text-zinc-300 truncate">{hx.hero.phoneFastLane}</div>
                    </div>
                    <span className="w-10 h-10 rounded-xl bg-white text-black flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </span>
                  </Link>

                  {/* Quick Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <Link
                      to="/map"
                      className="py-2 rounded-xl bg-white text-black text-[11px] font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {hx.hero.mapCta}
                    </Link>
                    <Link
                      to="/alliance"
                      className="py-2 rounded-xl bg-white/10 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 hover:bg-white/15"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-300" />
                      {hx.hero.allianceCta}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections Container */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-12 pt-6 sm:pt-10 space-y-10 sm:space-y-14 lg:space-y-16">

      {/* =====================================================================
          2. „WO IST HEUTE WAS LOS?“ — LIVE MAP + TOP 6 CARDS
             - Mobile: Clean List/Map switch + horizontal swipe cards (no 2800px vertical wall!)
             - Desktop/Ultrawide: Pixel-aligned 5:7 split (560px map === 2x3 cards height!)
         ===================================================================== */}
      <section id="live-discovery" className="space-y-4 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.2em] text-violet-500">
              {hx.whereSection.eyebrow}
            </div>
            <h2 className="text-xl sm:text-3xl font-bold font-display tracking-tight">
              {hx.whereSection.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 max-w-xl hidden sm:block">
              {hx.whereSection.subtitle}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 w-full md:w-auto">
            {/* 3 Simple Category Tabs — compact single-line fit on 360px Mobile! */}
            <div className="flex-1 md:flex-none grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-2xl bg-black/[0.05] dark:bg-white/[0.06] border border-black/8 dark:border-white/10 min-w-0">
              {(
                [
                  { id: 'clubs', shortLabel: hx.discover.tabClubs, fullLabel: hx.whereSection.tabClubs, icon: Music2 },
                  { id: 'bars', shortLabel: hx.discover.tabBars, fullLabel: hx.whereSection.tabBars, icon: Wine },
                  { id: 'events', shortLabel: hx.discover.tabEvents, fullLabel: hx.whereSection.tabEvents, icon: Calendar },
                ] as const
              ).map((tb) => {
                const Icon = tb.icon;
                const active = discoverTab === tb.id;
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setDiscoverTab(tb.id);
                    }}
                    className={`px-2 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="sm:hidden">{tb.shortLabel}</span>
                    <span className="hidden sm:inline">{tb.fullLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Mobile-Only Toggle between Swipe Cards & Live Map */}
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                setMobileShowMap((v) => !v);
              }}
              aria-label={mobileShowMap ? t.common.listView : t.common.mapView}
              className="xl:hidden px-2.5 sm:px-3 py-2 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#101018] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {mobileShowMap ? <List className="w-3.5 h-3.5 text-violet-400" /> : <MapIcon className="w-3.5 h-3.5 text-violet-400" />}
              <span className="hidden sm:inline">{mobileShowMap ? t.common.listView : t.common.mapView}</span>
            </button>
          </div>
        </div>

        {/* Clean Horizontal City Pills */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {Object.keys(CITY_CENTERS).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => handleCitySelect(c)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                city === c
                  ? 'bg-violet-600 border-violet-600 text-white shadow-md shadow-violet-600/25'
                  : 'bg-white dark:bg-[#101018] border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-violet-500/40'
              }`}
            >
              {c === 'all' ? hx.hero.cityAll : c}
            </button>
          ))}
        </div>

        {/* Split Discovery: Live Map (Left 5 on xl+, toggled on mobile) + Top 6 Cards (Right 7 on xl+, horizontal snap-rail on mobile!) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Interactive Live MapLibre Map */}
          <div
            className={`${
              mobileShowMap ? 'block' : 'hidden xl:block'
            } xl:col-span-5 relative rounded-3xl overflow-hidden border border-black/10 dark:border-white/12 bg-[#090A12] h-[360px] sm:h-[420px] xl:h-auto xl:min-h-[540px] shadow-lg`}
          >
            <div ref={mapContainerRef} className="w-full h-full min-h-[360px] xl:min-h-[540px]" />

            {/* Clean Top-Left Legend */}
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-bold text-white inline-flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> {t.ui.crowd.chill}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> {t.ui.crowd.busy}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> {t.ui.crowd.full}</span>
            </div>

            {/* Selected Location Floating Action Card */}
            {selectedVenue && (
              <div className="absolute bottom-3 left-3 right-3 p-3 rounded-2xl bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-xl border border-black/10 dark:border-white/15 shadow-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-900 shrink-0">
                    {selectedVenue.coverImageUrl && (
                      <img src={selectedVenue.coverImageUrl} alt={selectedVenue.name} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm truncate">{selectedVenue.name}</div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {selectedVenue.city} · {selectedVenue.address}
                    </div>
                    <div className="text-[11px] font-semibold flex items-center gap-1.5 mt-0.5">
                      <span className={`w-2 h-2 rounded-full ${CROWD_DOT[selectedVenue.crowdLevel] || 'bg-emerald-400'}`} />
                      <span>{t.ui.crowd[(selectedVenue.crowdLevel as keyof typeof t.ui.crowd) || 'busy']}</span>
                      <span className="text-zinc-500">
                        · {selectedVenue.waitMinutes > 0 ? `~${selectedVenue.waitMinutes}m` : hx.whereSection.noWait}
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  to={`/venues/${selectedVenue.slug}`}
                  className="shrink-0 px-3 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-black text-xs font-bold inline-flex items-center gap-1"
                >
                  {hx.whereSection.openDetails}
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>

          {/* Right: Top 6 Clean Cards (Mobile: Native Horizontal Swipe Carousel | Tablet/Desktop/Ultrawide: Crisp 2×3 Grid matching Map Height!) */}
          <div className={`${mobileShowMap ? 'hidden xl:flex' : 'flex'} xl:col-span-7 flex-col justify-between gap-4`}>
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-56 rounded-2xl bg-black/5 dark:bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : discoverTab === 'events' ? (
              filteredEvents.length === 0 ? (
                <div className="p-10 rounded-3xl border border-black/8 dark:border-white/8 text-center text-sm text-zinc-500">
                  {hx.whereSection.noResults}
                </div>
              ) : (
                <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 sm:pb-0">
                  {filteredEvents.slice(0, 6).map((ev) => {
                    const title = pickLocalized(ev.title, ev.translations, 'title', language);
                    return (
                      <Link
                        key={ev.id}
                        to={`/venues/${ev.venueSlug}/events/${ev.slug}`}
                        className="shrink-0 w-[265px] sm:w-auto snap-start group rounded-2xl bg-white dark:bg-[#101018] border border-black/8 dark:border-white/10 overflow-hidden hover:border-violet-500/40 transition-all flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                          {ev.coverImageUrl && (
                            <img
                              src={ev.coverImageUrl}
                              alt={title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          )}
                          <span className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg bg-black/80 text-white text-[10px] font-bold">
                            {new Date(ev.startTime).toLocaleDateString(locale, {
                              weekday: 'short',
                              day: '2-digit',
                              month: 'short',
                            })}
                          </span>
                        </div>
                        <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-sm line-clamp-1 group-hover:text-violet-500 transition-colors">
                              {title}
                            </h3>
                            <p className="text-xs text-zinc-500 truncate mt-0.5">
                              {ev.venueName} · {ev.venueCity}
                            </p>
                          </div>
                          <div className="flex items-center justify-between text-xs pt-1.5 border-t border-black/6 dark:border-white/8">
                            <span className="text-zinc-500 truncate">{ev.genre}</span>
                            <span className="font-bold shrink-0">
                              {ev.minPriceCents > 0
                                ? `${hx.whereSection.fromPrice} ${formatEur(ev.minPriceCents, locale)}`
                                : hx.whereSection.freeEntry}
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )
            ) : filteredVenues.length === 0 ? (
              <div className="p-10 rounded-3xl border border-black/8 dark:border-white/8 text-center text-sm text-zinc-500">
                {hx.whereSection.noResults}
              </div>
            ) : (
              <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 sm:pb-0">
                {filteredVenues.slice(0, 6).map((v) => {
                  const isSelected = selectedVenue?.id === v.id;
                  return (
                    <div
                      key={v.id}
                      onMouseEnter={() => setSelectedVenueId(v.id)}
                      className={`shrink-0 w-[265px] sm:w-auto snap-start group rounded-2xl bg-white dark:bg-[#101018] border overflow-hidden transition-all flex flex-col ${
                        isSelected
                          ? 'border-violet-500/60 shadow-lg shadow-violet-500/10'
                          : 'border-black/8 dark:border-white/10 hover:border-violet-500/35'
                      }`}
                    >
                      <Link to={`/venues/${v.slug}`} className="block relative aspect-[16/10] bg-zinc-900 overflow-hidden">
                        {v.coverImageUrl && (
                          <img
                            src={v.coverImageUrl}
                            alt={v.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 dark:bg-black/75 backdrop-blur-md text-[10px] font-bold text-zinc-900 dark:text-white inline-flex items-center gap-1">
                          <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
                          {t.ui.crowd[(v.crowdLevel as keyof typeof t.ui.crowd) || 'busy']}
                        </span>
                        {v.allianceActive && (
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/80 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5" /> Alliance
                          </span>
                        )}
                      </Link>
                      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Link to={`/venues/${v.slug}`} className="font-bold text-sm truncate hover:text-violet-500">
                              {v.name}
                            </Link>
                            {v.averageRating > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-xs font-bold shrink-0">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {v.averageRating.toFixed(1)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {v.city} · {v.address}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-black/6 dark:border-white/8">
                          <span className="text-zinc-500 font-medium">
                            {v.waitMinutes > 0 ? `~${v.waitMinutes}m` : hx.whereSection.noWait} · {'€'.repeat(Math.max(1, v.priceLevel || 2))}
                          </span>
                          <Link
                            to={`/venues/${v.slug}`}
                            className="font-bold text-violet-500 hover:underline inline-flex items-center gap-0.5"
                          >
                            {hx.whereSection.openDetails}
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-center sm:justify-end">
              <Link
                to={discoverTab === 'events' ? '/events' : discoverTab === 'bars' ? '/bars' : '/clubs'}
                className="w-full sm:w-auto px-5 py-2.5 rounded-full border border-black/12 dark:border-white/15 bg-white dark:bg-[#101018] hover:border-violet-500/50 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {hx.whereSection.exploreAll} ({allVenues.length})
                <ArrowRight className="w-3.5 h-3.5 text-violet-500" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          3. HEUTE ABEND — VISUAL PHOTO TICKET VOUCHERS (DIRECTLY BELOW LIVE MAP!)
         ===================================================================== */}
      {deals.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.22em] text-pink-400">
                {hx.tonightSection.eyebrow}
              </div>
              <h2 className="text-xl sm:text-3xl font-bold font-display tracking-tight">
                {hx.tonightSection.dealsTitle}
              </h2>
            </div>
            <Link
              to="/events"
              className="text-xs font-bold text-violet-400 hover:text-violet-300 inline-flex items-center gap-1 shrink-0"
            >
              {hx.tonightSection.viewAllEvents} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 md:pb-0">
            {deals.slice(0, 3).map((d, idx) => {
              const matchedVenue =
                allVenues.find((v) => v.id === d.venueId || v.name === d.venueName) ||
                allVenues[idx % Math.max(1, allVenues.length)];
              const remaining = d.remainingClaims ?? 12;
              const maxClaims = Math.max(remaining, d.maxClaims || 30);
              const pct = Math.min(100, Math.max(12, Math.round((remaining / maxClaims) * 100)));
              const discountText = d.discountLabel
                ? pickLocalized(d.discountLabel, d.translations, 'discountLabel', language)
                : 'DEAL';
              const dealTitle = pickLocalized(d.title, d.translations, 'title', language);

              return (
                <div
                  key={d.id}
                  className="shrink-0 w-[300px] md:w-auto snap-start group rounded-3xl overflow-hidden bg-white dark:bg-[#0C0C15] border border-black/10 dark:border-white/12 hover:border-pink-500/45 transition-all flex flex-col shadow-lg"
                >
                  {/* Top Photo Banner with Discount Pill & Clean Countdown */}
                  <div className="relative h-40 bg-zinc-900 overflow-hidden">
                    {matchedVenue?.coverImageUrl && (
                      <img
                        src={matchedVenue.coverImageUrl}
                        alt={d.venueName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C15] via-[#0C0C15]/45 to-black/25" />

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider shadow-lg">
                        {discountText}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-white text-[11px] font-mono font-bold inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-pink-400" />
                        <DealCountdown expiresAt={d.expiresAt} label={t.ui.home.minsLeft} />
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 text-white">
                      <div className="text-[11px] font-semibold text-zinc-300 truncate">
                        {d.venueName} · {d.venueCity}
                      </div>
                      <h3 className="font-bold text-base sm:text-lg leading-snug line-clamp-1 mt-0.5">
                        {dealTitle}
                      </h3>
                    </div>
                  </div>

                  {/* Perforated Ticket-Stub Divider */}
                  <div className="relative flex items-center px-4">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -ml-5.5 border-r border-black/10 dark:border-white/12 shrink-0" />
                    <div className="flex-1 border-t border-dashed border-black/15 dark:border-white/15 mx-2" />
                    <span className="w-3.5 h-3.5 rounded-full bg-[#F8F8FC] dark:bg-[#050508] -mr-5.5 border-l border-black/10 dark:border-white/12 shrink-0" />
                  </div>

                  {/* Ticket Bottom Stub: Availability Bar + Sleek Action Pill */}
                  <div className="p-4 pt-3 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                        <strong className="text-zinc-900 dark:text-white">{remaining}</strong> {t.ui.home.spotsLeft}
                      </div>
                      <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden max-w-[140px]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-500 to-violet-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={claimDealMutation.isPending}
                      onClick={() => handleClaim(d.id)}
                      className="shrink-0 px-4 py-2 rounded-full club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-violet-500/25 hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      {hx.tonightSection.claimDeal}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. „WARUM CLUBIFY?“ — VISUAL EXPERIENCE SHOWCASE (LIVE PREVIEWS, NOT GRAY TEXT BOXES!)
         ===================================================================== */}
      <section className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="max-w-2xl space-y-1">
            <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.22em] text-violet-400">
              {hx.valueSection.eyebrow}
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display tracking-tight">
              {hx.valueSection.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500">{hx.valueSection.subtitle}</p>
          </div>
          <Link
            to="/alliance"
            className="text-xs font-bold text-violet-400 hover:text-violet-300 inline-flex items-center gap-1.5 shrink-0"
          >
            {hx.hero.allianceCta} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* VISUAL CARD 1: LIVE RADAR & CROWD PULSE */}
          <Link
            to="/map"
            className="group relative rounded-3xl overflow-hidden bg-white dark:bg-[#0B0B13] border border-black/8 dark:border-white/10 hover:border-emerald-500/40 transition-all flex flex-col justify-between"
          >
            <div className="relative p-5 pb-4 bg-gradient-to-b from-emerald-500/[0.12] via-emerald-500/[0.03] to-transparent space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  {hx.valueSection.card1Tag}
                </span>
                <Activity className="w-4 h-4" />
              </div>

              {/* Live Visual Mini-Radar List */}
              <div className="space-y-2 pt-1">
                {[
                  {
                    name: heroClub?.name || 'Prater Dome',
                    dot: 'bg-orange-400',
                    label: t.ui.crowd.packed,
                    wait: '~15m',
                    pct: '84%',
                    bar: 'from-orange-400 to-rose-500',
                  },
                  {
                    name: heroBar?.name || 'Kleinod Cocktailbar',
                    dot: 'bg-amber-400',
                    label: t.ui.crowd.busy,
                    wait: '~5m',
                    pct: '62%',
                    bar: 'from-amber-400 to-orange-400',
                  },
                  {
                    name: allVenues[2]?.name || 'Volksgarten',
                    dot: 'bg-emerald-400',
                    label: t.ui.crowd.chill,
                    wait: hx.whereSection.noWait,
                    pct: '36%',
                    bar: 'from-emerald-400 to-cyan-400',
                  },
                ].map((row) => (
                  <div
                    key={row.name}
                    className="p-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-black/6 dark:border-white/[0.07] space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold truncate flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${row.dot}`} />
                        {row.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-zinc-400 shrink-0 ml-2">
                        {row.wait}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${row.bar}`} style={{ width: row.pct }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 pt-2 space-y-1.5">
              <h3 className="text-lg font-bold font-display group-hover:text-emerald-400 transition-colors">
                {hx.valueSection.card1Title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">{hx.valueSection.card1Body}</p>
            </div>
          </Link>

          {/* VISUAL CARD 2: INSTANT VIP QR TICKET & TABLE PASS */}
          <Link
            to="/events"
            className="group relative rounded-3xl overflow-hidden bg-white dark:bg-[#0B0B13] border border-black/8 dark:border-white/10 hover:border-violet-500/40 transition-all flex flex-col justify-between"
          >
            <div className="relative p-5 pb-4 bg-gradient-to-b from-violet-500/[0.14] via-pink-500/[0.04] to-transparent space-y-3">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-violet-400">
                <span>{hx.valueSection.card2Tag}</span>
                <QrCode className="w-4 h-4" />
              </div>

              {/* Tactile Mini VIP Boarding Pass Visual */}
              <div className="rounded-2xl bg-[#121122] border border-violet-400/25 p-3.5 text-white shadow-xl group-hover:-translate-y-0.5 transition-transform duration-300">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-white/15">
                  <div className="min-w-0">
                    <div className="text-[9px] font-black uppercase tracking-widest text-pink-300">
                      VIP FAST-LANE · QR PASS
                    </div>
                    <div className="font-bold text-sm truncate mt-0.5">{heroClub?.name || 'Prater Dome'}</div>
                    <div className="text-[10px] text-zinc-400">23:00 · 2 Guests · Table #14</div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white text-black flex items-center justify-center shrink-0 shadow">
                    <QrCode className="w-7 h-7" />
                  </div>
                </div>
                <div className="pt-2.5 flex items-center justify-between text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Apple &amp; Google Wallet
                  </span>
                  <span className="font-mono text-zinc-400">#CLB-2026</span>
                </div>
              </div>
            </div>

            <div className="p-5 pt-2 space-y-1.5">
              <h3 className="text-lg font-bold font-display group-hover:text-violet-400 transition-colors">
                {hx.valueSection.card2Title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">{hx.valueSection.card2Body}</p>
            </div>
          </Link>

          {/* VISUAL CARD 3: METALLIC CLUBIFY ALLIANCE BLACK CARD */}
          <Link
            to="/alliance"
            className="group relative rounded-3xl overflow-hidden bg-white dark:bg-[#0B0B13] border border-black/8 dark:border-white/10 hover:border-amber-400/40 transition-all flex flex-col justify-between"
          >
            <div className="relative p-5 pb-4 bg-gradient-to-b from-amber-500/[0.12] via-amber-500/[0.03] to-transparent space-y-3">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-amber-400">
                <span>{hx.valueSection.card3Tag}</span>
                <Zap className="w-4 h-4" />
              </div>

              {/* Metallic Black & Gold Alliance Membership Card Visual */}
              <div className="relative rounded-2xl overflow-hidden p-4 bg-gradient-to-br from-[#1C1915] via-[#0F0E13] to-[#241B10] border border-amber-400/35 text-white shadow-xl group-hover:-translate-y-0.5 transition-transform duration-300">
                <div
                  className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full opacity-35 blur-2xl"
                  style={{ background: 'radial-gradient(circle, #fbbf24 0%, transparent 70%)' }}
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-300 flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-amber-300" /> CLUBIFY ALLIANCE
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-[9px] font-black text-amber-200 uppercase">
                    50+ VENUES
                  </span>
                </div>
                <div className="relative z-10 mt-5 flex items-end justify-between">
                  <div>
                    <div className="text-xs font-bold text-amber-100">Free Entry · Fast-Lane · Drinks</div>
                    <div className="text-[10px] font-mono text-zinc-400 mt-0.5">WIEN · GRAZ · SALZBURG · MÜNCHEN · ZÜRICH</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 pt-2 space-y-1.5">
              <h3 className="text-lg font-bold font-display group-hover:text-amber-400 transition-colors">
                {hx.valueSection.card3Title}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-500 leading-relaxed">{hx.valueSection.card3Body}</p>
            </div>
          </Link>
        </div>
      </section>
      </div>

      {/* =====================================================================
          5. FULL-BLEED EDGE-TO-EDGE CLOSING CTA BAND (NO FLOATING BOX!)
         ===================================================================== */}
      <section className="relative w-full mt-14 overflow-hidden border-t border-black/8 dark:border-white/[0.08] bg-[#07070E] text-white">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(139,92,246,0.22) 0%, rgba(236,72,153,0.08) 45%, transparent 78%)',
          }}
        />
        <div className="relative z-10 max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-12 py-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-violet-300">
              <Smartphone className="w-3.5 h-3.5" />
              {hx.appBanner.eyebrow}
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display tracking-tight">
              {hx.appBanner.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{hx.appBanner.body}</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              to="/venues"
              className="px-6 py-3 rounded-full bg-white text-black text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4 text-violet-600" />
              {hx.appBanner.ctaExplore}
            </Link>
            <Link
              to="/apply"
              className="px-6 py-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              {hx.appBanner.ctaPartner}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
