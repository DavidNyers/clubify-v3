import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Star,
  Heart,
  Zap,
  Clock,
  Sparkles,
  MapPin,
  Music2,
  Wine,
  Calendar,
  Compass,
  RotateCcw,
  SlidersHorizontal,
  ArrowRight,
  X,
  LayoutGrid,
  List,
  Ticket,
  Navigation,
  Users,
  Disc3,
  Loader2,
  Map as MapIcon,
  Columns2,
} from 'lucide-react';
import {
  formatEur,
  GENRES,
  localizeClubifyPhrase,
  pickLocalized,
  type DayOfWeek,
  type EventDTO,
  type OpeningHours,
  type VenueListItemDTO,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { CITY_COORDS as APP_CITY_COORDS, KNOWN_CITIES, haversineKm, useApp } from '../lib/context';
import { hapticTap } from '../lib/native';
import { CustomSelect } from '../components/ui/CustomSelect';
import { ClubifyLoader } from '../components/ClubifyLogo';
import { VenueDetailSheet } from '../components/VenueDetailSheet';
import { EventDetailSheet } from '../components/EventDetailSheet';
import { ReserveModal } from '../components/ReserveModal';
import { UnifiedCityMap } from '../components/UnifiedCityMap';

export type DiscoverTab = 'all' | 'club' | 'bar' | 'events';

const CITY_COORDS: Record<string, { lat: number; lng: number }> = APP_CITY_COORDS;

function formatDistance(km: number | null, locale: string): string | null {
  if (km == null || !Number.isFinite(km)) return null;
  if (km < 1) return `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m`;
  if (km < 10) return `${km.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
  return `${Math.round(km)} km`;
}

function getTodayHours(openingHours: OpeningHours | undefined): string | null {
  if (!openingHours) return null;
  const dayMap: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const today = openingHours[dayMap[new Date().getDay()]];
  if (today?.open && today.startTime && today.endTime) {
    return `${today.startTime}–${today.endTime}`;
  }
  const fallback = openingHours.friday?.open
    ? openingHours.friday
    : openingHours.saturday?.open
      ? openingHours.saturday
      : Object.values(openingHours).find((d) => d?.open);
  if (fallback?.startTime && fallback?.endTime) {
    return `${fallback.startTime}–${fallback.endTime}`;
  }
  return null;
}

// Restrained semantic dot only for real-time door status
const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

const CROWD_BAR_COLOR: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

const CROWD_PCT: Record<string, string> = {
  chill: '28%',
  busy: '58%',
  packed: '84%',
  full: '100%',
};

// Verified atmospheric nightlife & lounge imagery (zero broken URLs)
const DIVERSE_CLUB_PHOTOS = [
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80',
];

const DIVERSE_BAR_PHOTOS = [
  'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1525268323446-0505b6fe7778?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1560624052-449f5ddf0c31?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1000&q=80',
];

const REPEATED_BULK_URLS = ['1566737236500', '1516450360452', '1571266028243', '1514933651103'];

function variedCover(url: string | null | undefined, kind: 'club' | 'bar' | 'event', id: number): string {
  const pool = kind === 'bar' ? DIVERSE_BAR_PHOTOS : DIVERSE_CLUB_PHOTOS;
  if (!url || url.includes('1571266028243')) {
    return pool[Math.abs(id * 5 + 1) % pool.length];
  }
  if (id > 10 && REPEATED_BULK_URLS.some((frag) => url.includes(frag))) {
    return pool[Math.abs(id * 5 + 3) % pool.length];
  }
  return url;
}

export function DiscoverPage({
  initialTab = 'all',
  initialMapMode = 'auto',
}: {
  initialTab?: DiscoverTab;
  initialMapMode?: 'auto' | 'map';
}) {
  const {
    user,
    language,
    locale,
    t,
    toast,
    selectedCity: city,
    setSelectedCity: selectCity,
    userCoords,
    locating,
    detectNearMe,
    globalSearch: search,
    setGlobalSearch: setSearch,
  } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const dc = t.homeExp.discover;
  const ws = t.homeExp.whereSection;
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setStageWidth(el.clientWidth));
    ro.observe(el);
    setStageWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const [tab, setTab] = useState<DiscoverTab>(() => {
    const qp = searchParams.get('tab');
    if (qp === 'all' || qp === 'club' || qp === 'bar' || qp === 'events') return qp;
    return initialTab;
  });

  useEffect(() => {
    const qp = searchParams.get('tab');
    if (qp === 'all' || qp === 'club' || qp === 'bar' || qp === 'events') {
      setTab(qp);
    } else {
      setTab(initialTab);
    }
  }, [initialTab, searchParams]);

  useEffect(() => {
    if (searchParams.get('focus') === '1') {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileSheet('search');
      }
      setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  }, [searchParams]);

  // URL ?city= deep-link overrides the global city once on mount
  useEffect(() => {
    const qpCity = searchParams.get('city');
    if (qpCity !== null && qpCity !== city) selectCity(qpCity);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filters & View State
  const [priceLevel, setPriceLevel] = useState('');
  const [openNow, setOpenNow] = useState(false);
  const [happyHour, setHappyHour] = useState(false);
  const [allianceOnly, setAllianceOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'popular' | 'distance' | 'wait' | 'rating'>('popular');
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [workspaceView, setWorkspaceView] = useState<'grid' | 'split' | 'map'>(() => {
    if (initialMapMode === 'map') return 'map';
    if (typeof window !== 'undefined' && window.innerWidth >= 1536) return 'split';
    return 'grid';
  });
  const [hoveredVenueSlug, setHoveredVenueSlug] = useState<string | null>(null);
  const [routeTargetSlug, setRouteTargetSlug] = useState<string | null>(null);
  const [routeRequestTick, setRouteRequestTick] = useState(0);
  const navReturnStateRef = useRef<{ view: 'grid' | 'split' | 'map'; venueSlug: string | null } | null>(null);

  const handleExitNavRoute = () => {
    setRouteTargetSlug(null);
    const prev = navReturnStateRef.current;
    navReturnStateRef.current = null;
    if (prev) {
      setWorkspaceView(prev.view);
      if (prev.venueSlug) {
        selectVenueInPlace(prev.venueSlug);
      }
    }
  };
  const [reserveVenue, setReserveVenue] = useState<VenueListItemDTO | null>(null);
  const activeVenueSlug = searchParams.get('venue');
  const activeEventKey = searchParams.get('event');
  const [renderedVenueSlug, setRenderedVenueSlug] = useState<string | null>(activeVenueSlug);
  const [renderedEventKey, setRenderedEventKey] = useState<string | null>(activeEventKey);
  const [sheetVisible, setSheetVisible] = useState<boolean>(Boolean(activeVenueSlug || activeEventKey));
  const dealsOnly = searchParams.get('deals') === '1';

  // Two-frame GPU mount/unmount so Venue & Event sheets glide smoothly BOTH IN and OUT at 60fps!
  useEffect(() => {
    const active = activeVenueSlug || activeEventKey;
    if (activeVenueSlug) setRenderedVenueSlug(activeVenueSlug);
    if (activeEventKey) setRenderedEventKey(activeEventKey);
    if (active) {
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => setSheetVisible(true));
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }
    setSheetVisible(false);
    const timer = window.setTimeout(() => {
      setRenderedVenueSlug(null);
      setRenderedEventKey(null);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [activeVenueSlug, activeEventKey]);

  // Close sheet on Escape key
  useEffect(() => {
    if (!activeVenueSlug && !activeEventKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('venue');
        nextParams.delete('event');
        setSearchParams(nextParams, { replace: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeVenueSlug, activeEventKey, searchParams, setSearchParams]);

  const clearDealsMode = () => {
    hapticTap('light');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('deals');
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    if (initialMapMode === 'map') {
      setWorkspaceView('map');
    }
  }, [initialMapMode]);
  const [eventFilter, setEventFilter] = useState('');
  const [genre, setGenre] = useState('');
  const [mobileSheet, setMobileSheet] = useState<'search' | 'filter' | null>(null);
  const [sheetDragY, setSheetDragY] = useState(0);
  const [sheetDragging, setSheetDragging] = useState(false);
  const sheetBodyRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ y: number; t: number; active: boolean } | null>(null);

  const closeMobileSheet = () => {
    setSheetDragging(false);
    setSheetDragY(0);
    dragStartRef.current = null;
    setMobileSheet(null);
  };

  const handleSheetTouchStart = (e: React.TouchEvent, fromHeader: boolean) => {
    const touch = e.touches[0];
    if (!touch) return;
    if (!fromHeader && (sheetBodyRef.current?.scrollTop ?? 0) > 2) {
      dragStartRef.current = null;
      return;
    }
    dragStartRef.current = { y: touch.clientY, t: Date.now(), active: fromHeader };
  };

  const handleSheetTouchMove = (e: React.TouchEvent) => {
    const st = dragStartRef.current;
    const touch = e.touches[0];
    if (!st || !touch) return;
    const dy = touch.clientY - st.y;
    if (!st.active) {
      if (dy > 8 && (sheetBodyRef.current?.scrollTop ?? 0) <= 2) {
        st.active = true;
        st.y = touch.clientY;
        st.t = Date.now();
      } else {
        return;
      }
    }
    if (dy > 0) {
      setSheetDragging(true);
      setSheetDragY(dy);
    } else {
      setSheetDragY(0);
    }
  };

  const handleSheetTouchEnd = () => {
    const st = dragStartRef.current;
    if (!st || !st.active) {
      dragStartRef.current = null;
      setSheetDragging(false);
      setSheetDragY(0);
      return;
    }
    const elapsed = Math.max(1, Date.now() - st.t);
    const velocity = sheetDragY / elapsed;
    setSheetDragging(false);
    dragStartRef.current = null;
    if (sheetDragY > 90 || (sheetDragY > 36 && velocity > 0.45)) {
      hapticTap('light');
      setSheetDragY(520);
      window.setTimeout(() => closeMobileSheet(), 180);
    } else {
      setSheetDragY(0);
    }
  };

  useEffect(() => {
    if (mobileSheet) {
      setSheetDragY(0);
      setSheetDragging(false);
    }
    if (mobileSheet === 'search') {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 70);
      return () => window.clearTimeout(id);
    }
  }, [mobileSheet]);

  const refCoords = useMemo(() => {
    if (userCoords) return userCoords;
    if (city && CITY_COORDS[city]) return { ...CITY_COORDS[city], isGps: false };
    return { ...CITY_COORDS.Wien, isGps: false };
  }, [userCoords, city]);

  const handleNearMe = () => {
    hapticTap('medium');
    detectNearMe(() => setSortBy('distance'));
  };

  const handleSortChange = (val: 'popular' | 'distance' | 'wait' | 'rating') => {
    setSortBy(val);
    if (val === 'distance' && !userCoords?.isGps) {
      detectNearMe();
    }
  };

  // Venues Query
  const venueQs = new URLSearchParams();
  if (tab === 'club' || tab === 'bar') venueQs.set('kind', tab);
  if (search.trim()) venueQs.set('search', search.trim());
  if (city) venueQs.set('city', city);
  if (priceLevel) venueQs.set('priceLevel', priceLevel);
  if (openNow) venueQs.set('openNow', 'true');
  if (happyHour) venueQs.set('happyHour', 'true');
  if (allianceOnly) venueQs.set('allianceOnly', 'true');
  if (favoritesOnly) venueQs.set('favoritesOnly', 'true');

  const { data: venuesData, isLoading: venuesLoading } = useQuery({
    queryKey: ['discover-venues', tab, search, city, priceLevel, openNow, happyHour, allianceOnly, favoritesOnly],
    queryFn: () =>
      apiFetch<{ venues: VenueListItemDTO[]; cities: string[] }>(`/api/v1/venues?${venueQs.toString()}`),
    enabled: tab !== 'events',
  });

  // Events Query
  const eventQs = new URLSearchParams();
  if (search.trim()) eventQs.set('search', search.trim());
  if (genre) eventQs.set('genre', genre);
  if (eventFilter) eventQs.set('filter', eventFilter);

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['discover-events', search, genre, eventFilter],
    queryFn: () => apiFetch<{ events: EventDTO[] }>(`/api/v1/events?${eventQs.toString()}`),
    enabled: tab === 'events' || tab === 'all',
  });

  const navigate = useNavigate();

  const prefetchVenue = (venueSlug: string) => {
    qc.prefetchQuery({
      queryKey: ['venue', venueSlug],
      queryFn: () => apiFetch(`/api/v1/venues/${venueSlug}`),
      staleTime: 60_000,
    });
  };

  const selectVenueInPlace = (venueSlug: string) => {
    hapticTap('light');
    prefetchVenue(venueSlug);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('event');
    nextParams.set('venue', venueSlug);
    setSearchParams(nextParams);
  };

  const prefetchEvent = (ev: EventDTO) => {
    if (!ev.venueSlug || !ev.slug) return;
    qc.prefetchQuery({
      queryKey: ['event', ev.venueSlug, ev.slug],
      queryFn: () => apiFetch(`/api/v1/events/${ev.venueSlug}/${ev.slug}`),
      staleTime: 60_000,
    });
  };

  const selectEventInPlace = (ev: EventDTO) => {
    if (!ev.venueSlug || !ev.slug) return;
    hapticTap('light');
    prefetchEvent(ev);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('venue');
    nextParams.set('event', `${ev.venueSlug}/${ev.slug}`);
    setSearchParams(nextParams);
  };

  const closeVenueSheet = () => {
    hapticTap('light');
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('venue');
    nextParams.delete('event');
    setSearchParams(nextParams, { replace: true });
  };

  const openVenue = (e: React.MouseEvent<HTMLElement>, venueSlug: string, _suffix = '') => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    selectVenueInPlace(venueSlug);
  };

  const openEvent = (e: React.MouseEvent<HTMLElement>, ev: EventDTO) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    selectEventInPlace(ev);
  };

  const favMutation = useMutation({
    mutationFn: (venueId: number) => apiFetch(`/api/v1/venues/${venueId}/favorite`, { method: 'POST' }),
    onSuccess: () => {
      hapticTap('medium');
      qc.invalidateQueries({ queryKey: ['discover-venues'] });
    },
    onError: () => toast(L('Bitte zuerst anmelden.'), 'error'),
  });

  const venueDistanceKm = (v: VenueListItemDTO): number | null => {
    if (v.lat == null || v.lng == null) return null;
    return haversineKm(refCoords.lat, refCoords.lng, v.lat, v.lng);
  };

  const eventDistanceKm = (e: EventDTO): number | null => {
    if (e.venueLat == null || e.venueLng == null) return null;
    return haversineKm(refCoords.lat, refCoords.lng, e.venueLat, e.venueLng);
  };

  const sortedVenues = useMemo(() => {
    let list = [...(venuesData?.venues ?? [])];
    if (dealsOnly) {
      list = list.filter((v) => v.allianceActive || v.happyHour?.enabled || v.isPromoted);
    }
    if (sortBy === 'distance') {
      return list.sort((a, b) => (venueDistanceKm(a) ?? 9999) - (venueDistanceKm(b) ?? 9999));
    }
    if (sortBy === 'wait') {
      return list.sort((a, b) => {
        if (a.isPromoted !== b.isPromoted) return a.isPromoted ? -1 : 1;
        return (a.waitMinutes ?? 0) - (b.waitMinutes ?? 0);
      });
    }
    if (sortBy === 'rating') {
      return list.sort((a, b) => {
        if (a.isPromoted !== b.isPromoted) return a.isPromoted ? -1 : 1;
        return (b.averageRating ?? 0) - (a.averageRating ?? 0);
      });
    }
    return list;
  }, [venuesData?.venues, sortBy, refCoords, dealsOnly]);

  const filteredEvents = useMemo(() => {
    let list = [...(eventsData?.events ?? [])];
    if (city) {
      list = list.filter((e) => (e.venueCity || '').toLowerCase() === city.toLowerCase());
    }
    if (sortBy === 'distance') {
      list.sort((a, b) => (eventDistanceKm(a) ?? 9999) - (eventDistanceKm(b) ?? 9999));
    }
    return list;
  }, [eventsData?.events, city, sortBy, refCoords]);

  const cities = useMemo(() => {
    const fromApi = venuesData?.cities ?? [];
    const base = fromApi.length > 0 ? fromApi : KNOWN_CITIES;
    return [...base].sort((a, b) => {
      if (a === city) return -1;
      if (b === city) return 1;
      if (a === 'Wien') return -1;
      if (b === 'Wien') return 1;
      return a.localeCompare(b, locale);
    });
  }, [venuesData?.cities, city, locale]);

  const clubsList = useMemo(() => sortedVenues.filter((v) => v.kind === 'club'), [sortedVenues]);
  const barsList = useMemo(() => sortedVenues.filter((v) => v.kind === 'bar'), [sortedVenues]);
  // Fair-Share Weighted Impression-Pacing + 5-Min Time-Bucket Rotation for Sponsored Venues
  const [sponsorSessionSeed] = useState(() => Math.floor(Math.random() * 1000));
  const promotedVenues = useMemo(() => {
    const list = sortedVenues.filter((v) => v.isPromoted);
    if (list.length <= 1) return list;

    let impressionMap: Record<string, number> = {};
    try {
      impressionMap = JSON.parse(localStorage.getItem('clubify_sponsor_impressions') || '{}');
    } catch {
      impressionMap = {};
    }

    const planWeight = (plan?: string) => (plan === 'enterprise' ? 3 : plan === 'pro' ? 2 : 1);
    const timeBucket = Math.floor(Date.now() / (5 * 60_000));

    return [...list].sort((a, b) => {
      const wA = planWeight(a.currentPlan);
      const wB = planWeight(b.currentPlan);
      // 1. Impression-Pacing: lowest (impressions / planWeight) goes first for strict fair share!
      const paceA = (impressionMap[String(a.id)] || 0) / wA;
      const paceB = (impressionMap[String(b.id)] || 0) / wB;
      if (Math.abs(paceA - paceB) > 0.25) return paceA - paceB;

      // 2. Gentle proximity boost when sorting by distance
      if (sortBy === 'distance') {
        const dA = venueDistanceKm(a) ?? 99;
        const dB = venueDistanceKm(b) ?? 99;
        if (Math.abs(dA - dB) > 0.8) return dA - dB;
      }

      // 3. Deterministic 5-minute + session fair rotation (zero alphabetical bias)
      const hashA = (a.id * 31 + timeBucket * 17 + sponsorSessionSeed) % 97;
      const hashB = (b.id * 31 + timeBucket * 17 + sponsorSessionSeed) % 97;
      return hashA - hashB;
    });
  }, [sortedVenues, sortBy, sponsorSessionSeed]);

  // Record 1 fair-share impression for the currently shown top sponsor(s) per view
  const lastTrackedSponsorKeyRef = useRef('');
  useEffect(() => {
    if (promotedVenues.length === 0) return;
    const isSplitOrMap = workspaceView !== 'grid';
    const maxSlots =
      typeof window !== 'undefined' && window.innerWidth >= 1536 && !isSplitOrMap
        ? 3
        : typeof window !== 'undefined' && window.innerWidth >= 1280
          ? 2
          : 1;
    const visible = promotedVenues.slice(0, maxSlots);
    const key = `${city}-${tab}-${sortBy}-${visible.map((v) => v.id).join(',')}`;
    if (lastTrackedSponsorKeyRef.current === key) return;
    lastTrackedSponsorKeyRef.current = key;
    try {
      const raw = JSON.parse(localStorage.getItem('clubify_sponsor_impressions') || '{}') as Record<string, number>;
      for (const v of visible) {
        raw[String(v.id)] = (raw[String(v.id)] || 0) + 1;
      }
      localStorage.setItem('clubify_sponsor_impressions', JSON.stringify(raw));
    } catch {
      // ignore storage errors
    }
  }, [promotedVenues, city, tab, sortBy, workspaceView]);
  const allianceCount = useMemo(() => sortedVenues.filter((v) => v.allianceActive).length, [sortedVenues]);
  const promotedEvents = useMemo(() => filteredEvents.filter((e) => e.featured), [filteredEvents]);
  const hasActiveAlliance = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');
  const allianceTarget = hasActiveAlliance ? '/profile?tab=alliance' : '/alliance';

  const eventDayGroups = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const tomorrowDate = new Date();
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowKey = tomorrowDate.toISOString().slice(0, 10);

    const groups = new Map<string, { key: string; label: string; subLabel: string; items: EventDTO[] }>();
    for (const ev of filteredEvents) {
      const dt = new Date(ev.startTime);
      const dayKey = dt.toISOString().slice(0, 10);
      if (!groups.has(dayKey)) {
        const formatted = dt.toLocaleDateString(locale, {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
        });
        const label =
          dayKey === todayKey
            ? dc.timelineToday
            : dayKey === tomorrowKey
              ? dc.timelineTomorrow
              : formatted;
        groups.set(dayKey, {
          key: dayKey,
          label,
          subLabel: dayKey === todayKey || dayKey === tomorrowKey ? formatted : '',
          items: [],
        });
      }
      groups.get(dayKey)!.items.push(ev);
    }
    return Array.from(groups.values());
  }, [filteredEvents, locale, dc.timelineToday, dc.timelineTomorrow]);

  const switchTab = (next: DiscoverTab) => {
    hapticTap('light');
    setTab(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', next);
    nextParams.delete('focus');
    setSearchParams(nextParams, { replace: true });
  };

  const activeFilterCount =
    (priceLevel ? 1 : 0) +
    (openNow ? 1 : 0) +
    (happyHour ? 1 : 0) +
    (allianceOnly ? 1 : 0) +
    (favoritesOnly ? 1 : 0) +
    (genre ? 1 : 0) +
    (eventFilter ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setPriceLevel('');
    setOpenNow(false);
    setHappyHour(false);
    setAllianceOnly(false);
    setFavoritesOnly(false);
    setGenre('');
    setEventFilter('');
    setSortBy('popular');
  };

  const totalCount = tab === 'events' ? filteredEvents.length : sortedVenues.length;
  const activeCityLabel = city ? L(city) : t.homeExp.hero.cityAll;

  // ── 1. Refined Editorial Promoted Spotlight Banner (60/30/10 Obsidian + Violet + Warm Gold) ──
  const isPartnerUser = Boolean(
    user && ['admin', 'club_owner', 'bar_owner', 'event_manager'].includes(user.role)
  );
  const partnerBoostUrl =
    user?.role === 'bar_owner'
      ? '/dashboard/bar-owner/alliance'
      : user?.role === 'admin'
        ? '/dashboard/admin'
        : '/dashboard/club-owner/alliance';

  const renderHappyHourPill = (hh: VenueListItemDTO['happyHour'], size: 'xs' | 'sm' = 'xs') => {
    if (!hh?.enabled) return null;
    const range = hh.startTime
      ? hh.endTime
        ? `${hh.startTime}–${hh.endTime}`
        : hh.startTime
      : '';
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md bg-amber-500/12 border border-amber-500/25 text-amber-600 dark:text-amber-300 font-medium ${
          size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-1.5 py-0.5 text-[10px]'
        }`}
      >
        <Sparkles className={`${size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5'} shrink-0`} />
        {dc.happyHour}
        {range ? ` · ${range}` : ''}
      </span>
    );
  };

  const renderPromotedVenueBanner = (v: VenueListItemDTO) => {
    const desc = pickLocalized(v.description, v.translations, 'description', language);
    const crowdLabel = t.ui.crowd[v.crowdLevel];
    const crowdPct = CROWD_PCT[v.crowdLevel] || '30%';
    const crowdBar = CROWD_BAR_COLOR[v.crowdLevel] || 'bg-emerald-400';
    const distLabel = formatDistance(venueDistanceKm(v), locale);
    const hours = getTodayHours(v.openingHours);
    const tags = (v.kind === 'bar' && v.drinkTypes.length > 0 ? v.drinkTypes : v.musicGenres).slice(0, 3);
    const hasHappyHour = Boolean(v.happyHour?.enabled);

    return (
      <div
        key={`promo-${v.id}`}
        data-venue-card={v.slug}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return;
          selectVenueInPlace(v.slug);
        }}
        onTouchStart={() => prefetchVenue(v.slug)}
        onMouseEnter={() => {
          prefetchVenue(v.slug);
          setHoveredVenueSlug(v.slug);
        }}
        onMouseLeave={() => setHoveredVenueSlug((cur) => (cur === v.slug ? null : cur))}
        className="group flex flex-col sm:flex-row rounded-2xl overflow-hidden bg-white dark:bg-[#0F0F16] border border-violet-500/25 hover:border-violet-400/50 shadow-sm shadow-violet-950/10 transition-colors select-none cursor-pointer"
      >
        {/* Clean Photo Left */}
        <Link
          to={`/venues/${v.slug}`}
          onClick={(e) => openVenue(e, v.slug)}
          className="relative sm:w-52 md:w-60 shrink-0 h-36 sm:h-auto overflow-hidden bg-zinc-900 block"
        >
          <img
            src={variedCover(v.coverImageUrl, v.kind, v.id)}
            alt={v.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <div className="absolute top-2.5 left-2.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-600/95 text-white text-[9px] font-bold uppercase tracking-widest shadow-sm">
              {dc.sponsoredBadge}
            </span>
          </div>
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-medium text-zinc-100">
              <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
              {crowdLabel}
            </span>
            {distLabel && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-medium text-zinc-200">
                <Navigation className="w-2.5 h-2.5 text-violet-400" />
                {distLabel}
              </span>
            )}
          </div>
        </Link>

        {/* Clean Structured Details Right */}
        <div className="flex-1 min-w-0 p-3 sm:p-4 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/venues/${v.slug}`}
                    onClick={(e) => openVenue(e, v.slug)}
                    className="font-display font-semibold text-base sm:text-[17px] text-zinc-950 dark:text-white group-hover:text-violet-400 transition-colors truncate"
                  >
                    {v.name}
                  </Link>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {v.averageRating > 0 ? v.averageRating.toFixed(1) : '5.0'}
                    {v.reviewCount > 0 && <span className="text-zinc-500 font-normal">({v.reviewCount})</span>}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {'€'.repeat(Math.max(1, Math.min(4, v.priceLevel || 2)))}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-violet-400/80 shrink-0" />
                    {v.address}, {v.city}
                  </span>
                  {hours && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
                      {hours}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label={dc.favorites}
                onClick={() => favMutation.mutate(v.id)}
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  v.isFavorite
                    ? 'bg-violet-600 text-white'
                    : 'bg-black/[0.04] dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400 hover:text-violet-400'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${v.isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>

            {desc && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 mt-1.5 leading-relaxed">
                {desc}
              </p>
            )}

            {/* Harmonious Metadata Chips */}
            <div className="flex items-center flex-wrap gap-1.5 mt-2">
              {tags.map((g) => (
                <span
                  key={g}
                  className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-300 text-[11px] font-medium"
                >
                  {g}
                </span>
              ))}
              <span className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 text-[11px]">
                {v.minAge}+
              </span>
              {v.dresscode && (
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 text-[11px]">
                  {v.dresscode}
                </span>
              )}
              {v.allianceActive && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/10 text-amber-600 dark:text-amber-300 text-[11px] font-medium">
                  <Zap className="w-2.5 h-2.5 fill-current" />
                  Alliance
                </span>
              )}
              {hasHappyHour && (
                <span className="hidden sm:inline-flex">{renderHappyHourPill(v.happyHour, 'sm')}</span>
              )}
            </div>
          </div>

          {/* Footer: Semantic Crowd Line + Clean Violet Primary CTA */}
          <div className="pt-2.5 border-t border-black/6 dark:border-white/[0.07] flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-14 sm:w-16 h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden shrink-0">
                <div className={`h-full rounded-full ${crowdBar}`} style={{ width: crowdPct }} />
              </div>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                {v.waitMinutes > 0 ? `~${v.waitMinutes} min` : dc.noWaitShort}
              </span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticTap('light');
                  setReserveVenue(v);
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                {t.venues.reserveTable}
              </button>
              <Link
                to={`/venues/${v.slug}`}
                onClick={(e) => openVenue(e, v.slug)}
                className="px-3 sm:px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1 transition-colors"
              >
                {dc.detailsBtn}
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── 2. Balanced Nightlife Info Card for Clubs & Bars ──
  const renderVenueInfoCard = (v: VenueListItemDTO) => {
    const desc = pickLocalized(v.description, v.translations, 'description', language);
    const crowdLabel = t.ui.crowd[v.crowdLevel];
    const crowdPct = CROWD_PCT[v.crowdLevel] || '30%';
    const crowdBar = CROWD_BAR_COLOR[v.crowdLevel] || 'bg-emerald-400';
    const distLabel = formatDistance(venueDistanceKm(v), locale);
    const hours = getTodayHours(v.openingHours);
    const tags = (v.kind === 'bar' && v.drinkTypes.length > 0 ? v.drinkTypes : v.musicGenres).slice(0, 2);
    const hasHappyHour = Boolean(v.happyHour?.enabled);

    return (
      <div
        key={v.id}
        data-venue-card={v.slug}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('button, a')) return;
          selectVenueInPlace(v.slug);
        }}
        onTouchStart={() => prefetchVenue(v.slug)}
        onMouseEnter={() => {
          prefetchVenue(v.slug);
          setHoveredVenueSlug(v.slug);
        }}
        onMouseLeave={() => setHoveredVenueSlug((cur) => (cur === v.slug ? null : cur))}
        className="group flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] hover:border-violet-500/35 transition-all duration-200 select-none cursor-pointer"
      >
        {/* Clean Uncluttered Photo Header (144px mobile / 160px desktop) */}
        <div className="relative h-36 sm:h-40 w-full overflow-hidden bg-zinc-900 shrink-0">
          <Link to={`/venues/${v.slug}`} onClick={(e) => openVenue(e, v.slug)} className="block w-full h-full">
            <img
              src={variedCover(v.coverImageUrl, v.kind, v.id)}
              alt={v.name}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          </Link>

          {/* Top-Left: Subtle Status + Optional Refined Violet Featured Label */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 max-w-[calc(100%-52px)]">
            {v.isPromoted && (
              <span className="px-2 py-0.5 rounded-md bg-violet-600/95 text-white text-[9px] font-bold uppercase tracking-widest shrink-0">
                {dc.sponsoredBadge}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-[10px] font-medium text-zinc-100 truncate">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
              <span className="truncate">{crowdLabel}</span>
            </span>
          </div>

          {/* Top-Right: Clean Favorite button */}
          <button
            type="button"
            aria-label={dc.favorites}
            onClick={() => favMutation.mutate(v.id)}
            className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
              v.isFavorite ? 'bg-violet-600 text-white' : 'bg-black/55 text-white/85 hover:bg-black/80 hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${v.isFavorite ? 'fill-current' : ''}`} />
          </button>

          {/* Bottom-Left: Minimal Distance */}
          {distLabel && (
            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md text-[10px] font-medium text-zinc-200">
              <Navigation className="w-2.5 h-2.5 text-violet-400" />
              {distLabel}
            </span>
          )}
        </div>

        {/* Clean Structured Info Body */}
        <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
          <div className="space-y-1.5 sm:space-y-2">
            {/* Title + Warm Gold Star + Price */}
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/venues/${v.slug}`}
                onClick={(e) => openVenue(e, v.slug)}
                className="font-display font-semibold text-[15px] leading-snug text-zinc-950 dark:text-white group-hover:text-violet-400 transition-colors line-clamp-1"
              >
                {v.name}
              </Link>
              <div className="flex items-center gap-2 shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-0.5 font-semibold text-zinc-800 dark:text-zinc-200">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {v.averageRating > 0 ? v.averageRating.toFixed(1) : '5.0'}
                </span>
                <span>{'€'.repeat(Math.max(1, Math.min(4, v.priceLevel || 2)))}</span>
              </div>
            </div>

            {/* Address, Hours & Alliance */}
            <div className="space-y-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="truncate">
                {v.address}, {v.city}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {hours && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 opacity-60 shrink-0" />
                    {hours}
                  </span>
                )}
                {v.upcomingEventsCount > 0 && (
                  <span>
                    · {v.upcomingEventsCount} {dc.eventsCount}
                  </span>
                )}
                {v.allianceActive && (
                  <span className="inline-flex items-center gap-0.5 text-amber-500 dark:text-amber-400 font-medium">
                    · <Zap className="w-2.5 h-2.5 fill-current" /> Alliance
                  </span>
                )}
              </div>
            </div>

            {/* 2-Line Description */}
            {desc && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                {desc}
              </p>
            )}

            {/* Harmonious Chips (Subtle Violet Genre + Neutral Facts) */}
            <div className="flex items-center flex-wrap gap-1 pt-0.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-300 text-[10px] font-medium"
                >
                  {tag}
                </span>
              ))}
              <span className="px-1.5 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.05] text-zinc-500 dark:text-zinc-400 text-[10px]">
                {v.minAge}+
              </span>
              {v.dresscode && (
                <span className="px-1.5 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.05] text-zinc-500 dark:text-zinc-400 text-[10px] truncate max-w-[110px]">
                  {v.dresscode}
                </span>
              )}
              {hasHappyHour && renderHappyHourPill(v.happyHour, 'xs')}
            </div>
          </div>

          {/* Bottom: Calm Semantic Crowd Bar + Refined Tinted Violet CTA */}
          <div className="pt-2.5 border-t border-black/6 dark:border-white/[0.07] space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="w-16 h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden shrink-0">
                  <div className={`h-full rounded-full ${crowdBar}`} style={{ width: crowdPct }} />
                </div>
                <span className="truncate">
                  {v.waitMinutes > 0 ? `~${v.waitMinutes} min` : dc.noWaitShort}
                </span>
              </div>
              {v.capacity && (
                <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 shrink-0">
                  <Users className="w-2.5 h-2.5" />
                  {v.capacity}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  hapticTap('light');
                  setReserveVenue(v);
                }}
                className="flex-1 py-1.5 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-center text-xs font-medium text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                {t.venues.reserveTable}
              </button>
              <Link
                to={`/venues/${v.slug}`}
                onClick={(e) => openVenue(e, v.slug)}
                className="flex-1 py-1.5 rounded-lg bg-violet-600/15 hover:bg-violet-600 border border-violet-500/25 hover:border-violet-500 text-violet-600 dark:text-violet-300 hover:text-white text-center text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
              >
                {dc.detailsBtn}
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── 3. Comparison List Row (Calm Monochrome) ──
  const renderVenueListRow = (v: VenueListItemDTO) => {
    const desc = pickLocalized(v.description, v.translations, 'description', language);
    const crowdLabel = t.ui.crowd[v.crowdLevel];
    const crowdPct = CROWD_PCT[v.crowdLevel] || '30%';
    const distLabel = formatDistance(venueDistanceKm(v), locale);
    const hours = getTodayHours(v.openingHours);
    const tags = (v.kind === 'bar' && v.drinkTypes.length > 0 ? v.drinkTypes : v.musicGenres).slice(0, 3);

    return (
      <div
        key={v.id}
        data-venue-card={v.slug}
        onTouchStart={() => prefetchVenue(v.slug)}
        onMouseEnter={() => {
          prefetchVenue(v.slug);
          setHoveredVenueSlug(v.slug);
        }}
        onMouseLeave={() => setHoveredVenueSlug((cur) => (cur === v.slug ? null : cur))}
        className={`group flex flex-col md:flex-row md:items-center gap-4 p-3 rounded-2xl border bg-white dark:bg-[#0E0E13] transition-colors ${
          v.isPromoted
            ? 'border-black/20 dark:border-white/[0.18]'
            : 'border-black/8 dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/[0.18]'
        }`}
      >
        <Link
          to={`/venues/${v.slug}`}
          onClick={(e) => openVenue(e, v.slug)}
          className="relative w-full md:w-44 h-32 md:h-28 rounded-xl overflow-hidden shrink-0 bg-zinc-900"
        >
          <img
            src={variedCover(v.coverImageUrl, v.kind, v.id)}
            alt={v.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          {v.isPromoted && (
            <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-white/95 text-zinc-950 text-[9px] font-bold uppercase tracking-widest">
              {dc.sponsoredBadge}
            </span>
          )}
          {distLabel && (
            <span className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/70 text-zinc-200 text-[10px] font-medium">
              {distLabel}
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              to={`/venues/${v.slug}`}
              className="font-display font-semibold text-base text-zinc-950 dark:text-white group-hover:opacity-80 transition-opacity"
            >
              {v.name}
            </Link>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <Star className="w-3 h-3 fill-zinc-400 text-zinc-400" />
              {v.averageRating > 0 ? v.averageRating.toFixed(1) : '5.0'}
            </span>
            {v.allianceActive && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 text-[10px] font-medium">
                <Zap className="w-2.5 h-2.5 opacity-70" />
                Alliance
              </span>
            )}
            <span className="text-xs text-zinc-500">
              {'€'.repeat(Math.max(1, Math.min(4, v.priceLevel || 2)))}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            <span>
              {v.address}, {v.city}
            </span>
            {hours && <span>· {hours}</span>}
            <span>· {v.minAge}+</span>
            {v.dresscode && <span>· {v.dresscode}</span>}
          </div>

          {desc && <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-1">{desc}</p>}

          <div className="flex items-center flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.05] dark:border-white/[0.06] text-zinc-600 dark:text-zinc-300 text-[10px] font-medium"
              >
                {tag}
              </span>
            ))}
            {renderHappyHourPill(v.happyHour, 'xs')}
          </div>
        </div>

        {/* Live Crowd Column */}
        <div className="md:w-36 shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800 dark:text-zinc-200">
              <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
              {crowdLabel}
            </span>
            <span className="text-[11px] text-zinc-500">
              {v.waitMinutes > 0 ? `~${v.waitMinutes}m` : dc.noWaitShort}
            </span>
          </div>
          <div className="h-1 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div className={`h-full rounded-full ${CROWD_BAR_COLOR[v.crowdLevel] || 'bg-emerald-400'}`} style={{ width: crowdPct }} />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label={dc.favorites}
            onClick={() => favMutation.mutate(v.id)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              v.isFavorite
                ? 'bg-zinc-900 dark:bg-white border-transparent text-white dark:text-zinc-950'
                : 'border-black/10 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${v.isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              setReserveVenue(v);
            }}
            className="px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/12 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer"
          >
            {dc.reserveTable}
          </button>
          <Link
            to={`/venues/${v.slug}`}
            className="px-3.5 py-1.5 rounded-lg bg-violet-600/15 hover:bg-violet-600 border border-violet-500/25 hover:border-violet-500 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:text-white inline-flex items-center gap-1 transition-colors"
          >
            {dc.detailsBtn}
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    );
  };

  // ── 4. Compact Editorial Promoted Event Card ──
  const renderPromotedEventCard = (e: EventDTO) => {
    const title = pickLocalized(e.title, e.translations, 'title', language);
    const desc = pickLocalized(e.description, e.translations, 'description', language);
    const startDt = new Date(e.startTime);
    const dateStr = startDt.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short' });
    const timeStr = startDt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    const distLabel = formatDistance(eventDistanceKm(e), locale);
    const remaining = Math.max(0, e.totalCapacity - e.totalSold);

    return (
      <Link
        key={`pe-${e.id}`}
        to={`/venues/${e.venueSlug}/events/${e.slug}`}
        onClick={(ev) => openEvent(ev, e)}
        onTouchStart={() => prefetchEvent(e)}
        onMouseEnter={() => prefetchEvent(e)}
        className="group flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0E0E13] border border-black/15 dark:border-white/[0.14] hover:border-black/30 dark:hover:border-white/25 transition-colors"
      >
        <div className="relative h-32 w-full overflow-hidden bg-zinc-900 shrink-0">
          <img
            src={variedCover(e.coverImageUrl, 'event', e.id)}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded-md bg-violet-600/95 text-white text-[9px] font-bold uppercase tracking-widest">
              {dc.sponsoredBadge}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-medium text-zinc-100">
              {dateStr} · {timeStr}
            </span>
          </div>
          {distLabel && (
            <span className="absolute bottom-2 left-2.5 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-medium text-zinc-200">
              {distLabel}
            </span>
          )}
          <span className="absolute bottom-2 right-2.5 px-2 py-0.5 rounded-md bg-white text-zinc-950 text-[11px] font-bold">
            {e.minPriceCents > 0 ? `${ws.fromPrice} ${formatEur(e.minPriceCents, locale)}` : ws.freeEntry}
          </span>
        </div>

        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-semibold text-[15px] leading-snug text-zinc-950 dark:text-white group-hover:opacity-80 transition-opacity line-clamp-1">
                {title}
              </h3>
              {e.genre && (
                <span className="px-2 py-0.5 rounded-md bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 text-[10px] font-medium shrink-0">
                  {e.genre}
                </span>
              )}
            </div>

            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{e.venueName}</span> · {e.venueCity}
            </div>

            {desc && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">{desc}</p>
            )}

            {e.lineup.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                <Disc3 className="w-3 h-3 opacity-60 shrink-0" />
                <span className="truncate">{e.lineup.slice(0, 3).join(', ')}</span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-black/6 dark:border-white/[0.07] flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
              <span>{e.minAge}+</span>
              {e.dresscode && <span>· {e.dresscode}</span>}
              {e.totalCapacity > 0 && (
                <span className={e.isSoldOut ? 'text-rose-400 font-medium' : 'text-zinc-400'}>
                  · {e.isSoldOut ? dc.soldOut : `${remaining} ${dc.ticketsLeft}`}
                </span>
              )}
            </div>
            <span className="text-zinc-900 dark:text-white font-semibold inline-flex items-center gap-1">
              {dc.ticketsBtn}
              <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </Link>
    );
  };

  // ── 5. Rich 2-Column Event Card (Calm Monochrome) ──
  const renderEventRichCard = (e: EventDTO) => {
    const title = pickLocalized(e.title, e.translations, 'title', language);
    const desc = pickLocalized(e.description, e.translations, 'description', language);
    const startDt = new Date(e.startTime);
    const timeStr = startDt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    const endStr = e.endTime
      ? new Date(e.endTime).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
      : null;
    const distLabel = formatDistance(eventDistanceKm(e), locale);
    const remaining = Math.max(0, e.totalCapacity - e.totalSold);

    return (
      <Link
        key={e.id}
        to={`/venues/${e.venueSlug}/events/${e.slug}`}
        onClick={(ev) => openEvent(ev, e)}
        onTouchStart={() => prefetchEvent(e)}
        onMouseEnter={() => prefetchEvent(e)}
        className={`group flex flex-col sm:flex-row rounded-2xl overflow-hidden border bg-white dark:bg-[#0E0E13] transition-colors ${
          e.featured
            ? 'border-black/20 dark:border-white/[0.16]'
            : 'border-black/8 dark:border-white/[0.08] hover:border-black/20 dark:hover:border-white/[0.2]'
        }`}
      >
        <div className="relative sm:w-44 shrink-0 h-36 sm:h-auto bg-zinc-900 overflow-hidden">
          <img
            src={variedCover(e.coverImageUrl, 'event', e.id)}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <div className="absolute top-2 left-2 flex items-center gap-1 flex-wrap">
            {e.featured && (
              <span className="px-1.5 py-0.5 rounded-md bg-violet-600/95 text-white text-[9px] font-bold uppercase tracking-widest">
                {dc.sponsoredBadge}
              </span>
            )}
            {e.genre && (
              <span className="px-1.5 py-0.5 rounded bg-black/70 text-zinc-200 text-[9px] font-medium uppercase">
                {e.genre}
              </span>
            )}
          </div>
          <div className="absolute bottom-2 left-2">
            <span className="inline-flex items-center gap-1 bg-black/70 px-2 py-0.5 rounded-md text-[11px] font-medium text-zinc-100">
              <Clock className="w-3 h-3 opacity-70" />
              {timeStr}
              {endStr ? `–${endStr}` : ''}
            </span>
          </div>
        </div>

        <div className="flex-1 min-w-0 p-3.5 flex flex-col justify-between gap-2">
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display font-semibold text-[15px] leading-snug text-zinc-950 dark:text-white group-hover:opacity-80 transition-opacity line-clamp-1">
                {title}
              </h3>
              {e.totalCapacity > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 ${
                    e.isSoldOut
                      ? 'bg-rose-500/15 text-rose-400'
                      : 'bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  {e.isSoldOut ? dc.soldOut : `${remaining} ${dc.ticketsLeft}`}
                </span>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="font-medium text-zinc-700 dark:text-zinc-200">{e.venueName}</span>
              <span className="truncate">
                · {e.venueAddress}, {e.venueCity}
              </span>
              {distLabel && <span className="text-zinc-600 dark:text-zinc-300">· {distLabel}</span>}
            </div>

            {desc && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">{desc}</p>
            )}

            {e.lineup.length > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                <Disc3 className="w-3 h-3 opacity-60 shrink-0" />
                <span className="truncate">{e.lineup.slice(0, 4).join(' · ')}</span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-black/6 dark:border-white/[0.07] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="px-1.5 py-0.5 rounded bg-black/[0.04] dark:bg-white/[0.05]">
                {e.minAge}+
              </span>
              {e.dresscode && (
                <span className="px-1.5 py-0.5 rounded bg-black/[0.04] dark:bg-white/[0.05] truncate max-w-[120px]">
                  {e.dresscode}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold shrink-0 group-hover:opacity-90 transition-opacity">
              <Ticket className="w-3.5 h-3.5" />
              {e.minPriceCents > 0 ? `${ws.fromPrice} ${formatEur(e.minPriceCents, locale)}` : ws.freeEntry}
            </span>
          </div>
        </div>
      </Link>
    );
  };

  // ── Filter Sidebar Content (Calm Architectural Monochrome) ──
  const filterSidebarContent = (
    <div className="space-y-5">
      {/* Category */}
      <div>
        <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
          {L('Typ')}
        </div>
        <div className="space-y-1">
          {(
            [
              { id: 'all' as DiscoverTab, label: dc.tabAll, icon: Compass },
              { id: 'club' as DiscoverTab, label: dc.tabClubs, icon: Music2 },
              { id: 'bar' as DiscoverTab, label: dc.tabBars, icon: Wine },
              { id: 'events' as DiscoverTab, label: dc.tabEvents, icon: Calendar },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  switchTab(item.id);
                  setMobileSheet(null);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location / Near Me + Cities */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
            {L('Standort & Stadt')}
          </span>
          {userCoords && (
            <span className="text-[10px] text-zinc-400">
              {userCoords.isGps ? dc.yourLocation : dc.cityCenter}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleNearMe}
          disabled={locating}
          className={`w-full mb-2.5 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
            sortBy === 'distance'
              ? 'bg-violet-600 text-white border-violet-500'
              : 'bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/25 hover:bg-violet-500/20'
          }`}
        >
          {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
          {locating ? dc.locating : dc.nearMe}
        </button>

        <div className="flex flex-wrap gap-1.5">
          {cities.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => selectCity(c)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                city === c
                  ? 'bg-violet-600 text-white font-semibold'
                  : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
          <button
            type="button"
            onClick={() => selectCity('')}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
              !city
                ? 'bg-violet-600 text-white font-semibold'
                : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-500 dark:text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10'
            }`}
          >
            {t.homeExp.hero.cityAll}
          </button>
        </div>
      </div>

      {/* Venue Filters — Clean Neutral Icons */}
      {tab !== 'events' ? (
        <>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
              {L('Filter')}
            </div>
            <div className="space-y-1">
              {[
                { active: openNow, toggle: () => setOpenNow((v) => !v), label: t.common.openNow, icon: Clock },
                { active: allianceOnly, toggle: () => setAllianceOnly((v) => !v), label: dc.allianceOnly, icon: Zap },
                { active: happyHour, toggle: () => setHappyHour((v) => !v), label: dc.happyHour, icon: Sparkles },
                { active: favoritesOnly, toggle: () => setFavoritesOnly((v) => !v), label: dc.favorites, icon: Heart },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <button
                    key={f.label}
                    type="button"
                    onClick={f.toggle}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      f.active
                        ? 'bg-black/[0.07] dark:bg-white/[0.1] text-zinc-950 dark:text-white border border-black/15 dark:border-white/15'
                        : 'text-zinc-600 dark:text-zinc-400 border border-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5 opacity-75" />
                      {f.label}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        f.active ? 'bg-zinc-950 dark:bg-white' : 'bg-zinc-400/30 dark:bg-white/15'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
              {L('Preislevel')}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[
                { val: '', label: dc.tabAll },
                { val: '1', label: '€' },
                { val: '2', label: '€€' },
                { val: '3', label: '€€€' },
                { val: '4', label: '€€€€' },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setPriceLevel(p.val)}
                  className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                    priceLevel === p.val
                      ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold'
                      : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-500 dark:text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
              {L('Events')}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { val: 'tonight', label: dc.tonight },
                { val: 'weekend', label: dc.weekend },
                { val: 'free', label: dc.freeOnly },
                { val: 'hot', label: dc.hotOnly },
              ].map((item) => (
                <button
                  key={item.val}
                  type="button"
                  onClick={() => setEventFilter((prev) => (prev === item.val ? '' : item.val))}
                  className={`px-2.5 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    eventFilter === item.val
                      ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 font-semibold'
                      : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-600 dark:text-zinc-400 hover:bg-black/10 dark:hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-2">
              {L('Genre')}
            </div>
            <CustomSelect
              value={genre}
              onChange={setGenre}
              options={[
                { value: '', label: dc.allGenres },
                ...GENRES.map((g) => ({ value: g, label: g })),
              ]}
            />
          </div>
        </>
      )}

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full py-2 rounded-xl border border-black/12 dark:border-white/12 text-zinc-600 dark:text-zinc-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {dc.resetFilters}
        </button>
      )}

      {/* Subtle Map & Contextual Alliance Pass Cards */}
      <div className="pt-3 border-t border-black/8 dark:border-white/[0.07] space-y-2.5">
        <button
          type="button"
          onClick={() => {
            hapticTap('light');
            setWorkspaceView((v) => (v === 'map' ? 'split' : 'map'));
            setMobileSheet(null);
          }}
          className={`w-full text-left block p-3 rounded-xl border transition-colors group cursor-pointer ${
            workspaceView === 'map'
              ? 'bg-violet-600/15 border-violet-500/45'
              : 'bg-black/[0.03] dark:bg-white/[0.03] border-black/8 dark:border-white/[0.08] hover:border-violet-500/40'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-900 dark:text-white">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-violet-400" />
              {dc.navMap}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">{ws.mapHint}</p>
        </button>

        <Link
          to={allianceTarget}
          className="block p-3 rounded-xl bg-[#0F0F16] border border-amber-400/20 hover:border-amber-400/45 transition-colors group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400 fill-current" />
              Clubify Alliance
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
            {hasActiveAlliance
              ? L('Dein VIP-Pass ist aktiv — QR-Code im Profil öffnen.')
              : `${L('Freier Eintritt & Drinks in')} ${allianceCount || '50+'} ${L('Partner-Locations')}${city ? ` · ${city}` : ''}.`}
          </p>
        </Link>
      </div>
    </div>
  );

  const sheetSlug = activeVenueSlug ? activeVenueSlug : activeEventKey ? null : renderedVenueSlug;
  const eventKey = activeEventKey ? activeEventKey : activeVenueSlug ? null : renderedEventKey;
  const [eventVenueSlug, eventSlugOnly] = (eventKey || '').split('/');
  const sheetOpen = Boolean(activeVenueSlug || activeEventKey) && sheetVisible;

  const activeVenueObj = useMemo(
    () =>
      sheetSlug
        ? (venuesData?.venues ?? []).find((v) => v.slug === sheetSlug) || null
        : null,
    [venuesData?.venues, sheetSlug],
  );

  const activeEventObj = useMemo(
    () =>
      eventVenueSlug && eventSlugOnly
        ? (eventsData?.events ?? []).find((e) => e.venueSlug === eventVenueSlug && e.slug === eventSlugOnly) || null
        : null,
    [eventsData?.events, eventVenueSlug, eventSlugOnly],
  );

  // Keep Map canvas 100% full-stage (absolute inset-0) -> ZERO WebGL resize stutter, ZERO clipped pins!
  const showDesktopMap = workspaceView === 'split' || workspaceView === 'map';
  const showDesktopCards = workspaceView !== 'map';
  const showMobileMap = workspaceView === 'map';
  const cardGridCols = showDesktopMap
    ? 'grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4';

  // Exact left inset of visible map area so pins & badge NEVER hide behind Cards or Detail Sheet!
  const mapLeftInsetPx = sheetOpen
    ? eventKey
      ? 640
      : 520
    : workspaceView === 'split' && stageWidth > 0
      ? Math.round(stageWidth * 0.6)
      : 0;

  return (
    <div
      className={`w-full flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)] lg:overflow-hidden ${
        showMobileMap
          ? 'h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] overflow-hidden'
          : 'min-h-[calc(100vh-4rem)]'
      }`}
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          PANE 1: PERSISTENT LEFT FILTER SIDEBAR (Never jumps, always anchored!)
         ═══════════════════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:block w-60 xl:w-64 shrink-0 border-r border-black/8 dark:border-white/[0.06] bg-white/50 dark:bg-[#09090D]/90 px-4 py-5 h-full overflow-y-auto z-20">
        {filterSidebarContent}
      </aside>

      {/* ═══════════════════════════════════════════════════════════════════════
          CENTER + RIGHT STAGE (Map sits full-stage behind; Cards & Sheet glide cleanly on top!)
         ═══════════════════════════════════════════════════════════════════════ */}
      <div
        ref={stageRef}
        className="relative flex-1 min-w-0 flex flex-col lg:block lg:h-full lg:overflow-hidden"
      >
      {/* ═══════════════════════════════════════════════════════════════════════
          PERSISTENT FULL-STAGE DESKTOP LIVE MAP (Zero resize stutter, exact padding!)
         ═══════════════════════════════════════════════════════════════════════ */}
      {showDesktopMap && (
        <div className="hidden lg:block absolute inset-0 z-0 bg-[#07070D]">
          <UnifiedCityMap
            venues={sortedVenues}
            events={tab === 'events' ? filteredEvents : []}
            activeVenueSlug={activeVenueSlug || routeTargetSlug || activeEventObj?.venueSlug || null}
            hoveredVenueSlug={hoveredVenueSlug}
            cityLabel={city || undefined}
            leftInsetPx={mapLeftInsetPx}
            autoRouteTick={routeRequestTick}
            onClearRoute={handleExitNavRoute}
            onSelectVenue={selectVenueInPlace}
            onSelectEvent={selectEventInPlace}
          />

          {/* Floating Top-Right Mode Toggle when in Full Map Mode OR when Detail Sheet is open in Split */}
          {(workspaceView === 'map' || sheetOpen) && (
            <div className="absolute top-3.5 right-3.5 z-10 inline-flex items-center p-1 rounded-full bg-zinc-950/88 backdrop-blur-xl border border-white/15 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  closeVenueSheet();
                  setWorkspaceView('grid');
                }}
                className="px-3 py-1 rounded-full text-[11px] font-semibold text-zinc-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <LayoutGrid className="w-3 h-3" />
                {dc.viewCards}
              </button>
              <button
                type="button"
                onClick={() => {
                  closeVenueSheet();
                  setWorkspaceView('split');
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  workspaceView === 'split' && !sheetOpen
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Columns2 className="w-3 h-3" />
                Split
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceView('map')}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  workspaceView === 'map' ? 'bg-violet-600 text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                <MapIcon className="w-3 h-3" />
                {dc.showMap}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          PANE 2B: DISCOVER CARDS & CONTROLS
          - In Split mode: clean left 60% overlay over Map; smoothly fades away when Sheet opens!
          - In Grid mode: full 100% width!
         ═══════════════════════════════════════════════════════════════════════ */}
      <div
        className={`relative z-10 bg-[#F8F8FC] dark:bg-[#050508] transform-gpu transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          showDesktopCards
            ? workspaceView === 'split'
              ? `lg:flex lg:flex-col lg:w-[60%] lg:h-full lg:overflow-y-auto lg:border-r lg:border-black/8 dark:lg:border-white/[0.07] ${
                  sheetOpen
                    ? 'lg:opacity-0 lg:-translate-x-5 lg:scale-[0.985] lg:pointer-events-none'
                    : 'lg:opacity-100 lg:translate-x-0 lg:scale-100'
                }`
              : 'lg:flex lg:flex-col lg:w-full lg:h-full lg:overflow-y-auto'
            : 'lg:hidden'
        } ${
          showMobileMap
            ? 'shrink-0 px-3.5 sm:px-6 pt-2.5 pb-2.5 border-b border-black/8 dark:border-white/[0.06] bg-white/95 dark:bg-[#07070D]/95'
            : 'flex-1 min-w-0 px-3.5 sm:px-6 xl:px-7 pt-3 sm:pt-5 pb-40 md:pb-24 lg:pb-8 space-y-4 sm:space-y-5 overflow-x-hidden'
        }`}
      >
        {/* Top Controls: Ultra-Slim Mobile Header (Thumb-Pill lives at bottom!) + Full Desktop Toolbar */}
        <div className="flex flex-col gap-2">
          {/* Desktop Toolbar (lg+) */}
          <div className="hidden lg:flex items-center justify-between gap-2">

            {/* Desktop Right Controls (Only lg+ so Tablet/Mobile never crushes the Search bar!) */}
            <div className="hidden lg:flex items-center justify-end gap-2 shrink-0 ml-auto">
              <button
                type="button"
                onClick={handleNearMe}
                disabled={locating}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  sortBy === 'distance'
                    ? 'bg-violet-600 text-white border-violet-500'
                    : 'bg-white dark:bg-[#111118] border-black/10 dark:border-white/[0.1] text-zinc-700 dark:text-zinc-200 hover:border-violet-500/40'
                }`}
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Navigation className={`w-3.5 h-3.5 ${sortBy === 'distance' ? 'text-white' : 'text-violet-400'}`} />
                )}
                <span>{dc.nearMe}</span>
              </button>

              <span className="text-xs text-zinc-500 whitespace-nowrap">
                <strong className="text-zinc-900 dark:text-zinc-200 font-semibold">{totalCount}</strong> {dc.results}
              </span>

              {/* Unified Desktop Workspace Switcher: Liste | Split | Karte */}
              <div className="hidden lg:inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setWorkspaceView('grid')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    workspaceView === 'grid'
                      ? 'bg-violet-600 text-white font-semibold'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  {dc.viewCards}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceView('split')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    workspaceView === 'split'
                      ? 'bg-violet-600 text-white font-semibold'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <Columns2 className="w-3 h-3" />
                  Split
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceView('map')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                    workspaceView === 'map'
                      ? 'bg-violet-600 text-white font-semibold'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <MapIcon className="w-3 h-3" />
                  {dc.showMap}
                </button>
              </div>

              {(tab === 'club' || tab === 'bar') && (
                <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                      viewMode === 'cards'
                        ? 'bg-violet-600 text-white font-semibold'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3 h-3" />
                    {dc.viewCards}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-violet-600 text-white font-semibold'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    <List className="w-3 h-3" />
                    {dc.viewList}
                  </button>
                </div>
              )}

              <div className="w-40 sm:w-44">
                <CustomSelect
                  value={sortBy}
                  onChange={(val) => handleSortChange(val as 'popular' | 'distance' | 'wait' | 'rating')}
                  size="sm"
                  variant="pill"
                  options={
                    tab === 'events'
                      ? [
                          { value: 'popular', label: dc.sortPopular },
                          { value: 'distance', label: dc.sortDistance },
                        ]
                      : [
                          { value: 'popular', label: dc.sortPopular },
                          { value: 'distance', label: dc.sortDistance },
                          { value: 'wait', label: dc.sortWait },
                          { value: 'rating', label: dc.sortRating },
                        ]
                  }
                />
              </div>
            </div>
          </div>

          {/* Mobile Row 1: Single Clean 4-Tab Segmented Pill Bar */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.07] lg:hidden">
            {(
              [
                { id: 'all' as DiscoverTab, label: dc.tabAll },
                { id: 'club' as DiscoverTab, label: dc.tabClubs },
                { id: 'bar' as DiscoverTab, label: dc.tabBars },
                { id: 'events' as DiscoverTab, label: dc.tabEvents },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`py-1.5 rounded-full text-xs font-semibold text-center transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Mobile Compact Status Row (Count + Active Search Chip + Sort — hidden in Map mode!) */}
          {!showMobileMap && (
            <div className="flex lg:hidden items-center justify-between gap-2 px-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-zinc-500 whitespace-nowrap">
                  <strong className="text-zinc-900 dark:text-zinc-200 font-semibold">{totalCount}</strong> {dc.results}
                </span>
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-600/15 border border-violet-500/35 text-violet-600 dark:text-violet-300 text-[11px] font-medium max-w-[140px] cursor-pointer"
                  >
                    <span className="truncate">“{search.trim()}”</span>
                    <X className="w-3 h-3 shrink-0" />
                  </button>
                )}
              </div>

              <div className="shrink-0">
                <CustomSelect
                  value={sortBy}
                  onChange={(val) => handleSortChange(val as 'popular' | 'distance' | 'wait' | 'rating')}
                  size="sm"
                  variant="ghost"
                  menuAlign="right"
                  buttonClassName="h-7 px-2 text-[11px] text-zinc-600 dark:text-zinc-300"
                  options={
                    tab === 'events'
                      ? [
                          { value: 'popular', label: dc.sortPopular },
                          { value: 'distance', label: dc.sortDistance },
                        ]
                      : [
                          { value: 'popular', label: dc.sortPopular },
                          { value: 'distance', label: dc.sortDistance },
                          { value: 'wait', label: dc.sortWait },
                          { value: 'rating', label: dc.sortRating },
                        ]
                  }
                />
              </div>
            </div>
          )}
        </div>

        {/* Hide Cards List completely on Mobile/Tablet when Map Mode is active (Zero Bleed!) */}
        <div className={showMobileMap ? 'hidden lg:block space-y-5' : 'space-y-5'}>
        {/* Active Deals & VIP Filter Banner (from top nav "Deals & VIP") */}
        {dealsOnly && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-amber-400/[0.08] border border-amber-400/25">
            <div className="flex items-center gap-2.5 min-w-0 text-xs">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold text-amber-600 dark:text-amber-300">{L('Deals & VIP')}</span>
              <span className="text-zinc-600 dark:text-zinc-300 truncate">
                · {L('Happy Hour & Alliance VIP')} ({sortedVenues.length})
              </span>
            </div>
            <button
              type="button"
              onClick={clearDealsMode}
              className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/[0.07] hover:bg-black/10 dark:hover:bg-white/15 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        {/* Compact Contextual Alliance Strip (shown subtly on Mobile/Tablet & Discovery without taking Nav space) */}
        {tab !== 'events' && allianceCount > 0 && (
          <Link
            to={allianceTarget}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0F0F16] border border-amber-400/20 hover:border-amber-400/45 transition-colors group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-amber-400/12 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </span>
              <div className="min-w-0 text-xs">
                <span className="font-semibold text-zinc-900 dark:text-white">Clubify Alliance</span>
                <span className="text-zinc-500 dark:text-zinc-400">
                  {' · '}
                  {hasActiveAlliance
                    ? L('VIP-Pass aktiv — QR-Code vorzeigen')
                    : `${L('Freier Eintritt & Welcome-Drinks in')} ${allianceCount} ${L('Locations in')} ${activeCityLabel}`}
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-violet-500 dark:text-violet-300 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              {hasActiveAlliance ? L('Pass') : L('Vorteile')}
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </Link>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 1: ALLE — Calm Local Overview
           ═══════════════════════════════════════════════════════════════════════ */}
        {tab === 'all' && (
          <div className="space-y-7">
            {venuesLoading ? (
              <ClubifyLoader label={t.common.loading} className="min-h-[40vh]" />
            ) : sortedVenues.length === 0 && filteredEvents.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-black/8 dark:border-white/[0.08] space-y-3">
                <p className="text-sm text-zinc-500">{dc.noResults}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  {dc.resetFilters}
                </button>
              </div>
            ) : (
              <>
                {promotedVenues.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display font-semibold text-xs uppercase tracking-widest text-violet-400 truncate">
                        {dc.promotedSpotlight} · {activeCityLabel}
                      </h2>
                      {isPartnerUser && (
                        <Link
                          to={partnerBoostUrl}
                          className="text-[11px] font-medium text-zinc-500 hover:text-violet-400 transition-colors shrink-0 whitespace-nowrap"
                        >
                          {dc.promoteYourVenue} →
                        </Link>
                      )}
                    </div>
                    <div
                      className={`grid gap-3.5 ${
                        promotedVenues.length === 1
                          ? 'grid-cols-1'
                          : showDesktopMap
                            ? 'grid-cols-1 2xl:grid-cols-2'
                            : 'grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3'
                      }`}
                    >
                      {promotedVenues.slice(0, showDesktopMap ? 2 : 3).map((v, idx) => (
                        <div
                          key={v.id}
                          className={
                            idx === 0
                              ? ''
                              : idx === 1
                                ? showDesktopMap
                                  ? 'hidden 2xl:block'
                                  : 'hidden xl:block'
                                : 'hidden 2xl:block'
                          }
                        >
                          {renderPromotedVenueBanner(v)}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {sortBy === 'distance' ? (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-center gap-2">
                        <Navigation className="w-4 h-4 text-violet-400" />
                        {dc.sortDistance} · {activeCityLabel}
                        <span className="text-xs font-normal text-zinc-500">({sortedVenues.length})</span>
                      </h2>
                      {!userCoords?.isGps && (
                        <button
                          type="button"
                          onClick={handleNearMe}
                          className="text-xs font-semibold text-violet-400 hover:text-violet-300 cursor-pointer"
                        >
                          GPS →
                        </button>
                      )}
                    </div>
                    <div className={`grid ${cardGridCols} gap-4`}>
                      {sortedVenues.slice(0, 24).map((v) => renderVenueInfoCard(v))}
                    </div>
                  </section>
                ) : (
                  <>
                    {clubsList.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-baseline gap-2">
                            {dc.tabClubs} · {activeCityLabel}
                            <span className="text-xs font-normal text-zinc-500">({clubsList.length})</span>
                          </h2>
                          <button
                            type="button"
                            onClick={() => switchTab('club')}
                            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            {dc.allClubsLink} →
                          </button>
                        </div>
                        <div className={`grid ${cardGridCols} gap-4`}>
                          {clubsList.slice(0, showDesktopMap ? 6 : 4).map((v) => renderVenueInfoCard(v))}
                        </div>
                      </section>
                    )}

                    {barsList.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-baseline gap-2">
                            {dc.tabBars} · {activeCityLabel}
                            <span className="text-xs font-normal text-zinc-500">({barsList.length})</span>
                          </h2>
                          <button
                            type="button"
                            onClick={() => switchTab('bar')}
                            className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            {dc.allBarsLink} →
                          </button>
                        </div>
                        <div className={`grid ${cardGridCols} gap-4`}>
                          {barsList.slice(0, showDesktopMap ? 6 : 4).map((v) => renderVenueInfoCard(v))}
                        </div>
                      </section>
                    )}
                  </>
                )}

                {filteredEvents.length > 0 && (
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-baseline gap-2">
                        {dc.tabEvents} · {activeCityLabel}
                        <span className="text-xs font-normal text-zinc-500">({filteredEvents.length})</span>
                      </h2>
                      <button
                        type="button"
                        onClick={() => switchTab('events')}
                        className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        {t.homeExp.tonightSection.viewAllEvents} →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                      {filteredEvents.slice(0, 4).map((e) => renderEventRichCard(e))}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 2 & 3: CLUBS & BARS
           ═══════════════════════════════════════════════════════════════════════ */}
        {(tab === 'club' || tab === 'bar') && (
          <div className="space-y-6">
            {venuesLoading ? (
              <ClubifyLoader label={t.common.loading} className="min-h-[40vh]" />
            ) : sortedVenues.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-black/8 dark:border-white/[0.08] space-y-3">
                <p className="text-sm text-zinc-500">{dc.noResults}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  {dc.resetFilters}
                </button>
              </div>
            ) : (
              <>
                {promotedVenues.length > 0 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display font-semibold text-xs uppercase tracking-widest text-violet-400 truncate">
                        {dc.promotedSpotlight} · {activeCityLabel}
                      </h2>
                      {isPartnerUser && (
                        <Link
                          to={partnerBoostUrl}
                          className="text-[11px] font-medium text-zinc-500 hover:text-violet-400 transition-colors shrink-0 whitespace-nowrap"
                        >
                          {dc.promoteYourVenue} →
                        </Link>
                      )}
                    </div>
                    <div
                      className={`grid gap-3.5 ${
                        promotedVenues.length === 1
                          ? 'grid-cols-1'
                          : showDesktopMap
                            ? 'grid-cols-1 2xl:grid-cols-2'
                            : 'grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3'
                      }`}
                    >
                      {promotedVenues.slice(0, showDesktopMap ? 2 : 3).map((v, idx) => (
                        <div
                          key={v.id}
                          className={
                            idx === 0
                              ? ''
                              : idx === 1
                                ? showDesktopMap
                                  ? 'hidden 2xl:block'
                                  : 'hidden xl:block'
                                : 'hidden 2xl:block'
                          }
                        >
                          {renderPromotedVenueBanner(v)}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-baseline gap-2">
                      {tab === 'club' ? dc.tabClubs : dc.tabBars} · {activeCityLabel}
                      <span className="text-xs font-normal text-zinc-500">({sortedVenues.length})</span>
                    </h2>
                    {sortBy === 'distance' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400">
                        <Navigation className="w-3 h-3" />
                        {dc.sortDistance}
                      </span>
                    )}
                  </div>

                  {viewMode === 'list' ? (
                    <div className="space-y-2.5">{sortedVenues.map((v) => renderVenueListRow(v))}</div>
                  ) : (
                    <div className={`grid ${cardGridCols} gap-4`}>
                      {sortedVenues.map((v) => renderVenueInfoCard(v))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════════
            TAB 4: EVENTS
           ═══════════════════════════════════════════════════════════════════════ */}
        {tab === 'events' && (
          <div className="space-y-6">
            {eventsLoading ? (
              <ClubifyLoader label={t.common.loading} className="min-h-[40vh]" />
            ) : filteredEvents.length === 0 ? (
              <div className="py-16 text-center rounded-2xl border border-black/8 dark:border-white/[0.08] space-y-3">
                <p className="text-sm text-zinc-500">{dc.noResults}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-full bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                >
                  {dc.resetFilters}
                </button>
              </div>
            ) : (
              <>
                {promotedEvents.length > 0 && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display font-semibold text-xs uppercase tracking-widest text-violet-400 truncate">
                        {dc.promotedEventsTitle} · {activeCityLabel}
                      </h2>
                      <Link
                        to="/dashboard/event-manager/events"
                        className="text-[11px] font-medium text-zinc-500 hover:text-violet-400 transition-colors shrink-0 whitespace-nowrap"
                      >
                        {dc.promoteYourVenue} →
                      </Link>
                    </div>
                    <div
                      className={`grid gap-3.5 ${
                        promotedEvents.length <= 2
                          ? 'grid-cols-1 md:grid-cols-2'
                          : 'grid-cols-1 md:grid-cols-2 2xl:grid-cols-3'
                      }`}
                    >
                      {promotedEvents.slice(0, 3).map((e) => renderPromotedEventCard(e))}
                    </div>
                  </section>
                )}

                <div className="space-y-6">
                  {eventDayGroups.map((dayGroup) => (
                    <section key={dayGroup.key} className="space-y-3">
                      <div className="flex items-baseline justify-between border-b border-black/8 dark:border-white/[0.07] pb-2">
                        <div className="flex items-baseline gap-2.5">
                          <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white">
                            {dayGroup.label}
                          </h2>
                          {dayGroup.subLabel && (
                            <span className="text-xs text-zinc-500">{dayGroup.subLabel}</span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-500">
                          {dayGroup.items.length} {dc.tabEvents}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                        {dayGroup.items.map((e) => renderEventRichCard(e))}
                      </div>
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MOBILE / TABLET CLEAN FULL-HEIGHT LIVE MAP (Zero Cards Bleeding Behind!)
         ═══════════════════════════════════════════════════════════════════════ */}
      {showMobileMap && (
        <div className="lg:hidden flex-1 min-h-0 w-full relative bg-[#07070D] pb-[72px] md:pb-0">
          <UnifiedCityMap
            venues={sortedVenues}
            events={tab === 'events' ? filteredEvents : []}
            activeVenueSlug={activeVenueSlug || routeTargetSlug || activeEventObj?.venueSlug || null}
            cityLabel={city || undefined}
            autoRouteTick={routeRequestTick}
            onClearRoute={handleExitNavRoute}
            onSelectVenue={selectVenueInPlace}
            onSelectEvent={selectEventInPlace}
          />
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          DESKTOP GPU SLIDE-OVER VENUE / EVENT DETAIL SHEET
          - In Split / Map mode: flush at left-0 (clean 3-Pane: Filter | Sheet | Live Map!)
          - In Grid mode (no map): centered modal-sheet for Events, sleek right drawer for Venues!
         ═══════════════════════════════════════════════════════════════════════ */}
      {(sheetSlug || (eventVenueSlug && eventSlugOnly)) && (
        <>
          {workspaceView === 'grid' && (
            <button
              type="button"
              aria-label={L('Schließen')}
              onClick={closeVenueSheet}
              className={`hidden lg:block absolute inset-0 z-20 bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 cursor-pointer ${
                sheetOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            />
          )}

          {eventVenueSlug && eventSlugOnly ? (
            <div
              className={`hidden lg:block absolute z-30 bg-white dark:bg-[#0B0B13] border-black/10 dark:border-white/[0.12] shadow-2xl shadow-black/60 transform-gpu transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                workspaceView === 'grid'
                  ? `inset-y-6 left-1/2 -translate-x-1/2 w-[720px] max-w-[92%] rounded-3xl border overflow-hidden ${
                      sheetOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
                    }`
                  : `inset-y-0 left-0 w-[600px] xl:w-[640px] max-w-[90%] border-r ${
                      sheetOpen ? 'translate-x-0 opacity-100' : '-translate-x-8 opacity-0 pointer-events-none'
                    }`
              }`}
            >
              <EventDetailSheet
                venueSlug={eventVenueSlug}
                eventSlug={eventSlugOnly}
                initialEvent={activeEventObj}
                onClose={closeVenueSheet}
                onOpenVenue={selectVenueInPlace}
                showMobileInlineMap={false}
              />
            </div>
          ) : sheetSlug ? (
            <div
              className={`hidden lg:block absolute inset-y-0 z-30 w-[520px] max-w-[90%] bg-white dark:bg-[#0B0B13] border-black/10 dark:border-white/[0.12] shadow-2xl shadow-black/60 transform-gpu transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                workspaceView === 'grid'
                  ? `right-0 border-l ${sheetOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'}`
                  : `left-0 border-r ${sheetOpen ? 'translate-x-0 opacity-100' : '-translate-x-8 opacity-0 pointer-events-none'}`
              }`}
            >
              <VenueDetailSheet
                slug={sheetSlug}
                initialVenue={activeVenueObj}
                onClose={closeVenueSheet}
                showMobileInlineMap={false}
                onShowRoute={() => {
                  navReturnStateRef.current = { view: workspaceView, venueSlug: sheetSlug };
                  setRouteTargetSlug(sheetSlug);
                  setRouteRequestTick((n) => n + 1);
                  if (workspaceView === 'grid') setWorkspaceView('split');
                }}
              />
            </div>
          ) : null}
        </>
      )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MOBILE NATIVE GPU SLIDE-UP VENUE / EVENT DETAIL SHEET (60fps translate-y!)
         ═══════════════════════════════════════════════════════════════════════ */}
      {(sheetSlug || (eventVenueSlug && eventSlugOnly)) && (
        <div
          className={`lg:hidden fixed inset-x-0 top-14 sm:top-16 bottom-0 z-[45] bg-white dark:bg-[#0B0B13] shadow-2xl transform-gpu transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            sheetOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
        >
          {eventVenueSlug && eventSlugOnly ? (
            <EventDetailSheet
              venueSlug={eventVenueSlug}
              eventSlug={eventSlugOnly}
              initialEvent={activeEventObj}
              onClose={closeVenueSheet}
              onOpenVenue={selectVenueInPlace}
              showMobileInlineMap={true}
              onOpenFullMap={() => {
                closeVenueSheet();
                setWorkspaceView('map');
              }}
            />
          ) : sheetSlug ? (
            <VenueDetailSheet
              slug={sheetSlug}
              initialVenue={activeVenueObj}
              onClose={closeVenueSheet}
              showMobileInlineMap={true}
              onOpenFullMap={() => {
                setRouteTargetSlug(sheetSlug);
                closeVenueSheet();
                setWorkspaceView('map');
              }}
              onShowRoute={() => {
                const DOE = (window as any).DeviceOrientationEvent;
                if (DOE && typeof DOE.requestPermission === 'function') {
                  DOE.requestPermission().catch(() => {});
                }
                navReturnStateRef.current = { view: workspaceView, venueSlug: sheetSlug };
                setRouteTargetSlug(sheetSlug);
                setRouteRequestTick((n) => n + 1);
                closeVenueSheet();
                setWorkspaceView('map');
              }}
            />
          ) : null}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MOBILE / TABLET DOCKED THUMB-ZONE ACTION BAR (Apple Music Mini-Bar Style!)
          Cleanly docked above the 4-tab dock with soft bottom scrim — zero awkward overlap!
         ═══════════════════════════════════════════════════════════════════════ */}
      {!sheetOpen && !mobileSheet && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-[38] pointer-events-none">
          {/* Soft bottom gradient scrim so scrolling cards fade cleanly behind the dock */}
          <div className="h-32 md:h-20 bg-gradient-to-t from-[#F8F8FC] via-[#F8F8FC]/92 to-transparent dark:from-[#050508] dark:via-[#050508]/92 dark:to-transparent" />
          <div className="absolute inset-x-2.5 bottom-[calc(4.65rem+var(--safe-bottom))] md:bottom-5 pointer-events-auto">
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-1.5 p-1.5 rounded-2xl bg-white/95 dark:bg-[#10101A]/95 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setMobileSheet('search');
                }}
                className={`h-9 px-3 rounded-xl inline-flex items-center gap-2 text-xs font-medium min-w-0 transition-colors cursor-pointer ${
                  search.trim()
                    ? 'bg-violet-600/15 text-violet-600 dark:text-violet-300 font-semibold'
                    : 'bg-black/[0.04] dark:bg-white/[0.05] text-zinc-500 dark:text-zinc-300 hover:bg-black/8 dark:hover:bg-white/[0.09]'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="truncate">{search.trim() || L('Suchen')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setMobileSheet('filter');
                }}
                className={`h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeFilterCount > 0
                    ? 'bg-violet-600/15 text-violet-600 dark:text-violet-300'
                    : 'text-zinc-700 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/[0.08]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span>{L('Filter')}</span>
                {activeFilterCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold inline-flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  hapticTap('medium');
                  setWorkspaceView((v) => (v === 'map' ? 'grid' : 'map'));
                }}
                className="h-9 px-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shadow-md shadow-violet-600/30 transition-colors cursor-pointer"
              >
                {showMobileMap ? (
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{showMobileMap ? dc.viewList : dc.showMap}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MOBILE NATIVE BOTTOM SHEET (Search & Filter right in the Thumb Zone!)
         ═══════════════════════════════════════════════════════════════════════ */}
      {mobileSheet && (
        <div className="fixed inset-0 z-[70] lg:hidden flex flex-col justify-end">
          <button
            type="button"
            aria-label={L('Schließen')}
            onClick={closeMobileSheet}
            style={{ opacity: Math.max(0, 1 - sheetDragY / 360) }}
            className="flex-1 bg-black/65 backdrop-blur-xs cursor-pointer transition-opacity duration-200"
          />

          <div
            style={{ transform: `translate3d(0, ${sheetDragY}px, 0)` }}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            onTouchCancel={handleSheetTouchEnd}
            className={`w-full max-h-[84vh] flex flex-col rounded-t-3xl bg-white dark:bg-[#0B0B13] border-t border-black/10 dark:border-white/12 shadow-[0_-16px_50px_rgba(0,0,0,0.65)] pb-[var(--safe-bottom)] will-change-transform ${
              sheetDragging ? '' : 'transition-transform duration-200 ease-out'
            }`}
          >
            {/* Drag Handle + Header (Swipe down to dismiss) */}
            <div
              onTouchStart={(e) => handleSheetTouchStart(e, true)}
              className="pt-2.5 pb-3 px-4 border-b border-black/6 dark:border-white/[0.07] shrink-0 touch-none select-none"
            >
              <div className="w-11 h-1.5 rounded-full bg-zinc-400/40 mx-auto mb-3" />
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center p-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.06] border border-black/6 dark:border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => setMobileSheet('search')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      mobileSheet === 'search'
                        ? 'bg-violet-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" />
                    {L('Suchen')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileSheet('filter')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      mobileSheet === 'filter'
                        ? 'bg-violet-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    {L('Filter')}
                    {activeFilterCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-bold">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={closeMobileSheet}
                  aria-label={L('Schließen')}
                  className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/[0.08] flex items-center justify-center text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body (Also supports pull-down when scrolled to top!) */}
            <div
              ref={sheetBodyRef}
              onTouchStart={(e) => handleSheetTouchStart(e, false)}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-5 overscroll-contain"
            >
              {mobileSheet === 'search' ? (
                <>
                  {/* Live Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-violet-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') closeMobileSheet();
                      }}
                      placeholder={dc.searchPlaceholder}
                      className="w-full h-11 pl-10 pr-10 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/12 text-sm text-zinc-950 dark:text-white outline-none focus:border-violet-500"
                    />
                    {search && (
                      <button
                        type="button"
                        onClick={() => setSearch('')}
                        aria-label={L('Suche leeren')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center text-zinc-500 dark:text-zinc-300 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick Near Me + Instant Filter Chips */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                      {L('Schnellfilter')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleNearMe}
                        disabled={locating}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                          sortBy === 'distance'
                            ? 'bg-violet-600 text-white border-violet-500'
                            : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-200'
                        }`}
                      >
                        {locating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Navigation className={`w-3.5 h-3.5 ${sortBy === 'distance' ? 'text-white' : 'text-violet-400'}`} />
                        )}
                        {dc.nearMe}
                      </button>

                      {tab !== 'events' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setOpenNow((v) => !v)}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                              openNow
                                ? 'bg-violet-600 text-white border-violet-500'
                                : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            {t.common.openNow}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHappyHour((v) => !v)}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                              happyHour
                                ? 'bg-violet-600 text-white border-violet-500'
                                : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {dc.happyHour}
                          </button>
                          <button
                            type="button"
                            onClick={() => setAllianceOnly((v) => !v)}
                            className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                              allianceOnly
                                ? 'bg-amber-400/20 text-amber-400 border-amber-400/45'
                                : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.09] text-zinc-700 dark:text-zinc-200'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {dc.allianceOnly}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Sort Pills */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                      {L('Sortieren')}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(tab === 'events'
                        ? [
                            { value: 'popular' as const, label: dc.sortPopular },
                            { value: 'distance' as const, label: dc.sortDistance },
                          ]
                        : [
                            { value: 'popular' as const, label: dc.sortPopular },
                            { value: 'distance' as const, label: dc.sortDistance },
                            { value: 'wait' as const, label: dc.sortWait },
                            { value: 'rating' as const, label: dc.sortRating },
                          ]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSortChange(opt.value)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border cursor-pointer transition-colors ${
                            sortBy === opt.value
                              ? 'bg-violet-600 text-white border-violet-500'
                              : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/8 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                filterSidebarContent
              )}
            </div>

            {/* Sticky Thumb-Zone Confirm Footer */}
            <div className="px-4 py-3 border-t border-black/8 dark:border-white/[0.08] bg-white/95 dark:bg-[#0B0B13]/95 flex items-center gap-2 shrink-0">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="h-11 px-4 rounded-2xl border border-black/10 dark:border-white/12 text-xs font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  {dc.resetFilters}
                </button>
              )}
              <button
                type="button"
                onClick={closeMobileSheet}
                className="flex-1 h-11 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 cursor-pointer transition-colors"
              >
                {totalCount} {L('Ergebnisse anzeigen')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* In-Place Table Reservation Modal (never breaks the Discover/Map flow!) */}
      <ReserveModal
        open={Boolean(reserveVenue)}
        onClose={() => setReserveVenue(null)}
        venueSlug={reserveVenue?.slug || null}
        initialVenue={reserveVenue}
      />
    </div>
  );
}
