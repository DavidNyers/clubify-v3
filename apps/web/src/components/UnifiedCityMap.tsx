import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  Car,
  Footprints,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Sparkles,
  Star,
  TrainFront,
  X,
} from 'lucide-react';
import {
  localizeClubifyPhrase,
  type EventDTO,
  type VenueListItemDTO,
} from '@clubify/shared';
import { CITY_COORDS, haversineKm, useApp } from '../lib/context';

// Ensure MapLibre's module WebWorker resolves to a real JS asset in Vite/Vercel production builds
maplibregl.setWorkerUrl(maplibreWorkerUrl);

const CROWD_HEX: Record<string, string> = {
  chill: '#34d399',
  busy: '#fbbf24',
  packed: '#fb923c',
  full: '#f43f5e',
};

const EMPTY_FC: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

interface UnifiedCityMapProps {
  venues: VenueListItemDTO[];
  events?: EventDTO[];
  activeVenueSlug?: string | null;
  hoveredVenueSlug?: string | null;
  cityLabel?: string;
  compact?: boolean;
  leftInsetPx?: number;
  onSelectVenue: (slug: string) => void;
  onSelectEvent?: (ev: EventDTO) => void;
}

type RouteMode = 'foot' | 'driving';

interface RouteInfo {
  durationMin: number;
  distanceKm: number;
  loading: boolean;
  fromCenter: boolean;
}

interface HoveredPinState {
  venue?: VenueListItemDTO;
  event?: EventDTO;
  x: number;
  y: number;
}

const SOURCE_ID = 'clubify-points';
const ROUTE_SOURCE_ID = 'clubify-route';

export function UnifiedCityMap({
  venues,
  events = [],
  activeVenueSlug,
  hoveredVenueSlug,
  cityLabel,
  compact = false,
  leftInsetPx = 0,
  onSelectVenue,
  onSelectEvent,
}: UnifiedCityMapProps) {
  const { theme, t, language, userCoords, locating, detectNearMe } = useApp();
  const tp = useCallback((s: string) => localizeClubifyPhrase(s, language), [language]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const [mapReadyTick, setMapReadyTick] = useState(0);
  const activeMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const routeStartMarkerRef = useRef<maplibregl.Marker | null>(null);
  const onSelectVenueRef = useRef(onSelectVenue);
  const onSelectEventRef = useRef(onSelectEvent);
  const eventsByIdRef = useRef<Map<number, EventDTO>>(new Map());
  const venuesBySlugRef = useRef<Map<string, VenueListItemDTO>>(new Map());
  const lastCityKeyRef = useRef<string>('');
  const pendingFlyToUserRef = useRef(false);

  const [routeMode, setRouteMode] = useState<RouteMode | null>(null);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [is3D, setIs3D] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<HoveredPinState | null>(null);

  onSelectVenueRef.current = onSelectVenue;
  onSelectEventRef.current = onSelectEvent;

  const isEventsMode = events.length > 0;
  const activeVenue = !isEventsMode
    ? venues.find((v) => v.slug === activeVenueSlug) || null
    : null;
  const fallbackCoords = (cityLabel && CITY_COORDS[cityLabel]) || { lat: 48.2082, lng: 16.3738 };

  // Keep lookup maps fresh for hover tooltips & click handlers
  useEffect(() => {
    venuesBySlugRef.current = new Map(venues.map((v) => [v.slug, v]));
    eventsByIdRef.current = new Map(events.map((e) => [e.id, e]));
  }, [venues, events]);

  // Clear active route whenever selected venue changes or closes
  useEffect(() => {
    setRouteMode(null);
    setRouteInfo(null);
  }, [activeVenueSlug]);

  // Build GeoJSON FeatureCollection for GPU clustering & collision-free labels
  const geojson = useMemo(() => {
    if (isEventsMode) {
      const features = events
        .filter((e) => e.venueLat != null && e.venueLng != null)
        .map((e) => ({
          type: 'Feature' as const,
          geometry: {
            type: 'Point' as const,
            coordinates: [e.venueLng!, e.venueLat!],
          },
          properties: {
            kind: 'event',
            id: e.id,
            slug: e.venueSlug || '',
            name: e.title,
            dotColor: '#a78bfa',
            isHovered: 0,
            isActive: 0,
          },
        }));
      return { type: 'FeatureCollection' as const, features };
    }

    const features = venues
      .filter((v) => v.lat != null && v.lng != null)
      .map((v) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [v.lng!, v.lat!],
        },
        properties: {
          kind: 'venue',
          id: v.id,
          slug: v.slug,
          name: v.name,
          dotColor: CROWD_HEX[v.crowdLevel] || '#34d399',
          isHovered: v.slug === hoveredVenueSlug ? 1 : 0,
          isActive: v.slug === activeVenueSlug ? 1 : 0,
        },
      }));
    return { type: 'FeatureCollection' as const, features };
  }, [venues, events, isEventsMode, hoveredVenueSlug, activeVenueSlug]);

  const geojsonRef = useRef(geojson);
  geojsonRef.current = geojson;

  // 1. Mount MapLibre ONCE with native GPU clustering, route layers & collision-free symbol labels
  useEffect(() => {
    if (!containerRef.current) return;
    mapLoadedRef.current = false;

    const style =
      theme === 'dark'
        ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
        : 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

    const firstCoord: [number, number] =
      activeVenue?.lat != null && activeVenue?.lng != null
        ? [activeVenue.lng, activeVenue.lat]
        : geojsonRef.current.features[0]
          ? (geojsonRef.current.features[0].geometry.coordinates as [number, number])
          : [fallbackCoords.lng, fallbackCoords.lat];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style,
      center: firstCoord,
      zoom: compact ? 14.5 : activeVenue ? 14.4 : 12.6,
      attributionControl: false,
    });
    mapRef.current = map;

    map.on('load', () => {
      mapLoadedRef.current = true;
      setMapReadyTick((n) => n + 1);
      if (compact) return;

      // In-App Live Route Source & Glow Layers (placed under venue pins)
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: EMPTY_FC,
      });

      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': '#8b5cf6',
          'line-width': 12,
          'line-opacity': 0.28,
          'line-blur': 4,
        },
      });

      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': '#a78bfa',
          'line-width': 4,
          'line-opacity': 0.95,
        },
      });

      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: geojsonRef.current,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 48,
      });

      // Cluster outer glow halo
      map.addLayer({
        id: 'cluster-halo',
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#8b5cf6',
          'circle-opacity': 0.22,
          'circle-radius': ['step', ['get', 'point_count'], 24, 10, 30, 30, 36],
        },
      });

      // Cluster crisp violet core
      map.addLayer({
        id: 'clusters',
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#7c3aed',
          'circle-stroke-width': 2,
          'circle-stroke-color': theme === 'dark' ? '#0b0b14' : '#ffffff',
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 30, 24],
        },
      });

      // Cluster count number
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 12,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
        },
        paint: {
          'text-color': '#ffffff',
        },
      });

      // Unclustered individual venue/event pins (crisp crowd-status dot with dark/light ring)
      map.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: SOURCE_ID,
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'isActive'], 0]],
        paint: {
          'circle-color': [
            'case',
            ['==', ['get', 'isHovered'], 1],
            '#8b5cf6',
            ['get', 'dotColor'],
          ],
          'circle-radius': ['case', ['==', ['get', 'isHovered'], 1], 9, 6.5],
          'circle-stroke-width': ['case', ['==', ['get', 'isHovered'], 1], 2.5, 2],
          'circle-stroke-color': theme === 'dark' ? '#090910' : '#ffffff',
        },
      });

      // Collision-free GPU text labels (MapLibre automatically hides overlapping labels!)
      map.addLayer({
        id: 'unclustered-label',
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'isActive'], 0]],
        minzoom: 11.2,
        layout: {
          'text-field': ['get', 'name'],
          'text-size': 11,
          'text-font': ['Open Sans Semibold', 'Arial Unicode MS Regular'],
          'text-offset': [0, 1.25],
          'text-anchor': 'top',
          'text-max-width': 12,
          'text-allow-overlap': false,
          'text-optional': true,
          'text-padding': 4,
        },
        paint: {
          'text-color': [
            'case',
            ['==', ['get', 'isHovered'], 1],
            '#c4b5fd',
            theme === 'dark' ? '#e4e4e7' : '#18181b',
          ],
          'text-halo-color': theme === 'dark' ? 'rgba(7,7,13,0.92)' : 'rgba(255,255,255,0.95)',
          'text-halo-width': 1.8,
        },
      });

      // Click cluster -> smooth zoom expansion
      map.on('click', 'clusters', (e) => {
        setHoveredPin(null);
        const feat = e.features?.[0];
        if (!feat) return;
        const clusterId = feat.properties?.cluster_id;
        const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
        if (!source || clusterId == null) return;
        source.getClusterExpansionZoom(clusterId).then((zoom) => {
          const coords = (feat.geometry as any).coordinates as [number, number];
          map.easeTo({ center: coords, zoom: Math.min(15.5, zoom + 0.5), duration: 550 });
        });
      });

      // Click unclustered pin or label -> open venue or event!
      const handlePointClick = (e: maplibregl.MapLayerMouseEvent) => {
        setHoveredPin(null);
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        const { kind, slug, id } = feat.properties as { kind: string; slug: string; id: number };
        if (kind === 'event') {
          const ev = eventsByIdRef.current.get(Number(id));
          if (ev && onSelectEventRef.current) onSelectEventRef.current(ev);
          else if (slug) onSelectVenueRef.current(slug);
        } else if (slug) {
          onSelectVenueRef.current(slug);
        }
      };

      map.on('click', 'unclustered-point', handlePointClick);
      map.on('click', 'unclustered-label', handlePointClick);

      // Desktop Hover Preview Card on unclustered pins & labels
      const handleHoverMove = (e: maplibregl.MapLayerMouseEvent) => {
        if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        const { kind, slug, id } = feat.properties as { kind: string; slug: string; id: number };
        if (kind === 'event') {
          const ev = eventsByIdRef.current.get(Number(id));
          if (ev) {
            setHoveredPin({ event: ev, x: e.point.x, y: e.point.y });
          }
        } else if (slug) {
          const v = venuesBySlugRef.current.get(slug);
          if (v) {
            setHoveredPin({ venue: v, x: e.point.x, y: e.point.y });
          }
        }
      };

      const clearHover = () => {
        map.getCanvas().style.cursor = '';
        setHoveredPin(null);
      };

      for (const layerId of ['unclustered-point', 'unclustered-label']) {
        map.on('mouseenter', layerId, (e) => {
          map.getCanvas().style.cursor = 'pointer';
          handleHoverMove(e);
        });
        map.on('mousemove', layerId, handleHoverMove);
        map.on('mouseleave', layerId, clearHover);
      }

      map.on('mouseenter', 'clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
        setHoveredPin(null);
      });
      map.on('mouseleave', 'clusters', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('movestart', () => setHoveredPin(null));
    });

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.resize()) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro?.disconnect();
      activeMarkerRef.current?.remove();
      activeMarkerRef.current = null;
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      routeStartMarkerRef.current?.remove();
      routeStartMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, compact]);

  // 2. Push updated GeoJSON data to GPU source whenever filters/hover/selection change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current || compact) return;
    const src = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(geojson);
    }
  }, [geojson, compact]);

  // 3. Pulsing User GPS Location Marker ("Du bist hier")
  useEffect(() => {
    const map = mapRef.current;
    if (!map || compact) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (userCoords?.isGps) {
      const wrap = document.createElement('div');
      wrap.className = 'relative flex items-center justify-center pointer-events-none z-20';
      const ping = document.createElement('span');
      ping.className = 'absolute w-9 h-9 rounded-full bg-sky-400/35 animate-ping';
      const ring = document.createElement('span');
      ring.className = 'absolute w-6 h-6 rounded-full bg-sky-400/20';
      const dot = document.createElement('span');
      dot.className =
        'relative w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-lg shadow-sky-500/60';
      wrap.appendChild(ping);
      wrap.appendChild(ring);
      wrap.appendChild(dot);

      userMarkerRef.current = new maplibregl.Marker({ element: wrap, anchor: 'center' })
        .setLngLat([userCoords.lng, userCoords.lat])
        .addTo(map);

      if (pendingFlyToUserRef.current) {
        pendingFlyToUserRef.current = false;
        const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
        const clampedLeft = Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
        map.flyTo({
          center: [userCoords.lng, userCoords.lat],
          zoom: 14.2,
          padding: { top: 48, bottom: 48, left: clampedLeft + 28, right: 32 },
          duration: 750,
          essential: true,
        });
      }
    }
  }, [userCoords, compact, leftInsetPx, mapReadyTick]);

  // 4. In-App Live Route (Real FOSSGIS OSRM Pedestrian & Car Profiles + Start Pin)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current || compact) return;
    const src = map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;

    routeStartMarkerRef.current?.remove();
    routeStartMarkerRef.current = null;

    if (!routeMode || !activeVenue || activeVenue.lat == null || activeVenue.lng == null) {
      src?.setData(EMPTY_FC);
      setRouteInfo(null);
      return;
    }

    // Style walking routes with subtle dashes (like Apple/Google Maps), driving as solid line
    if (map.getLayer('route-line')) {
      map.setPaintProperty(
        'route-line',
        'line-dasharray',
        routeMode === 'foot' ? [1.6, 1.8] : [1, 0]
      );
    }

    // Use real GPS if active and within 120km of the venue; otherwise route from the venue's city center
    const cityCenter = CITY_COORDS[activeVenue.city] || fallbackCoords;
    const useGps =
      Boolean(userCoords?.isGps) &&
      haversineKm(userCoords!.lat, userCoords!.lng, activeVenue.lat, activeVenue.lng) <= 120;

    let startLat = useGps ? userCoords!.lat : cityCenter.lat;
    let startLng = useGps ? userCoords!.lng : cityCenter.lng;

    // Avoid zero-length route if venue sits right on city center coordinates
    if (haversineKm(startLat, startLng, activeVenue.lat, activeVenue.lng) < 0.08) {
      startLat += 0.004;
      startLng -= 0.005;
    }

    // Place a crisp Start-Point marker so the route never starts in empty space
    if (!useGps) {
      const startEl = document.createElement('div');
      startEl.className = 'flex flex-col items-center pointer-events-none z-20';
      const dot = document.createElement('span');
      dot.className =
        'w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-lg shadow-sky-500/60';
      const label = document.createElement('span');
      label.className =
        'mt-1 px-2 py-0.5 rounded-full bg-zinc-950/90 border border-white/15 text-[10px] font-semibold text-zinc-200 whitespace-nowrap shadow-lg';
      label.textContent = `${activeVenue.city} Zentrum`;
      startEl.appendChild(dot);
      startEl.appendChild(label);
      routeStartMarkerRef.current = new maplibregl.Marker({ element: startEl, anchor: 'top' })
        .setLngLat([startLng, startLat])
        .addTo(map);
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 7000);
    setRouteInfo((prev) => ({
      durationMin: prev?.durationMin ?? 0,
      distanceKm: prev?.distanceKm ?? 0,
      loading: true,
      fromCenter: !useGps,
    }));

    const fitRouteBounds = (coords: Array<[number, number]>) => {
      const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
      const clampedLeft = Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
      const bounds = new maplibregl.LngLatBounds();
      for (const c of coords) bounds.extend(c);
      map.fitBounds(bounds, {
        padding: { top: 64, bottom: 96, left: clampedLeft + 44, right: 64 },
        maxZoom: 15.2,
        duration: 650,
      });
    };

    // FOSSGIS OSRM hosts dedicated real pedestrian (sidewalks/parks/footpaths) & car routing engines!
    const url =
      routeMode === 'foot'
        ? `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${startLng},${startLat};${activeVenue.lng},${activeVenue.lat}?overview=full&geometries=geojson`
        : `https://routing.openstreetmap.de/routed-car/route/v1/driving/${startLng},${startLat};${activeVenue.lng},${activeVenue.lat}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('OSRM failed'))))
      .then((data) => {
        const route = data?.routes?.[0];
        if (!route?.geometry?.coordinates?.length) throw new Error('No route');
        const feature: GeoJSON.FeatureCollection = {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: route.geometry,
            },
          ],
        };
        src?.setData(feature);
        const distKm = Math.max(0.1, Math.round((route.distance / 1000) * 10) / 10);
        const durMin = Math.max(1, Math.round(route.duration / 60));

        setRouteInfo({
          durationMin: durMin,
          distanceKm: distKm,
          loading: false,
          fromCenter: !useGps,
        });
        fitRouteBounds(route.geometry.coordinates);
      })
      .catch(() => {
        if (controller.signal.aborted && !mapRef.current) return;
        const straightCoords: Array<[number, number]> = [
          [startLng, startLat],
          [activeVenue.lng!, activeVenue.lat!],
        ];
        src?.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: straightCoords },
            },
          ],
        });
        const distKm = Math.max(
          0.1,
          Math.round(haversineKm(startLat, startLng, activeVenue.lat!, activeVenue.lng!) * 10) / 10
        );
        const speedKmh = routeMode === 'foot' ? 4.8 : 28;
        setRouteInfo({
          durationMin: Math.max(1, Math.round((distKm / speedKmh) * 60)),
          distanceKm: distKm,
          loading: false,
          fromCenter: !useGps,
        });
        fitRouteBounds(straightCoords);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [routeMode, activeVenue, userCoords, compact, leftInsetPx, fallbackCoords, mapReadyTick]);

  // 5. Active venue pulsing beacon marker (always crisp on top!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    activeMarkerRef.current?.remove();
    activeMarkerRef.current = null;

    if (activeVenue && activeVenue.lat != null && activeVenue.lng != null) {
      const waitShort =
        activeVenue.waitMinutes > 0
          ? `~${activeVenue.waitMinutes} min`
          : t.homeExp.discover.noWaitShort;

      const wrap = document.createElement('div');
      wrap.className = 'flex flex-col items-center pointer-events-none z-30';
      const beacon = document.createElement('div');
      beacon.className = 'relative flex items-center justify-center';
      const ping = document.createElement('span');
      ping.className = compact
        ? 'absolute w-9 h-9 rounded-full bg-violet-500/35 animate-ping'
        : 'absolute w-12 h-12 rounded-full bg-violet-500/35 animate-ping';
      const core = document.createElement('span');
      core.className =
        'relative w-5 h-5 rounded-full bg-violet-600 border-2 border-white shadow-xl shadow-violet-600/70';
      beacon.appendChild(ping);
      beacon.appendChild(core);
      wrap.appendChild(beacon);

      if (!compact) {
        const pill = document.createElement('div');
        pill.className =
          'mt-2 px-3 py-1 rounded-full bg-violet-600 text-white text-xs font-bold shadow-xl shadow-violet-600/45 whitespace-nowrap';
        pill.textContent = `${activeVenue.name} · ${waitShort}`;
        wrap.appendChild(pill);
      }

      activeMarkerRef.current = new maplibregl.Marker({ element: wrap, anchor: 'center' })
        .setLngLat([activeVenue.lng, activeVenue.lat])
        .addTo(map);
    }
  }, [activeVenue, compact, t.homeExp.discover.noWaitShort]);

  // 6. Smoothly center camera in the exact VISIBLE map region (never hidden under Cards or Sheet!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current) return;

    const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
    const clampedLeft = compact ? 16 : Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
    const pad = compact
      ? { top: 20, bottom: 20, left: 20, right: 20 }
      : { top: 48, bottom: 48, left: clampedLeft + 28, right: 32 };

    if (activeVenue && activeVenue.lat != null && activeVenue.lng != null) {
      map.flyTo({
        center: [activeVenue.lng, activeVenue.lat],
        zoom: compact ? 14.5 : 14.5,
        padding: pad,
        duration: 720,
        essential: true,
      });
      return;
    }

    const pts = geojson.features.map((f) => f.geometry.coordinates as [number, number]);
    const cityKey = `${cityLabel || 'all'}-${isEventsMode ? 'ev' : 'v'}-${pts.length}-${clampedLeft}-${mapReadyTick}`;
    if (lastCityKeyRef.current === cityKey) return;
    lastCityKeyRef.current = cityKey;

    if (pts.length >= 2) {
      let minLng = Infinity;
      let maxLng = -Infinity;
      let minLat = Infinity;
      let maxLat = -Infinity;
      let sumLng = 0;
      let sumLat = 0;
      const sample = pts.slice(0, 60);
      for (const [lng, lat] of sample) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        sumLng += lng;
        sumLat += lat;
      }
      const centerLng = sumLng / sample.length;
      const centerLat = sumLat / sample.length;
      const visibleWidth = Math.max(240, canvasWidth - clampedLeft - 60);
      const spanLng = Math.max(0.015, maxLng - minLng);
      const spanLat = Math.max(0.01, maxLat - minLat);
      const zoomByLng = Math.log2((360 * (visibleWidth / 256)) / (spanLng * 1.45));
      const zoomByLat = Math.log2((180 * 1.8) / (spanLat * 1.6));
      const targetZoom = Math.max(5.5, Math.min(13.1, Math.min(zoomByLng, zoomByLat)));

      map.easeTo({
        center: [centerLng, centerLat],
        zoom: targetZoom,
        padding: pad,
        duration: 650,
        essential: true,
      });
    } else if (pts.length === 1) {
      map.easeTo({ center: pts[0], zoom: 14, padding: pad, duration: 650, essential: true });
    } else if (cityLabel && CITY_COORDS[cityLabel]) {
      map.easeTo({
        center: [CITY_COORDS[cityLabel].lng, CITY_COORDS[cityLabel].lat],
        zoom: 12.4,
        padding: pad,
        duration: 650,
        essential: true,
      });
    }
  }, [activeVenue, cityLabel, geojson, isEventsMode, compact, leftInsetPx, mapReadyTick]);

  // Floating map control handlers
  const handleLocateMe = () => {
    const map = mapRef.current;
    if (userCoords?.isGps && map) {
      const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
      const clampedLeft = Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
      map.flyTo({
        center: [userCoords.lng, userCoords.lat],
        zoom: 14.2,
        padding: { top: 48, bottom: 48, left: clampedLeft + 28, right: 32 },
        duration: 700,
        essential: true,
      });
    } else {
      pendingFlyToUserRef.current = true;
      detectNearMe();
    }
  };

  const handleToggle3D = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    map.easeTo({
      pitch: next ? 48 : 0,
      bearing: next ? -12 : 0,
      duration: 520,
    });
  };

  const pointCount = isEventsMode ? events.length : venues.length;

  // Clamp hover tooltip inside map container bounds
  const tooltipStyle = useMemo(() => {
    if (!hoveredPin || !containerRef.current) return null;
    const w = containerRef.current.clientWidth;
    const cardW = 248;
    const clampedX = Math.max(cardW / 2 + 12, Math.min(w - cardW / 2 - 12, hoveredPin.x));
    const placeBelow = hoveredPin.y < 110;
    return {
      left: `${clampedX}px`,
      top: `${placeBelow ? hoveredPin.y + 18 : hoveredPin.y - 16}px`,
      transform: placeBelow ? 'translate(-50%, 0%)' : 'translate(-50%, -100%)',
    };
  }, [hoveredPin]);

  return (
    <div className="relative w-full h-full bg-[#07070D]">
      <div ref={containerRef} className="w-full h-full" />

      {!compact && (
        <>
          {/* Top-Left Live Count Pill (Shifts cleanly right of any open Detail Sheet!) */}
          <div
            style={{ left: `${leftInsetPx + 14}px` }}
            className="absolute top-3.5 z-10 px-3 py-1.5 rounded-full bg-zinc-950/85 backdrop-blur-xl border border-white/12 text-xs text-zinc-200 inline-flex items-center gap-1.5 shadow-xl pointer-events-none transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <MapPin className="w-3.5 h-3.5 text-violet-400" />
            <span className="font-semibold text-white">{cityLabel || t.homeExp.hero.cityAll}</span>
            <span className="text-zinc-400">· {pointCount}</span>
          </div>

          {/* Right-Side Floating Map Controls (GPS, Zoom +/−, 3D Tilt) */}
          <div className="absolute right-3.5 top-16 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={handleLocateMe}
              title={tp('Mein Standort')}
              aria-label={tp('Mein Standort')}
              className={`w-9 h-9 rounded-xl backdrop-blur-xl border flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                userCoords?.isGps
                  ? 'bg-sky-500/20 border-sky-400/40 text-sky-300 hover:bg-sky-500/30'
                  : 'bg-zinc-950/85 border-white/12 text-zinc-200 hover:text-white hover:border-white/25'
              }`}
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
            </button>

            <div className="flex flex-col rounded-xl bg-zinc-950/85 backdrop-blur-xl border border-white/12 shadow-xl overflow-hidden divide-y divide-white/10">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn({ duration: 240 })}
                aria-label="Zoom in"
                className="w-9 h-8 flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut({ duration: 240 })}
                aria-label="Zoom out"
                className="w-9 h-8 flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggle3D}
              title={tp('3D-Ansicht')}
              aria-label={tp('3D-Ansicht')}
              className={`w-9 h-9 rounded-xl backdrop-blur-xl border text-[11px] font-bold tracking-tight flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                is3D
                  ? 'bg-violet-600 border-violet-400/50 text-white shadow-violet-600/35'
                  : 'bg-zinc-950/85 border-white/12 text-zinc-200 hover:text-white hover:border-white/25'
              }`}
            >
              3D
            </button>
          </div>

          {/* Bottom-Left Subtle Crowd Status Legend (Desktop/Tablet) */}
          {!isEventsMode && (
            <div
              style={{ left: `${leftInsetPx + 14}px` }}
              className="hidden sm:inline-flex absolute bottom-4 z-10 items-center gap-3 px-3 py-1.5 rounded-full bg-zinc-950/80 backdrop-blur-xl border border-white/10 text-[11px] text-zinc-300 shadow-xl pointer-events-none transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {tp('Entspannt')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                {tp('Gut besucht')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-orange-400" />
                {tp('Voll')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                {tp('Stopp')}
              </span>
            </div>
          )}

          {/* Desktop Hover Preview Tooltip */}
          {hoveredPin && tooltipStyle && (hoveredPin.venue || hoveredPin.event) && (
            <div
              style={tooltipStyle}
              className="hidden md:block absolute z-30 w-[248px] rounded-2xl bg-zinc-950/95 backdrop-blur-xl border border-white/15 p-2.5 shadow-2xl shadow-black/70 pointer-events-none"
            >
              {hoveredPin.venue && (
                <div className="flex items-center gap-2.5">
                  <img
                    src={
                      hoveredPin.venue.coverImageUrl ||
                      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=200&q=70'
                    }
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      {hoveredPin.venue.name}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-300">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: CROWD_HEX[hoveredPin.venue.crowdLevel] || '#34d399',
                        }}
                      />
                      <span className="truncate">
                        {hoveredPin.venue.waitMinutes > 0
                          ? `~${hoveredPin.venue.waitMinutes} min`
                          : t.homeExp.discover.noWaitShort}
                      </span>
                      {hoveredPin.venue.averageRating > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-amber-400 ml-auto shrink-0">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {hoveredPin.venue.averageRating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    {hoveredPin.venue.happyHour?.enabled && (
                      <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                        <Sparkles className="w-2.5 h-2.5" />
                        Happy Hour
                      </div>
                    )}
                  </div>
                </div>
              )}

              {hoveredPin.event && (
                <div className="flex items-center gap-2.5">
                  <img
                    src={
                      hoveredPin.event.coverImageUrl ||
                      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=200&q=70'
                    }
                    alt=""
                    className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">
                      {hoveredPin.event.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-violet-300 truncate">
                      {hoveredPin.event.venueName}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bottom-Right In-App Live Route Controls (Walk / Drive / Public Transit) */}
          {activeVenue?.lat != null && activeVenue?.lng != null && (
            <div className="absolute bottom-4 right-3.5 z-20 flex flex-col items-end gap-2">
              {routeMode ? (
                <div className="rounded-2xl bg-zinc-950/92 backdrop-blur-xl border border-white/15 p-2 shadow-2xl shadow-black/60 flex flex-col gap-2 max-w-[calc(100vw-2rem)]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRouteMode('foot')}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        routeMode === 'foot'
                          ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Footprints className="w-3.5 h-3.5" />
                      {tp('Zu Fuß')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRouteMode('driving')}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        routeMode === 'driving'
                          ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                          : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Car className="w-3.5 h-3.5" />
                      {tp('Auto')}
                    </button>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${activeVenue.lat},${activeVenue.lng}&travelmode=transit`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
                    >
                      <TrainFront className="w-3.5 h-3.5 text-amber-400" />
                      {tp('Öffis')}
                    </a>
                    <button
                      type="button"
                      onClick={() => setRouteMode(null)}
                      aria-label={tp('Schließen')}
                      className="ml-1 w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="px-2 pb-0.5 flex items-center justify-between gap-3 text-xs">
                    {routeInfo?.loading ? (
                      <span className="inline-flex items-center gap-1.5 text-zinc-400">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
                        {tp('Route wird berechnet...')}
                      </span>
                    ) : routeInfo ? (
                      <div className="flex items-center gap-2 text-zinc-200">
                        <span className="font-bold text-white">{routeInfo.durationMin} min</span>
                        <span className="text-zinc-500">·</span>
                        <span>{routeInfo.distanceKm.toFixed(1).replace('.', ',')} km</span>
                        {routeInfo.fromCenter && (
                          <span className="text-[11px] text-zinc-400">({tp('ab Zentrum')})</span>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRouteMode('foot')}
                    className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xl shadow-violet-600/35 transition-colors cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {tp('Route anzeigen')}
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeVenue.lat},${activeVenue.lng}&travelmode=transit`}
                    target="_blank"
                    rel="noreferrer"
                    title={tp('Öffis')}
                    className="px-3 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur-xl border border-white/15 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xl transition-colors"
                  >
                    <TrainFront className="w-3.5 h-3.5 text-amber-400" />
                    <span className="hidden sm:inline">{tp('Öffis')}</span>
                  </a>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
