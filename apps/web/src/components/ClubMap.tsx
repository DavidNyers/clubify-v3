import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { VenueListItemDTO } from '@clubify/shared';

interface ClubMapProps {
  venues: Pick<
    VenueListItemDTO,
    'id' | 'name' | 'slug' | 'address' | 'city' | 'lat' | 'lng' | 'hasMapHighlight' | 'isPromoted' | 'averageRating'
  >[];
  heightClass?: string;
  onSelectSlug?: (slug: string) => void;
  zoom?: number;
}

export function ClubMap({ venues, heightClass = 'h-80', onSelectSlug, zoom = 13 }: ClubMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const valid = venues.filter((v) => typeof v.lat === 'number' && typeof v.lng === 'number');
    const center: [number, number] = valid.length
      ? [valid[0].lat!, valid[0].lng!]
      : [48.2082, 16.3738]; // Vienna default

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, { zoomControl: true }).setView(center, zoom);
    mapRef.current = map;

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const bounds: L.LatLngExpression[] = [];

    valid.forEach((v) => {
      const highlighted = v.hasMapHighlight || v.isPromoted;
      const icon = L.divIcon({
        className: 'clubify-marker',
        html: `<div class="${
          highlighted ? 'promo-pin' : ''
        }" style="width:${highlighted ? 34 : 26}px;height:${highlighted ? 34 : 26}px;border-radius:9999px;background:${
          highlighted
            ? 'linear-gradient(135deg,#8B5CF6,#EC4899)'
            : '#8B5CF6'
        };border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:12px;box-shadow:0 6px 18px rgba(0,0,0,0.45);">${
          highlighted ? '★' : '●'
        }</div>`,
        iconSize: [highlighted ? 34 : 26, highlighted ? 34 : 26],
        iconAnchor: [highlighted ? 17 : 13, highlighted ? 17 : 13],
      });

      const marker = L.marker([v.lat!, v.lng!], { icon }).addTo(map);
      const popupHtml = `
        <div style="padding:12px 14px;min-width:190px;font-family:inherit;">
          <div style="font-weight:800;font-size:14px;margin-bottom:3px;">${v.name}</div>
          <div style="font-size:12px;opacity:0.75;margin-bottom:8px;">${v.address}, ${v.city}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;">
            <span style="color:#a78bfa;font-weight:700;">★ ${v.averageRating || 'Neu'}</span>
            ${
              onSelectSlug
                ? `<button data-slug="${v.slug}" style="background:#8b5cf6;color:white;border:none;border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer;">Details →</button>`
                : ''
            }
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.on('popupopen', (e) => {
        const btn = e.popup.getElement()?.querySelector('button[data-slug]');
        if (btn && onSelectSlug) {
          btn.addEventListener('click', () => onSelectSlug(v.slug));
        }
      });
      bounds.push([v.lat!, v.lng!]);
    });

    if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36] });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [venues, zoom, onSelectSlug]);

  return (
    <div
      ref={containerRef}
      className={`${heightClass} w-full rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 z-0`}
    />
  );
}
