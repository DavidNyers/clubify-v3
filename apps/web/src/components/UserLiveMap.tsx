import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import {
  Activity,
  Users,
  MapPin,
  Building2,
  Zap,
  RefreshCw,
  Search,
  ExternalLink,
  FolderOpen,
  Flame,
  Radio,
  X,
  Disc3,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { AdminKpiBar, StatusBadge } from './admin/AdminUI';

interface LiveMonitorUser {
  id: number;
  name: string;
  email: string;
  role: string;
  lastActiveAt: string | null;
  lastLocation: string | null;
  lastLat: number | null;
  lastLng: number | null;
  isLive: boolean;
  isRecent: boolean;
}

interface LiveMonitorVenue {
  id: number;
  name: string;
  slug: string;
  kind: 'club' | 'bar';
  city: string;
  lat: number;
  lng: number;
  crowdLevel: 'chill' | 'busy' | 'packed' | 'full';
  waitMinutes: number;
  allianceActive: boolean;
}

interface LiveMonitorData {
  serverTime: string;
  summary: {
    liveNowCount: number;
    recent24hCount: number;
    geolocatedCount: number;
    activeVenuesCount: number;
    activeFlashDealsCount: number;
  };
  users: LiveMonitorUser[];
  venues: LiveMonitorVenue[];
  recentCheckins: Array<{
    id: number;
    userName: string;
    venueName: string;
    venueId: number;
    vibeNote: string | null;
    currentTrack: string | null;
    createdAt: string;
  }>;
}

const CITY_CENTERS: Record<string, { center: [number, number]; zoom: number }> = {
  all: { center: [14.5, 47.7], zoom: 6.1 },
  Wien: { center: [16.3738, 48.2082], zoom: 12.2 },
  Graz: { center: [15.4395, 47.0707], zoom: 12.4 },
  Salzburg: { center: [13.055, 47.8095], zoom: 12.5 },
  Linz: { center: [14.2858, 48.3069], zoom: 12.4 },
  Innsbruck: { center: [11.4041, 47.2692], zoom: 12.5 },
  Klagenfurt: { center: [14.3122, 46.6365], zoom: 12.5 },
  München: { center: [11.582, 48.1351], zoom: 12.0 },
  Zürich: { center: [8.5417, 47.3769], zoom: 12.2 },
};

const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-500',
  full: 'bg-rose-500',
};

export function UserLiveMap({
  onSelectUserForEdit,
}: {
  onSelectUserForEdit?: (user: { id: number; name: string }) => void;
}) {
  const { theme, t } = useApp();
  const lm = t.admin.liveMonitor;
  const c = t.admin.common;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);

  const [showUsers, setShowUsers] = useState(true);
  const [showClubs, setShowClubs] = useState(true);
  const [showBars, setShowBars] = useState(true);
  const [packedOnly, setPackedOnly] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Wien');
  const [panelTab, setPanelTab] = useState<'users' | 'venues' | 'checkins'>('venues');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedFeature, setSelectedFeature] = useState<
    | { kind: 'user'; data: LiveMonitorUser }
    | { kind: 'venue'; data: LiveMonitorVenue }
    | null
  >(null);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['admin-live-monitor'],
    queryFn: () => apiFetch<LiveMonitorData>('/api/v1/admin/live-monitor'),
    refetchInterval: 15_000,
  });

  const filteredUsers = useMemo(() => {
    const list = data?.users || [];
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (selectedCity !== 'all' && !(u.lastLocation || '').toLowerCase().includes(selectedCity.toLowerCase())) {
        return false;
      }
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.lastLocation || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data?.users, search, roleFilter, selectedCity]);

  const filteredVenues = useMemo(() => {
    const list = data?.venues || [];
    const q = search.trim().toLowerCase();
    return list.filter((v) => {
      if (v.kind === 'club' && !showClubs) return false;
      if (v.kind === 'bar' && !showBars) return false;
      if (packedOnly && v.crowdLevel !== 'packed' && v.crowdLevel !== 'full') return false;
      if (selectedCity !== 'all' && v.city !== selectedCity) return false;
      if (q) {
        return v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q);
      }
      return true;
    });
  }, [data?.venues, showClubs, showBars, packedOnly, selectedCity, search]);

  const venuesGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: filteredVenues.map((v) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [v.lng, v.lat] },
        properties: {
          id: v.id,
          name: v.name,
          kind: v.kind,
          crowdLevel: v.crowdLevel,
        },
      })),
    }),
    [filteredVenues]
  );

  const usersGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: showUsers
        ? filteredUsers
            .filter((u) => typeof u.lastLat === 'number' && typeof u.lastLng === 'number')
            .map((u) => ({
              type: 'Feature' as const,
              geometry: { type: 'Point' as const, coordinates: [u.lastLng!, u.lastLat!] },
              properties: {
                id: u.id,
                name: u.name,
                isLive: u.isLive ? 1 : 0,
              },
            }))
        : [],
    }),
    [filteredUsers, showUsers]
  );

  const dataRef = useRef(data);
  dataRef.current = data;

  // Initialize MapLibre GL map once per theme
  useEffect(() => {
    if (!mapContainerRef.current) return;
    const style =
      theme === 'dark'
        ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
        : 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

    const initView = CITY_CENTERS[selectedCity] || CITY_CENTERS.Wien;
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style,
      center: initView.center,
      zoom: initView.zoom,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;
    mapLoadedRef.current = false;

    map.on('load', () => {
      mapLoadedRef.current = true;

      // Venues GeoJSON Source (Clustered!)
      map.addSource('admin-venues', {
        type: 'geojson',
        data: venuesGeoJson,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 42,
      });

      map.addLayer({
        id: 'venue-clusters',
        type: 'circle',
        source: 'admin-venues',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': ['step', ['get', 'point_count'], '#8b5cf6', 8, '#ec4899', 18, '#f59e0b'],
          'circle-radius': ['step', ['get', 'point_count'], 16, 8, 20, 18, 24],
          'circle-stroke-width': 2,
          'circle-stroke-color': 'rgba(255,255,255,0.85)',
          'circle-opacity': 0.92,
        },
      });

      map.addLayer({
        id: 'venue-cluster-count',
        type: 'symbol',
        source: 'admin-venues',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 12,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        },
        paint: { 'text-color': '#ffffff' },
      });

      map.addLayer({
        id: 'venue-points',
        type: 'circle',
        source: 'admin-venues',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': 7,
          'circle-color': [
            'match',
            ['get', 'crowdLevel'],
            'chill',
            '#10b981',
            'busy',
            '#f59e0b',
            'packed',
            '#f97316',
            'full',
            '#f43f5e',
            '#8b5cf6',
          ],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      });

      // Users GeoJSON Source (Clustered!)
      map.addSource('admin-users', {
        type: 'geojson',
        data: usersGeoJson,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 36,
      });

      map.addLayer({
        id: 'user-clusters',
        type: 'circle',
        source: 'admin-users',
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#06b6d4',
          'circle-radius': 14,
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
          'circle-opacity': 0.9,
        },
      });

      map.addLayer({
        id: 'user-cluster-count',
        type: 'symbol',
        source: 'admin-users',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 11,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        },
        paint: { 'text-color': '#041016' },
      });

      map.addLayer({
        id: 'user-points',
        type: 'circle',
        source: 'admin-users',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-radius': 5.5,
          'circle-color': ['case', ['==', ['get', 'isLive'], 1], '#22d3ee', '#71717a'],
          'circle-stroke-width': 1.5,
          'circle-stroke-color': '#090910',
        },
      });

      // Click cluster to zoom in smoothly
      const zoomCluster = (sourceId: string, layerId: string) => {
        map.on('click', layerId, async (e) => {
          const feat = e.features?.[0];
          if (!feat) return;
          const clusterId = feat.properties?.cluster_id;
          const src = map.getSource(sourceId) as maplibregl.GeoJSONSource;
          const zoom = await src.getClusterExpansionZoom(clusterId);
          map.easeTo({
            center: (feat.geometry as any).coordinates,
            zoom: Math.min(15.5, zoom + 0.8),
            duration: 500,
          });
        });
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      };
      zoomCluster('admin-venues', 'venue-clusters');
      zoomCluster('admin-users', 'user-clusters');

      // Click individual venue dot
      map.on('click', 'venue-points', (e) => {
        const id = Number(e.features?.[0]?.properties?.id);
        const found = dataRef.current?.venues.find((v) => v.id === id);
        if (found) setSelectedFeature({ kind: 'venue', data: found });
      });
      map.on('mouseenter', 'venue-points', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'venue-points', () => {
        map.getCanvas().style.cursor = '';
      });

      // Click individual user dot
      map.on('click', 'user-points', (e) => {
        const id = Number(e.features?.[0]?.properties?.id);
        const found = dataRef.current?.users.find((u) => u.id === id);
        if (found) setSelectedFeature({ kind: 'user', data: found });
      });
      map.on('mouseenter', 'user-points', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'user-points', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => {
      mapLoadedRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, [theme]);

  // Keep MapLibre canvas perfectly sized inside viewport-locked flex container
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      mapRef.current?.resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep GeoJSON sources synced reactively
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;
    const vSrc = map.getSource('admin-venues') as maplibregl.GeoJSONSource | undefined;
    const uSrc = map.getSource('admin-users') as maplibregl.GeoJSONSource | undefined;
    if (vSrc) vSrc.setData(venuesGeoJson);
    if (uSrc) uSrc.setData(usersGeoJson);
  }, [venuesGeoJson, usersGeoJson]);

  const flyToCity = (city: string) => {
    setSelectedCity(city);
    setSelectedFeature(null);
    const target = CITY_CENTERS[city] || CITY_CENTERS.all;
    mapRef.current?.flyTo({ center: target.center, zoom: target.zoom, duration: 700 });
  };

  const flyToPoint = (lng: number, lat: number) => {
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 14.5, duration: 600 });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      {/* Uniform KPI Strip */}
      <AdminKpiBar
        items={[
          {
            id: 'live',
            label: lm.liveNow,
            value: data?.summary.liveNowCount ?? 0,
            icon: Activity,
            accent: 'text-emerald-400',
          },
          {
            id: '24h',
            label: lm.active24h,
            value: data?.summary.recent24hCount ?? 0,
            icon: Users,
            accent: 'text-violet-400',
          },
          {
            id: 'gps',
            label: lm.gpsPins,
            value: data?.summary.geolocatedCount ?? 0,
            icon: MapPin,
            accent: 'text-cyan-400',
          },
          {
            id: 'venues',
            label: lm.activeVenues,
            value: data?.summary.activeVenuesCount ?? 0,
            icon: Building2,
            accent: 'text-amber-400',
          },
          {
            id: 'deals',
            label: lm.flashDeals,
            value: data?.summary.activeFlashDealsCount ?? 0,
            icon: Zap,
            accent: 'text-pink-400',
          },
        ]}
      />

      {/* Layer Toggles & City Quick-Fly Toolbar */}
      <div className="glass-card rounded-xl px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { active: showUsers, toggle: () => setShowUsers((v) => !v), label: `${lm.layerUsers} (${data?.users.length ?? 0})`, dot: 'bg-cyan-400' },
            { active: showClubs, toggle: () => setShowClubs((v) => !v), label: lm.layerClubs, dot: 'bg-violet-400' },
            { active: showBars, toggle: () => setShowBars((v) => !v), label: lm.layerBars, dot: 'bg-pink-400' },
            { active: packedOnly, toggle: () => setPackedOnly((v) => !v), label: lm.layerPacked, dot: 'bg-rose-500' },
          ].map((lyr) => (
            <button
              key={lyr.label}
              type="button"
              onClick={lyr.toggle}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-all cursor-pointer ${
                lyr.active
                  ? 'bg-violet-500/15 border-violet-500/40 text-zinc-900 dark:text-white'
                  : 'border-black/10 dark:border-white/10 text-zinc-500 opacity-65'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${lyr.dot}`} />
              {lyr.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {Object.keys(CITY_CENTERS).map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => flyToCity(city)}
              className={`shrink-0 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                selectedCity === city
                  ? 'club-gradient text-white shadow'
                  : 'bg-black/5 dark:bg-white/[0.05] text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {city === 'all' ? lm.allRegions : city}
            </button>
          ))}
          <button
            type="button"
            onClick={() => refetch()}
            title={c.refresh}
            className="shrink-0 p-1.5 rounded-xl border border-black/10 dark:border-white/10 text-zinc-400 hover:text-violet-400 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Split View: Clustered Vector Map (Left 8) + 3-Tab Ops Inspector (Right 4) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
        <div className="xl:col-span-8 relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 min-h-[380px] xl:min-h-0 h-full bg-[#080912]">
          <div ref={mapContainerRef} className="w-full h-full min-h-[380px] xl:min-h-0" />

          {/* Clean Compact Legend */}
          <div className="absolute top-3 left-3 px-3 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-white/10 text-[11px] font-bold text-white flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> {lm.layerUsers}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> {t.ui.crowd.chill}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> {t.ui.crowd.busy}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-500" /> {t.ui.crowd.packed}</span>
            <span className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> {t.ui.crowd.full}</span>
            <span className="text-zinc-400 hidden sm:inline">· {lm.autoRefresh}</span>
          </div>

          {/* Selected Pin Floating Inspector Card (Never clutters the map!) */}
          {selectedFeature && (
            <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 p-4 rounded-2xl bg-[#0B0C16]/95 border border-violet-500/40 backdrop-blur-xl text-white shadow-2xl space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-violet-400 flex items-center gap-1.5">
                    <Radio className="w-3 h-3" />
                    {selectedFeature.kind === 'venue'
                      ? `${selectedFeature.data.kind} · ${selectedFeature.data.city}`
                      : `${selectedFeature.data.role} · ${selectedFeature.data.lastLocation || 'DACH'}`}
                  </div>
                  <div className="font-bold text-base truncate mt-0.5">{selectedFeature.data.name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFeature(null)}
                  className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedFeature.kind === 'venue' ? (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${CROWD_DOT[selectedFeature.data.crowdLevel]}`} />
                    <span className="font-bold">
                      {t.ui.crowd[selectedFeature.data.crowdLevel]}
                    </span>
                    <span className="text-zinc-400">
                      {selectedFeature.data.waitMinutes > 0
                        ? `~${selectedFeature.data.waitMinutes}m`
                        : lm.noWait}
                    </span>
                  </div>
                  <Link
                    to={`/venues/${selectedFeature.data.slug}`}
                    className="px-3 py-1.5 rounded-xl club-gradient text-white font-bold inline-flex items-center gap-1"
                  >
                    {lm.openVenue} <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-400 truncate">{selectedFeature.data.email}</span>
                  {onSelectUserForEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectUserForEdit({ id: selectedFeature.data.id, name: selectedFeature.data.name })
                      }
                      className="px-3 py-1.5 rounded-xl club-gradient text-white font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <FolderOpen className="w-3 h-3" />
                      {lm.openDossier}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right 3-Tab Ops Panel */}
        <div className="xl:col-span-4 glass-card rounded-2xl flex flex-col min-h-[360px] xl:min-h-0 h-full overflow-hidden">
          <div className="p-3 border-b border-black/8 dark:border-white/[0.08] space-y-2.5">
            <div className="grid grid-cols-3 gap-1 bg-black/5 dark:bg-white/[0.04] p-1 rounded-xl">
              {(
                [
                  { id: 'venues', label: `${lm.tabVenues} (${filteredVenues.length})` },
                  { id: 'users', label: `${lm.tabUsers} (${filteredUsers.length})` },
                  { id: 'checkins', label: `${lm.tabCheckins} (${data?.recentCheckins.length ?? 0})` },
                ] as const
              ).map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setPanelTab(tb.id)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold truncate cursor-pointer transition-all ${
                    panelTab === tb.id ? 'club-gradient text-white shadow' : 'text-zinc-500'
                  }`}
                >
                  {tb.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={c.search}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              {panelTab === 'users' && (
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10 text-xs font-bold"
                >
                  <option value="all">{c.allRoles}</option>
                  {['admin', 'club_owner', 'bar_owner', 'event_manager', 'bouncer', 'promoter', 'user'].map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-black/6 dark:divide-white/[0.06]">
            {panelTab === 'venues' &&
              filteredVenues.slice(0, 40).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSelectedFeature({ kind: 'venue', data: v });
                    flyToPoint(v.lng, v.lat);
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-violet-500/[0.07] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm truncate flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${CROWD_DOT[v.crowdLevel]}`} />
                      {v.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      {v.city} · <span className="uppercase">{v.kind}</span>
                      {v.allianceActive ? ' · Alliance' : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold">{t.ui.crowd[v.crowdLevel]}</div>
                    <div className="text-[10px] text-zinc-500">
                      {v.waitMinutes > 0 ? `~${v.waitMinutes}m` : lm.noWait}
                    </div>
                  </div>
                </button>
              ))}

            {panelTab === 'users' &&
              filteredUsers.slice(0, 40).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelectedFeature({ kind: 'user', data: u });
                    if (typeof u.lastLng === 'number' && typeof u.lastLat === 'number') {
                      flyToPoint(u.lastLng, u.lastLat);
                    }
                  }}
                  className="w-full text-left px-4 py-3 hover:bg-violet-500/[0.07] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm truncate flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${u.isLive ? 'bg-cyan-400 animate-pulse' : 'bg-zinc-500'}`} />
                      {u.name}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">
                      {u.role} · {u.lastLocation || 'DACH'}
                    </div>
                  </div>
                  <StatusBadge status={u.isLive ? 'active' : 'draft'} label={u.isLive ? 'LIVE' : 'OFF'} />
                </button>
              ))}

            {panelTab === 'checkins' &&
              (data?.recentCheckins || []).map((ch) => (
                <div key={ch.id} className="px-4 py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-pink-500" />
                      {ch.userName}
                    </span>
                    <span className="text-violet-400 font-semibold truncate ml-2">@ {ch.venueName}</span>
                  </div>
                  {ch.vibeNote && <p className="text-[11px] text-zinc-500 line-clamp-2">{ch.vibeNote}</p>}
                  {ch.currentTrack && (
                    <div className="text-[10px] text-pink-400 inline-flex items-center gap-1 truncate max-w-full">
                      <Disc3 className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ch.currentTrack}</span>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
