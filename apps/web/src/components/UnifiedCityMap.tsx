import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { ExternalLink, MapPin } from 'lucide-react';
import type { EventDTO, VenueListItemDTO } from '@clubify/shared';
import { CITY_COORDS, useApp } from '../lib/context';

// Ensure MapLibre's module WebWorker resolves to a real JS asset in Vite/Vercel production builds
maplibregl.setWorkerUrl(maplibreWorkerUrl);

const CROWD_HEX: Record<string, string> = {
  chill: '#34d399',
  busy: '#fbbf24',
  packed: '#fb923c',
  full: '#f43f5e',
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

const SOURCE_ID = 'clubify-points';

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
  const { theme, t } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const [mapReadyTick, setMapReadyTick] = useState(0);
  const activeMarkerRef = useRef<maplibregl.Marker | null>(null);
  const onSelectVenueRef = useRef(onSelectVenue);
  const onSelectEventRef = useRef(onSelectEvent);
  const eventsByIdRef = useRef<Map<number, EventDTO>>(new Map());
  const lastCityKeyRef = useRef<string>('');

  onSelectVenueRef.current = onSelectVenue;
  onSelectEventRef.current = onSelectEvent;

  const isEventsMode = events.length > 0;
  const activeVenue = !isEventsMode
    ? venues.find((v) => v.slug === activeVenueSlug) || null
    : null;
  const fallbackCoords = (cityLabel && CITY_COORDS[cityLabel]) || { lat: 48.2082, lng: 16.3738 };

  // Build GeoJSON FeatureCollection for GPU clustering & collision-free labels
  const geojson = useMemo(() => {
    eventsByIdRef.current = new Map(events.map((e) => [e.id, e]));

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

  // 1. Mount MapLibre ONCE with native GPU clustering + non-overlapping symbol labels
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

      for (const layerId of ['clusters', 'unclustered-point', 'unclustered-label']) {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer';
        });
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = '';
        });
      }
    });

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.resize()) : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro?.disconnect();
      activeMarkerRef.current?.remove();
      activeMarkerRef.current = null;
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

  // 3. Active venue pulsing beacon marker (always crisp on top!)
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

  // 4. Smoothly center camera in the exact VISIBLE map region (never hidden under Cards or Sheet!)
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
      // Compute clean median/mean center + zoom so split-mode padding > 50% NEVER breaks MapLibre fitBounds!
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

  const pointCount = isEventsMode ? events.length : venues.length;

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

          {/* Bottom-Right Route Button when a Venue is Selected */}
          {activeVenue?.lat != null && activeVenue?.lng != null && (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${activeVenue.lat},${activeVenue.lng}`}
              target="_blank"
              rel="noreferrer"
              className="absolute bottom-4 right-4 z-10 px-3.5 py-2 rounded-xl bg-zinc-950/90 hover:bg-violet-600 backdrop-blur-xl border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xl transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t.venues.openDirections}
            </a>
          )}
        </>
      )}
    </div>
  );
}
