import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as maplibregl from 'maplibre-gl';
import {
  MapPin,
  Music2,
  Wine,
  Calendar,
  Star,
  Search,
  X,
  Filter,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { EventDTO, VenueListItemDTO } from '@clubify/shared';
import { CITY_COORDS, useApp } from '../lib/context';

interface MapLibreViewProps {
  clubs: VenueListItemDTO[];
  bars: VenueListItemDTO[];
  events: EventDTO[];
  heightClass?: string;
}

const CROWD_LABELS: Record<string, { label: string; color: string }> = {
  chill: { label: 'Entspannt', color: '#10b981' },
  busy: { label: 'Gut gefüllt', color: '#f59e0b' },
  packed: { label: 'Lange Schlange', color: '#f97316' },
  full: { label: 'Einlassstopp', color: '#ef4444' },
};

const ICON_SVG: Record<string, string> = {
  club: '<path d="M9 18V5l12-2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
  bar: '<path d="M8 22h8M7 10h10M12 15v7M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  event: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};

export function MapLibreView({ clubs, bars, events, heightClass = 'h-[calc(100vh-4rem)]' }: MapLibreViewProps) {
  const { theme, selectedCity, setSelectedCity, globalSearch, setGlobalSearch } = useApp();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Record<string, maplibregl.Marker>>({});

  const [filter, setFilter] = useState<'all' | 'clubs' | 'bars' | 'events'>('all');
  const [showOpenNow, setShowOpenNow] = useState(false);
  const [showHappyHour, setShowHappyHour] = useState(false);
  const searchQuery = globalSearch;
  const setSearchQuery = setGlobalSearch;
  const [selected, setSelected] = useState<any | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const items = useMemo(() => {
    let list: any[] = [];
    if (filter === 'all' || filter === 'clubs') {
      clubs.forEach((c) => {
        if (c.lat && c.lng) list.push({ ...c, mapType: 'club', color: '#8b5cf6' });
      });
    }
    if (filter === 'all' || filter === 'bars') {
      bars.forEach((b) => {
        if (b.lat && b.lng) list.push({ ...b, mapType: 'bar', color: '#ec4899' });
      });
    }
    if (filter === 'all' || filter === 'events') {
      events.forEach((e) => {
        if (e.venueLat && e.venueLng) {
          list.push({
            ...e,
            name: e.title,
            lat: e.venueLat,
            lng: e.venueLng,
            address: e.venueAddress,
            city: e.venueCity,
            mapType: 'event',
            color: '#f59e0b',
          });
        }
      });
    }

    if (showOpenNow) list = list.filter((x) => x.mapType === 'event' || x.isOpenNow);
    if (showHappyHour) list = list.filter((x) => Boolean(x.happyHour?.enabled));
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (x) =>
          x.name.toLowerCase().includes(q) ||
          (x.city || '').toLowerCase().includes(q) ||
          (x.musicGenres || []).some((g: string) => g.toLowerCase().includes(q)) ||
          (x.drinkTypes || []).some((d: string) => d.toLowerCase().includes(q))
      );
    }

    // Spiderfier offset for overlapping coordinates (exact clubify-v3 technique)
    const groups: Record<string, any[]> = {};
    list.forEach((item) => {
      const key = `${Number(item.lat).toFixed(5)},${Number(item.lng).toFixed(5)}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    const out: any[] = [];
    Object.values(groups).forEach((grp) => {
      if (grp.length === 1) out.push(grp[0]);
      else {
        grp.forEach((item, idx) => {
          const angle = (idx / grp.length) * Math.PI * 2;
          const r = 0.00018;
          out.push({
            ...item,
            lat: Number(item.lat) + Math.cos(angle) * r,
            lng: Number(item.lng) + Math.sin(angle) * r,
          });
        });
      }
    });
    return out;
  }, [clubs, bars, events, filter, showOpenNow, showHappyHour, searchQuery]);

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const refreshMarkers = (map: maplibregl.Map) => {
    if (!map.getLayer('venues-clusters-hidden')) return;
    const features = map.queryRenderedFeatures({ layers: ['venues-clusters-hidden'] });
    const nextMarkers: Record<string, maplibregl.Marker> = {};

    features.forEach((f: any) => {
      const coords = (f.geometry as any).coordinates as [number, number];
      const props = f.properties as any;
      const isCluster = Boolean(props.cluster);
      const id = isCluster ? `cluster-${props.cluster_id}` : `${props.mapType}-${props.id}`;

      if (markersRef.current[id]) {
        nextMarkers[id] = markersRef.current[id];
        nextMarkers[id].setLngLat(coords);
      } else {
        const el = document.createElement('div');
        el.style.cursor = 'pointer';

        if (isCluster) {
          const colors: string[] = [];
          if (props.has_clubs) colors.push('#8b5cf6');
          if (props.has_bars) colors.push('#ec4899');
          if (props.has_events) colors.push('#f59e0b');
          const border =
            colors.length > 1
              ? `border:3px solid transparent;background:linear-gradient(#12121d,#12121d) padding-box,linear-gradient(135deg,${colors.join(',')}) border-box;`
              : `border:2.5px solid ${colors[0] || '#8b5cf6'};background:#12121d;`;

          el.innerHTML = `<div style="width:42px;height:42px;border-radius:999px;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,0.55);${border}">${props.point_count}</div>`;
          el.onclick = (e) => {
            e.stopPropagation();
            const src = map.getSource('venues') as maplibregl.GeoJSONSource;
            src
              .getClusterExpansionZoom(props.cluster_id)
              .then((z: number) => map.easeTo({ center: coords, zoom: z || map.getZoom() + 1.5, duration: 500 }))
              .catch(() => map.easeTo({ center: coords, zoom: map.getZoom() + 1.5, duration: 500 }));
          };
        } else {
          const color = props.color || '#8b5cf6';
          const highlight = props.highlight ? 'box-shadow:0 0 0 6px rgba(236,72,153,0.35),0 6px 16px rgba(0,0,0,0.5);' : 'box-shadow:0 4px 12px rgba(0,0,0,0.45);';
          el.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;">
              <div style="width:36px;height:36px;border-radius:999px;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center;color:#fff;${highlight}">
                <svg viewBox="0 0 24 24" width="17" height="17">${ICON_SVG[props.mapType] || ''}</svg>
              </div>
              <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-2px;"></div>
            </div>
          `;
          el.onclick = (e) => {
            e.stopPropagation();
            const found = itemsRef.current.find((x) => String(x.id) === String(props.id) && x.mapType === props.mapType);
            if (found) setSelected(found);
          };
        }

        const marker = new maplibregl.Marker({ element: el }).setLngLat(coords).addTo(map);
        nextMarkers[id] = marker;
      }
    });

    Object.keys(markersRef.current).forEach((k) => {
      if (!nextMarkers[k]) {
        markersRef.current[k].remove();
        delete markersRef.current[k];
      }
    });
    markersRef.current = nextMarkers;
  };

  useEffect(() => {
    if (!containerRef.current) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markersRef.current = {};
      setMapLoaded(false);
    }

    const styleUrl =
      theme === 'dark'
        ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
        : 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json';

    const initialCoords = selectedCity && CITY_COORDS[selectedCity] ? CITY_COORDS[selectedCity] : null;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl,
      center: initialCoords ? [initialCoords.lng, initialCoords.lat] : [13.5, 47.6],
      zoom: initialCoords ? initialCoords.zoom : 6.2,
      attributionControl: false,
      fadeDuration: 0,
    });

    map.on('load', () => {
      map.addSource('venues', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 42,
        clusterProperties: {
          has_clubs: ['any', ['==', ['get', 'mapType'], 'club']],
          has_bars: ['any', ['==', ['get', 'mapType'], 'bar']],
          has_events: ['any', ['==', ['get', 'mapType'], 'event']],
        },
      });

      map.addLayer({
        id: 'venues-clusters-hidden',
        type: 'circle',
        source: 'venues',
        paint: { 'circle-opacity': 0.01, 'circle-radius': 24 },
      });

      map.on('move', () => refreshMarkers(map));
      map.on('moveend', () => refreshMarkers(map));
      map.on('sourcedata', (e: any) => {
        if (e.sourceId === 'venues') refreshMarkers(map);
      });
      setMapLoaded(true);
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.GeolocateControl({ trackUserLocation: true }), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, [theme]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const target = selectedCity && CITY_COORDS[selectedCity] ? CITY_COORDS[selectedCity] : null;
    mapRef.current.flyTo({
      center: target ? [target.lng, target.lat] : [13.5, 47.6],
      zoom: target ? target.zoom : 6.2,
      duration: 650,
    });
  }, [selectedCity, mapLoaded]);

  useEffect(() => {
    if (!mapLoaded || !mapRef.current) return;
    const src = mapRef.current.getSource('venues') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    src.setData({
      type: 'FeatureCollection',
      features: items.map((v) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [Number(v.lng), Number(v.lat)] },
        properties: {
          id: v.id,
          mapType: v.mapType,
          color: v.color,
          highlight: Boolean(v.hasMapHighlight || v.isPromoted),
        },
      })),
    });
    const t1 = setTimeout(() => mapRef.current && refreshMarkers(mapRef.current), 150);
    const t2 = setTimeout(() => mapRef.current && refreshMarkers(mapRef.current), 450);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [items, mapLoaded]);

  const detailHref = selected
    ? selected.mapType === 'event'
      ? `/venues/${selected.venueSlug}/events/${selected.slug}`
      : selected.mapType === 'bar'
        ? `/bars/${selected.slug}`
        : `/clubs/${selected.slug}`
    : '#';

  return (
    <div className={`relative w-full ${heightClass} overflow-hidden`}>
      <div ref={containerRef} className="w-full h-full" />

      {/* Quick City Jump Pills (Top Left) */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-1.5 max-w-[75%]">
        {[
          { label: 'Wien', lng: 16.3738, lat: 48.2082 },
          { label: 'Graz', lng: 15.4395, lat: 47.0707 },
          { label: 'Salzburg', lng: 13.055, lat: 47.8095 },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => {
              setSelectedCity(c.label);
              mapRef.current?.flyTo({ center: [c.lng, c.lat], zoom: 12.5, duration: 900 });
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border backdrop-blur-xl transition-colors cursor-pointer ${
              selectedCity === c.label
                ? 'bg-violet-600 text-white border-violet-500'
                : 'bg-[#090911]/85 text-white border-white/15 hover:border-violet-400'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Selected Venue / Event Card */}
      {selected && (
        <div className="absolute bottom-28 md:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-sm rounded-3xl overflow-hidden bg-[#10101A]/95 text-white border border-white/12 shadow-2xl backdrop-blur-2xl">
          <div className="relative h-36 bg-zinc-900">
            {selected.coverImageUrl && (
              <img src={selected.coverImageUrl} alt={selected.name} className="w-full h-full object-cover" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#10101A] via-[#10101A]/40 to-transparent" />
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center border border-white/15"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <span
                className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider"
                style={{ backgroundColor: `${selected.color}30`, color: selected.color }}
              >
                {selected.mapType}
              </span>
              {selected.averageRating > 0 && (
                <span className="text-xs font-bold text-amber-400 inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {selected.averageRating}
                </span>
              )}
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <h3 className="text-lg font-bold leading-tight">{selected.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-violet-400" />
                {selected.address}, {selected.city}
              </p>
            </div>

            {selected.crowdLevel && CROWD_LABELS[selected.crowdLevel] && (
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="px-2.5 py-1 rounded-full font-bold text-white"
                  style={{ backgroundColor: `${CROWD_LABELS[selected.crowdLevel].color}30`, color: CROWD_LABELS[selected.crowdLevel].color }}
                >
                  ● {CROWD_LABELS[selected.crowdLevel].label}
                </span>
                {selected.waitMinutes > 0 && (
                  <span className="text-zinc-400 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> ~{selected.waitMinutes} Min.
                  </span>
                )}
              </div>
            )}

            <Link
              to={detailHref}
              className="block w-full py-3 rounded-2xl club-gradient text-white text-center text-sm font-bold shadow-lg shadow-violet-500/25"
            >
              Details & Buchen →
            </Link>
          </div>
        </div>
      )}

      {/* Floating Glass Filter Dock (Bottom) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[calc(100%-1.5rem)] max-w-fit rounded-2xl bg-[#090911]/90 text-white border border-white/12 backdrop-blur-2xl p-2 shadow-2xl flex flex-wrap items-center justify-center gap-2">
        <div className="relative flex-1 min-w-[160px] md:hidden">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Clubs, Bars, Genres..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/8 text-sm text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'Alle', icon: Filter },
            { id: 'clubs', label: 'Clubs', icon: Music2 },
            { id: 'bars', label: 'Bars', icon: Wine },
            { id: 'events', label: 'Events', icon: Calendar },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id as any)}
                className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  filter === f.id ? 'club-gradient text-white' : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {f.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowOpenNow((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${
              showOpenNow ? 'bg-emerald-500 text-white' : 'text-zinc-300 hover:bg-white/10'
            }`}
          >
            Geöffnet
          </button>
          <button
            type="button"
            onClick={() => setShowHappyHour((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-all ${
              showHappyHour ? 'bg-amber-400 text-black' : 'text-zinc-300 hover:bg-white/10'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Happy Hour
          </button>
        </div>
      </div>
    </div>
  );
}
