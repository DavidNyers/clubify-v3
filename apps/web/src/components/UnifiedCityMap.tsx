import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  ArrowLeft,
  ArrowUp,
  Car,
  CarTaxiFront,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  CornerUpRight,
  ExternalLink,
  Flag,
  Footprints,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Minus,
  Navigation,
  Plus,
  QrCode,
  RotateCcw,
  Share2,
  Sparkles,
  Star,
  TrainFront,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  localizeClubifyPhrase,
  type EventDTO,
  type VenueListItemDTO,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { CITY_COORDS, haversineKm, useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';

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

const SPEECH_LANG: Record<string, string> = {
  de: 'de-DE',
  en: 'en-US',
  es: 'es-ES',
  it: 'it-IT',
  fr: 'fr-FR',
};

const PREFERRED_VOICE_PATTERNS: Record<string, RegExp[]> = {
  de: [
    /katja.*natural/i,
    /amala.*natural/i,
    /conrad.*natural/i,
    /google deutsch/i,
    /(anna|petra|viktor|markus).*(premium|enhanced|siri)/i,
    /siri/i,
  ],
  en: [
    /(aria|jenny|ava|andrew).*natural/i,
    /google us english/i,
    /google uk english/i,
    /(ava|samantha|allison|daniel).*(premium|enhanced|siri)/i,
    /siri/i,
  ],
  es: [
    /(elvira|alvaro).*natural/i,
    /google espa/i,
    /(monica|mónica|jorge).*(premium|enhanced|siri)/i,
  ],
  it: [
    /(elsa|isabella|diego).*natural/i,
    /google italiano/i,
    /(alice|federica|luca).*(premium|enhanced|siri)/i,
  ],
  fr: [
    /(denise|henri).*natural/i,
    /google fran/i,
    /(audrey|thomas|amélie).*(premium|enhanced|siri)/i,
  ],
};

function pickBestVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const langPrefix = lang.toLowerCase();
  const candidates = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  if (!candidates.length) return null;

  const patterns = PREFERRED_VOICE_PATTERNS[langPrefix] || [];
  let bestVoice = candidates[0];
  let bestScore = -Infinity;

  for (const voice of candidates) {
    let score = 0;
    const name = voice.name;

    // Ranked top-rated neural voices for this language
    patterns.forEach((rx, idx) => {
      if (rx.test(name)) score += 100 - idx * 12;
    });

    // General quality signals
    if (/natural|neural|premium|enhanced|wavenet/i.test(name)) score += 45;
    if (/online|google|siri/i.test(name)) score += 30;
    if (!voice.localService) score += 10; // Cloud neural voices usually sound much clearer
    if (/hedda|stefan|espeak|compact|desktop/i.test(name)) score -= 35; // Penalize robotic legacy SAPI5 voices

    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

interface UnifiedCityMapProps {
  venues: VenueListItemDTO[];
  events?: EventDTO[];
  activeVenueSlug?: string | null;
  hoveredVenueSlug?: string | null;
  cityLabel?: string;
  compact?: boolean;
  leftInsetPx?: number;
  autoRouteTick?: number;
  onClearRoute?: () => void;
  onSelectVenue: (slug: string) => void;
  onSelectEvent?: (ev: EventDTO) => void;
}

type RouteMode = 'foot' | 'driving' | 'transit';

interface TransitLeg {
  id: number;
  mode: string;
  routeName: string;
  headsign: string;
  fromName: string;
  toName: string;
  fromStopId?: string;
  fromTrack?: string;
  toTrack?: string;
  fromCoord?: [number, number];
  toCoord?: [number, number];
  midCoord?: [number, number];
  startTime: string;
  endTime: string;
  durationMin: number;
  distanceM?: number;
  color: string;
  intermediateStops?: string[];
  intermediateStopDetails?: Array<{ name: string; time?: string }>;
  boardingPos?: 'front' | 'middle' | 'back';
  exitHint?: string;
}

interface NavStep {
  id: number;
  type: string;
  modifier: string;
  street: string;
  instruction?: string;
  exitBadge?: string;
  distanceM: number;
  durationS: number;
  location: [number, number]; // [lng, lat]
}

interface RouteOption {
  durationMin: number;
  distanceKm: number;
  steps: NavStep[];
  coords: Array<[number, number]>;
  features: GeoJSON.Feature[];
  transitLegs?: TransitLeg[];
  label?: string;
}

interface RouteInfo {
  durationMin: number;
  distanceKm: number;
  loading: boolean;
  fromCenter: boolean;
  steps: NavStep[];
  transitLegs?: TransitLeg[];
  options?: RouteOption[];
}

interface HoveredPinState {
  venue?: VenueListItemDTO;
  event?: EventDTO;
  x: number;
  y: number;
}

const SOURCE_ID = 'clubify-points';
const ROUTE_SOURCE_ID = 'clubify-route';
const ROUTE_NEXT_SOURCE_ID = 'clubify-route-next';

function pickBranchLabelCoord(
  coords: Array<[number, number]>,
  referenceCoords: Array<[number, number]> | null
): [number, number] | null {
  if (!coords.length) return null;
  if (!referenceCoords || referenceCoords.length < 2) {
    return coords[Math.floor(coords.length * 0.45)] || coords[0];
  }
  let bestCoord = coords[Math.floor(coords.length * 0.5)];
  let bestMinDist = -1;
  const start = Math.max(1, Math.floor(coords.length * 0.16));
  const end = Math.min(coords.length - 1, Math.ceil(coords.length * 0.84));
  const step = Math.max(1, Math.floor((end - start) / 14));
  const refStep = Math.max(1, Math.floor(referenceCoords.length / 24));
  for (let i = start; i <= end; i += step) {
    const [lng, lat] = coords[i];
    let minD = Infinity;
    for (let j = 0; j < referenceCoords.length; j += refStep) {
      const [rlng, rlat] = referenceCoords[j];
      const d = (lng - rlng) * (lng - rlng) + (lat - rlat) * (lat - rlat);
      if (d < minD) minD = d;
    }
    if (minD > bestMinDist) {
      bestMinDist = minD;
      bestCoord = [lng, lat];
    }
  }
  return bestCoord;
}

function escapeHtmlBasic(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderRouteOverlaysOnMap(params: {
  map: maplibregl.Map;
  options: RouteOption[];
  selectedIdx: number;
  isLiveNav: boolean;
  markersRef: React.MutableRefObject<maplibregl.Marker[]>;
  routeCoordsRef: React.MutableRefObject<Array<[number, number]>>;
  onSelectOption: (idx: number) => void;
}) {
  const { map, options, selectedIdx, isLiveNav, markersRef, routeCoordsRef, onSelectOption } = params;
  const chosen = options[selectedIdx] || options[0];
  if (!chosen) return;

  const src = map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
  const altFeatures: GeoJSON.Feature[] = [];
  if (!isLiveNav) {
    options.forEach((opt, i) => {
      if (i === selectedIdx) return;
      altFeatures.push({
        type: 'Feature',
        properties: { lineColor: '#64748b', isAlt: 1, isTransitWalk: 0 },
        geometry: { type: 'LineString', coordinates: opt.coords },
      });
    });
  }

  src?.setData({
    type: 'FeatureCollection',
    features: [...altFeatures, ...chosen.features],
  });
  routeCoordsRef.current = chosen.coords;

  markersRef.current.forEach((m) => m.remove());
  markersRef.current = [];

  // 1. Clean Transit Line Badges + Unified Transfer/Station Labels
  if (chosen.transitLegs) {
    const rideLegs = chosen.transitLegs.filter((l) => l.mode !== 'WALK');
    rideLegs.forEach((leg, idx) => {
      // Compact colored line badge directly on the leg midpoint (e.g. [U1] on red line)
      if (leg.midCoord) {
        const lineEl = document.createElement('div');
        lineEl.className = 'pointer-events-none z-20';
        lineEl.innerHTML = `<span style="background:${leg.color}" class="inline-block px-1.5 py-0.5 rounded text-[10px] font-extrabold text-white shadow-md border border-black/35 leading-none">${escapeHtmlBasic(leg.routeName)}</span>`;
        markersRef.current.push(
          new maplibregl.Marker({ element: lineEl, anchor: 'center' }).setLngLat(leg.midCoord).addTo(map)
        );
      }

      const prevLeg = idx > 0 ? rideLegs[idx - 1] : null;
      const isTransferFromPrev =
        prevLeg &&
        (prevLeg.toName === leg.fromName ||
          (prevLeg.toCoord &&
            leg.fromCoord &&
            Math.hypot(prevLeg.toCoord[0] - leg.fromCoord[0], prevLeg.toCoord[1] - leg.fromCoord[1]) < 0.0022));

      if (leg.fromCoord) {
        if (isTransferFromPrev && prevLeg) {
          // Combined clean transfer pill like Google Maps: "Stephansplatz [U3 ▸ U1]"
          const xferEl = document.createElement('div');
          xferEl.className = 'flex flex-col items-start gap-0.5 pointer-events-none z-25 -translate-y-1';
          const cleanName = escapeHtmlBasic(leg.fromName.replace(/^Wien\s+/, ''));
          xferEl.innerHTML = `<span class="text-[11px] font-bold text-white whitespace-nowrap drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)]">${cleanName}</span><div class="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-zinc-950/90 border border-white/15 shadow-lg"><span style="background:${prevLeg.color}" class="px-1 py-0.5 rounded-[3px] text-[9px] font-extrabold text-white leading-none">${escapeHtmlBasic(prevLeg.routeName)}</span><span class="text-[9px] text-zinc-300 leading-none">▸</span><span style="background:${leg.color}" class="px-1 py-0.5 rounded-[3px] text-[9px] font-extrabold text-white leading-none">${escapeHtmlBasic(leg.routeName)}</span></div>`;
          markersRef.current.push(
            new maplibregl.Marker({ element: xferEl, anchor: 'bottom-left', offset: [6, -4] })
              .setLngLat(leg.fromCoord)
              .addTo(map)
          );
        } else {
          // First boarding stop clean label
          const stopEl = document.createElement('div');
          stopEl.className = 'pointer-events-none z-20';
          const cleanName = escapeHtmlBasic(leg.fromName.replace(/^Wien\s+/, ''));
          stopEl.innerHTML = `<span class="text-[11px] font-semibold text-zinc-100 whitespace-nowrap drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)]">${cleanName}</span>`;
          markersRef.current.push(
            new maplibregl.Marker({ element: stopEl, anchor: 'right', offset: [-8, 0] })
              .setLngLat(leg.fromCoord)
              .addTo(map)
          );
        }
      }

      // Final alighting stop label
      if (idx === rideLegs.length - 1 && leg.toCoord) {
        const endEl = document.createElement('div');
        endEl.className = 'pointer-events-none z-20';
        const cleanName = escapeHtmlBasic(leg.toName.replace(/^Wien\s+/, ''));
        endEl.innerHTML = `<span class="text-[11px] font-semibold text-zinc-100 whitespace-nowrap drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.95)]">${cleanName}</span>`;
        markersRef.current.push(
          new maplibregl.Marker({ element: endEl, anchor: 'left', offset: [8, 0] })
            .setLngLat(leg.toCoord)
            .addTo(map)
        );
      }
    });
  }

  // 2. Clickable Floating Time Callouts directly on Map Routes in Preview Phase ("34 min", "39 min")
  if (!isLiveNav) {
    options.slice(0, 3).forEach((opt, i) => {
      const isSelected = i === selectedIdx;
      const refCoords = isSelected
        ? options.find((_, j) => j !== i)?.coords ?? null
        : chosen.coords;
      const calloutCoord = pickBranchLabelCoord(opt.coords, refCoords);
      if (!calloutCoord) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = isSelected
        ? 'px-2 py-0.5 rounded-lg bg-blue-600 text-white border border-blue-400/50 text-[11px] font-extrabold shadow-xl whitespace-nowrap cursor-pointer pointer-events-auto z-30'
        : 'px-2 py-0.5 rounded-lg bg-zinc-900/95 hover:bg-zinc-800 text-zinc-100 border border-white/25 text-[11px] font-bold shadow-lg whitespace-nowrap cursor-pointer pointer-events-auto z-25 transition-colors';
      btn.textContent = `${opt.durationMin} min`;
      btn.onclick = (ev) => {
        ev.stopPropagation();
        onSelectOption(i);
      };
      markersRef.current.push(
        new maplibregl.Marker({ element: btn, anchor: 'bottom', offset: [0, -6] })
          .setLngLat(calloutCoord)
          .addTo(map)
      );
    });
  }
}

function bearingDeg(from: [number, number], to: [number, number]): number {
  const [lng1, lat1] = from;
  const [lng2, lat2] = to;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/**
 * Slices a route polyline by EXACT meters before & after a turn vertex,
 * interpolating endpoints so the white turn highlight ALWAYS wraps cleanly around the corner!
 */
function sliceRouteByMeters(
  coords: Array<[number, number]>,
  centerIdx: number,
  backMeters: number,
  forwardMeters: number
): Array<[number, number]> {
  if (coords.length < 2 || centerIdx < 0 || centerIdx >= coords.length) return [];

  const backPts: Array<[number, number]> = [];
  let remBack = backMeters;
  for (let i = centerIdx; i > 0 && remBack > 0; i--) {
    const a = coords[i];
    const b = coords[i - 1];
    const segM = haversineKm(a[1], a[0], b[1], b[0]) * 1000;
    if (segM <= 0.1) continue;
    if (segM >= remBack) {
      const ratio = remBack / segM;
      backPts.unshift([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio]);
      remBack = 0;
    } else {
      backPts.unshift(b);
      remBack -= segM;
    }
  }

  const fwdPts: Array<[number, number]> = [];
  let remFwd = forwardMeters;
  for (let i = centerIdx; i < coords.length - 1 && remFwd > 0; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const segM = haversineKm(a[1], a[0], b[1], b[0]) * 1000;
    if (segM <= 0.1) continue;
    if (segM >= remFwd) {
      const ratio = remFwd / segM;
      fwdPts.push([a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio]);
      remFwd = 0;
    } else {
      fwdPts.push(b);
      remFwd -= segM;
    }
  }

  return [...backPts, coords[centerIdx], ...fwdPts];
}

function getDynamicNavCamera(mode: RouteMode | null, speedKmh: number): { zoom: number; pitch: number } {
  if (mode !== 'driving') {
    return { zoom: 17.5, pitch: 52 };
  }
  if (speedKmh > 90) return { zoom: 14.6, pitch: 42 };
  if (speedKmh > 55) return { zoom: 15.5, pitch: 46 };
  if (speedKmh > 25) return { zoom: 16.4, pitch: 50 };
  return { zoom: 17.3, pitch: 54 };
}

function parseOsmMaxSpeed(raw: string | undefined): number | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();
  const numMatch = s.match(/^(\d{2,3})/);
  if (numMatch) {
    const val = Number(numMatch[1]);
    return val >= 10 && val <= 160 ? val : null;
  }
  if (s.includes('urban') || s.includes('city')) return 50;
  if (s.includes('rural')) return 100;
  if (s.includes('motorway')) return 130;
  return null;
}

function pointLineDistMeters(
  pt: [number, number],
  a: [number, number],
  b: [number, number]
): number {
  const latMid = ((a[1] + b[1]) / 2) * (Math.PI / 180);
  const mx = 111_320 * Math.cos(latMid);
  const my = 110_540;
  const px = (pt[0] - a[0]) * mx;
  const py = (pt[1] - a[1]) * my;
  const dx = (b[0] - a[0]) * mx;
  const dy = (b[1] - a[1]) * my;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.01) return Math.hypot(px, py);
  const t = Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq));
  return Math.hypot(px - t * dx, py - t * dy);
}

// Removes indoor escalator/stairwell zigzags ("Würstel") from transit walk polylines
function simplifyPathMeters(coords: Array<[number, number]>, toleranceM = 12): Array<[number, number]> {
  if (coords.length <= 2) return coords;
  let maxDist = 0;
  let maxIdx = 0;
  const end = coords.length - 1;
  for (let i = 1; i < end; i++) {
    const d = pointLineDistMeters(coords[i], coords[0], coords[end]);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }
  if (maxDist > toleranceM) {
    const left = simplifyPathMeters(coords.slice(0, maxIdx + 1), toleranceM);
    const right = simplifyPathMeters(coords.slice(maxIdx), toleranceM);
    return [...left.slice(0, -1), ...right];
  }
  return [coords[0], coords[end]];
}

// Compute Front / Middle / Back car guidance from train arrival bearing vs station exit walk vector
function computeBoardingPosition(
  transitCoords: Array<[number, number]>,
  nextWalkCoords: Array<[number, number]>,
  stationCoord?: [number, number]
): 'front' | 'middle' | 'back' | undefined {
  if (transitCoords.length < 2 || nextWalkCoords.length < 2) return undefined;
  const arrivalStart = transitCoords[Math.max(0, transitCoords.length - 4)];
  const arrivalEnd = transitCoords[transitCoords.length - 1];
  const exitOrigin = stationCoord || arrivalEnd;

  // Pick a point ~60–150m along the exit walk (past station stairs/escalators!)
  let exitTarget = nextWalkCoords[nextWalkCoords.length - 1];
  for (const pt of nextWalkCoords) {
    const d = haversineKm(exitOrigin[1], exitOrigin[0], pt[1], pt[0]) * 1000;
    if (d >= 60) {
      exitTarget = pt;
      break;
    }
  }

  if (haversineKm(arrivalStart[1], arrivalStart[0], arrivalEnd[1], arrivalEnd[0]) * 1000 < 20) return undefined;
  if (haversineKm(exitOrigin[1], exitOrigin[0], exitTarget[1], exitTarget[0]) * 1000 < 20) return undefined;

  const trainBearing = bearingDeg(arrivalStart, arrivalEnd);
  const exitBearing = bearingDeg(exitOrigin, exitTarget);
  const diff = Math.abs(((exitBearing - trainBearing + 540) % 360) - 180);

  if (diff <= 55) return 'front';
  if (diff >= 125) return 'back';
  return 'middle';
}

function formatMeters(m: number): string {
  if (m < 1000) {
    const rounded =
      m >= 300
        ? Math.round(m / 50) * 50
        : m >= 50
          ? Math.round(m / 10) * 10
          : Math.max(5, Math.round(m / 5) * 5);
    return `${rounded} m`;
  }
  return `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

function formatSpokenDistance(m: number, lang: string): string {
  if (m < 1000) {
    const rounded = m < 50 ? Math.max(5, Math.round(m / 5) * 5) : Math.round(m / 10) * 10;
    if (lang === 'de') return `${rounded} Metern`;
    if (lang === 'es') return `${rounded} metros`;
    if (lang === 'it') return `${rounded} metri`;
    if (lang === 'fr') return `${rounded} mètres`;
    return `${rounded} meters`;
  }
  const km = (m / 1000).toFixed(1);
  const kmComma = km.replace('.', ',');
  if (lang === 'de') return `${kmComma} Kilometern`;
  if (lang === 'es') return `${kmComma} kilómetros`;
  if (lang === 'it') return `${kmComma} chilometri`;
  if (lang === 'fr') return `${kmComma} kilomètres`;
  return `${km} kilometers`;
}

function buildSpokenInstruction(step: NavStep, lang: string, tp: (s: string) => string): string {
  if (step.type === 'arrive') {
    if (lang === 'de') return 'Du hast dein Ziel erreicht.';
    if (lang === 'es') return 'Has llegado a tu destino.';
    if (lang === 'it') return 'Sei arrivato a destinazione.';
    if (lang === 'fr') return 'Vous êtes arrivé à destination.';
    return 'You have arrived at your destination.';
  }

  const label = getManeuverLabel(step, tp);
  const lowerFirst = label.charAt(0).toLowerCase() + label.slice(1);
  if (step.distanceM < 15) {
    return `${label}.`;
  }

  const dist = formatSpokenDistance(step.distanceM, lang);
  if (lang === 'de') return `In ${dist} ${lowerFirst}.`;
  if (lang === 'es') return `En ${dist}, ${lowerFirst}.`;
  if (lang === 'it') return `Tra ${dist}, ${lowerFirst}.`;
  if (lang === 'fr') return `Dans ${dist}, ${lowerFirst}.`;
  return `In ${dist}, ${lowerFirst}.`;
}

function decodePolyline(str: string, precision = 6): Array<[number, number]> {
  const factor = Math.pow(10, precision);
  const coords: Array<[number, number]> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < str.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    coords.push([lng / factor, lat / factor]);
  }
  return coords;
}

function mapValhallaManeuver(vType: number): { type: string; modifier: string } {
  if (vType === 4 || vType === 5 || vType === 6) return { type: 'arrive', modifier: 'straight' };
  if (vType === 9 || vType === 18 || vType === 20) return { type: 'turn', modifier: 'slight right' };
  if (vType === 10) return { type: 'turn', modifier: 'right' };
  if (vType === 11) return { type: 'turn', modifier: 'sharp right' };
  if (vType === 12 || vType === 13) return { type: 'turn', modifier: 'uturn' };
  if (vType === 14) return { type: 'turn', modifier: 'sharp left' };
  if (vType === 15) return { type: 'turn', modifier: 'left' };
  if (vType === 16 || vType === 19 || vType === 21) return { type: 'turn', modifier: 'slight left' };
  if (vType === 26 || vType === 27) return { type: 'roundabout', modifier: 'right' };
  return { type: 'depart', modifier: 'straight' };
}

function parseOsmTurnLanes(
  turnLanesRaw: string | undefined,
  lanesCountRaw: string | undefined,
  step: NavStep | null
): Array<{ dir: 'left' | 'straight' | 'right'; active: boolean }> | null {
  if (!step || step.type === 'arrive' || step.type === 'depart') return null;

  // 1. Prefer REAL OpenStreetMap turn:lanes data (e.g. "left|through|through;right")
  if (turnLanesRaw && turnLanesRaw.includes('|')) {
    const parts = turnLanesRaw.split('|').slice(0, 5);
    if (parts.length >= 2) {
      const wantLeft = step.modifier.includes('left');
      const wantRight = step.modifier.includes('right');
      return parts.map((raw) => {
        const p = raw.toLowerCase();
        const hasLeft = p.includes('left');
        const hasRight = p.includes('right');
        const dir: 'left' | 'straight' | 'right' =
          wantLeft && hasLeft
            ? 'left'
            : wantRight && hasRight
              ? 'right'
              : hasLeft && !p.includes('through')
                ? 'left'
                : hasRight && !p.includes('through')
                  ? 'right'
                  : 'straight';
        const active = wantLeft
          ? hasLeft
          : wantRight
            ? hasRight
            : p.includes('through') || p === '' || p === 'none';
        return { dir, active };
      });
    }
  }

  // 2. Only show lane guidance if OSM confirms >= 2 lanes OR it's a real highway exit!
  const laneCount = Number(lanesCountRaw);
  const effectiveCount =
    Number.isFinite(laneCount) && laneCount >= 2
      ? Math.min(4, Math.round(laneCount))
      : step.exitBadge
        ? 2
        : 0;

  if (effectiveCount < 2) return null;

  if (step.modifier.includes('left')) {
    return Array.from({ length: effectiveCount }, (_, i) => ({
      dir: i === 0 ? ('left' as const) : ('straight' as const),
      active: i === 0,
    }));
  }
  if (step.modifier.includes('right')) {
    return Array.from({ length: effectiveCount }, (_, i) => ({
      dir: i === effectiveCount - 1 ? ('right' as const) : ('straight' as const),
      active: i === effectiveCount - 1,
    }));
  }
  return Array.from({ length: effectiveCount }, () => ({
    dir: 'straight' as const,
    active: true,
  }));
}

function getManeuverLabel(step: NavStep, tp: (s: string) => string): string {
  if (step.instruction && step.instruction.trim()) {
    return step.instruction.replace(/\.$/, '');
  }
  const { type, modifier, street } = step;
  if (type === 'arrive') return tp('Ziel erreicht');

  let action = tp('Geradeaus weiter');
  if (type === 'roundabout' || type === 'rotary') {
    action = tp('Kreisverkehr');
  } else if (modifier === 'left') {
    action = tp('Links abbiegen');
  } else if (modifier === 'right') {
    action = tp('Rechts abbiegen');
  } else if (modifier === 'slight left') {
    action = tp('Leicht links halten');
  } else if (modifier === 'slight right') {
    action = tp('Leicht rechts halten');
  } else if (modifier === 'sharp left') {
    action = tp('Scharf links abbiegen');
  } else if (modifier === 'sharp right') {
    action = tp('Scharf rechts abbiegen');
  } else if (modifier === 'uturn') {
    action = tp('Wenden');
  }

  if (street) {
    return `${action} ${tp('auf')} ${street}`;
  }
  return action;
}

function ManeuverIcon({
  type,
  modifier,
  className = 'w-6 h-6',
}: {
  type: string;
  modifier: string;
  className?: string;
}) {
  if (type === 'arrive') return <Flag className={className} />;
  if (modifier === 'uturn' || type === 'roundabout' || type === 'rotary') {
    return <RotateCcw className={className} />;
  }
  if (modifier.includes('left')) return <CornerUpLeft className={className} />;
  if (modifier.includes('right')) return <CornerUpRight className={className} />;
  return <ArrowUp className={className} />;
}

export function UnifiedCityMap({
  venues,
  events = [],
  activeVenueSlug,
  hoveredVenueSlug,
  cityLabel,
  compact = false,
  leftInsetPx = 0,
  autoRouteTick = 0,
  onClearRoute,
  onSelectVenue,
  onSelectEvent,
}: UnifiedCityMapProps) {
  const { theme, t, language, userCoords, locating, detectNearMe, toast } = useApp();
  const navigate = useNavigate();
  const tp = useCallback((s: string) => localizeClubifyPhrase(s, language), [language]);

  const { data: mobilityConfig } = useQuery({
    queryKey: ['mobility-partners'],
    queryFn: () =>
      apiFetch<{
        uberEnabled: boolean;
        uberClientId: string;
        uberAffiliateUrl: string;
        boltEnabled: boolean;
        boltAffiliateUrl: string;
        boltPromoCode: string;
        taxiEnabled: boolean;
        taxiLabel: string;
        taxiUrl: string;
      }>('/api/v1/public/mobility-partners'),
    staleTime: 5 * 60_000,
    enabled: !compact,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const mapLoadedRef = useRef(false);
  const [mapReadyTick, setMapReadyTick] = useState(0);
  const activeMarkerRef = useRef<maplibregl.Marker | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const headingConeRef = useRef<HTMLDivElement | null>(null);
  const routeStartMarkerRef = useRef<maplibregl.Marker | null>(null);
  const turnMarkerRef = useRef<maplibregl.Marker | null>(null);
  const transitMarkersRef = useRef<maplibregl.Marker[]>([]);
  const onSelectVenueRef = useRef(onSelectVenue);
  const onSelectEventRef = useRef(onSelectEvent);
  const selectRouteOptionRef = useRef<(idx: number) => void>(() => {});
  const eventsByIdRef = useRef<Map<number, EventDTO>>(new Map());
  const venuesBySlugRef = useRef<Map<string, VenueListItemDTO>>(new Map());
  const lastCityKeyRef = useRef<string>('');
  const pendingFlyToUserRef = useRef(false);
  const lastRouteOriginRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastRerouteAtRef = useRef<number>(0);
  const followCameraRef = useRef(false);
  const hasAbsoluteCompassRef = useRef(false);
  const lastBearingUpdateRef = useRef(0);
  const smoothedHeadingRef = useRef<number | null>(null);
  const unwrappedConeDegRef = useRef<number>(0);

  const [routeMode, setRouteMode] = useState<RouteMode | null>(null);
  const [navPhase, setNavPhase] = useState<'preview' | 'active'>('preview');
  const [selectedOptionIdx, setSelectedOptionIdx] = useState(0);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [stepsExpanded, setStepsExpanded] = useState(false);
  const [transitSheetDetent, setTransitSheetDetent] = useState<'peek' | 'half' | 'full'>('peek');
  const [transitDragHeightPx, setTransitDragHeightPx] = useState<number | null>(null);
  const transitDragStartHeightRef = useRef<number>(0);
  const previewSheetRef = useRef<HTMLDivElement | null>(null);
  const [expandedTransitLegIds, setExpandedTransitLegIds] = useState<Record<number, boolean>>({});
  const [transitNextDeps, setTransitNextDeps] = useState<Record<string, string[]>>({});
  const transitDragStartYRef = useRef<number | null>(null);
  const [liveGps, setLiveGps] = useState<{
    lat: number;
    lng: number;
    heading: number | null;
    speedKmh: number;
  } | null>(null);
  const [speedLimitKmh, setSpeedLimitKmh] = useState<number | null>(null);
  const [roadLanesInfo, setRoadLanesInfo] = useState<{
    turnLanes?: string;
    lanes?: string;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'searching' | 'ready' | 'denied'>('searching');
  const [allowCenterFallback, setAllowCenterFallback] = useState(false);
  const lastSpeedLimitQueryRef = useRef<{ lat: number; lng: number; at: number } | null>(null);
  const [compassHeading, setCompassHeading] = useState<number | null>(null);
  const compassHeadingRef = useRef<number | null>(null);
  compassHeadingRef.current = compassHeading;
  const [followCamera, setFollowCamera] = useState(false);
  followCameraRef.current = followCamera;
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [navVolume, setNavVolume] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('clubify_nav_volume'));
      return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.85;
    } catch {
      return 0.85;
    }
  });
  const [hapticsEnabled, setHapticsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('clubify_nav_haptics');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const [rideMenuOpen, setRideMenuOpen] = useState(false);
  const routeCoordsRef = useRef<Array<[number, number]>>([]);
  const [rerouteTick, setRerouteTick] = useState(0);
  const [is3D, setIs3D] = useState(false);
  const [hoveredPin, setHoveredPin] = useState<HoveredPinState | null>(null);

  onSelectVenueRef.current = onSelectVenue;
  onSelectEventRef.current = onSelectEvent;

  const isEventsMode = events.length > 0;
  const activeVenue = !isEventsMode
    ? venues.find((v) => v.slug === activeVenueSlug) || null
    : null;
  const fallbackCoords = (cityLabel && CITY_COORDS[cityLabel]) || { lat: 48.2082, lng: 16.3738 };

  const isNavMode = !compact && routeMode !== null && activeVenue != null;
  const isLiveNavigating = isNavMode && navPhase === 'active';

  // Effective GPS coordinates (prefer live watchPosition stream, fallback to context userCoords)
  const effectiveGps = useMemo(() => {
    const heading = compassHeading ?? liveGps?.heading ?? null;
    if (liveGps) return { lat: liveGps.lat, lng: liveGps.lng, heading, isGps: true };
    if (userCoords?.isGps) return { lat: userCoords.lat, lng: userCoords.lng, heading, isGps: true };
    return null;
  }, [liveGps, userCoords, compassHeading]);

  // Request iOS 13+ compass permission on user gesture (Locate Me / Start Route)
  const requestCompassPermission = useCallback(() => {
    if (typeof window === 'undefined') return;
    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DOE && typeof DOE.requestPermission === 'function') {
      DOE.requestPermission().catch(() => {});
    }
  }, []);

  // Listen to live hardware compass (iOS webkitCompassHeading + Android deviceorientationabsolute)
  // Smoothly rotates BOTH the blue heading cone AND the MapLibre camera when followCamera is active!
  useEffect(() => {
    if (compact || typeof window === 'undefined') return;

    const applyHeading = (rawHeading: number) => {
      const target = ((rawHeading % 360) + 360) % 360;
      // Exponential angular low-pass filter (eliminates compass jitter & sudden jumps!)
      if (smoothedHeadingRef.current == null) {
        smoothedHeadingRef.current = target;
      } else {
        const shortestDelta = ((target - smoothedHeadingRef.current + 540) % 360) - 180;
        if (Math.abs(shortestDelta) < 1.5) return; // Deadzone for rock-steady heading
        smoothedHeadingRef.current = ((smoothedHeadingRef.current + shortestDelta * 0.18) % 360 + 360) % 360;
      }

      const normalized = smoothedHeadingRef.current;
      compassHeadingRef.current = normalized;

      const map = mapRef.current;
      if (!map) return;

      // When Follow Mode is active (Heading-Up): the MAP rotates smoothly while the Arrow/Car stays rock-steady pointing STRAIGHT UP (0°)!
      // When Free-Panning (followCamera === false): the Arrow/Car rotates smoothly to show your compass direction!
      if (followCameraRef.current) {
        if (headingConeRef.current) {
          headingConeRef.current.style.opacity = '1';
          headingConeRef.current.style.transform = 'rotate(0deg)';
          unwrappedConeDegRef.current = 0;
        }
        const now = performance.now();
        if (now - lastBearingUpdateRef.current >= 160) {
          lastBearingUpdateRef.current = now;
          const currentBearing = ((map.getBearing() % 360) + 360) % 360;
          const diff = Math.abs(((normalized - currentBearing + 540) % 360) - 180);
          if (diff >= 3.5) {
            map.easeTo({
              bearing: normalized,
              duration: 280,
              easing: (t) => t,
            });
          }
        }
      } else if (headingConeRef.current) {
        const relTarget = ((normalized - map.getBearing()) % 360 + 360) % 360;
        const curMod = ((unwrappedConeDegRef.current % 360) + 360) % 360;
        const delta = ((relTarget - curMod + 540) % 360) - 180;
        unwrappedConeDegRef.current += delta;
        headingConeRef.current.style.opacity = '1';
        headingConeRef.current.style.transform = `rotate(${unwrappedConeDegRef.current.toFixed(1)}deg)`;
      }
    };

    const getScreenAngle = () => {
      const angle = window.screen?.orientation?.angle ?? (window as any).orientation ?? 0;
      return typeof angle === 'number' ? angle : 0;
    };

    const handleAbsoluteOrientation = (ev: DeviceOrientationEvent) => {
      if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        hasAbsoluteCompassRef.current = true;
        applyHeading(360 - ev.alpha + getScreenAngle());
      }
    };

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      const anyEv = ev as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof anyEv.webkitCompassHeading === 'number' && !Number.isNaN(anyEv.webkitCompassHeading)) {
        applyHeading(anyEv.webkitCompassHeading);
        return;
      }
      // On Android, skip relative deviceorientation if true magnetic deviceorientationabsolute is firing
      if (hasAbsoluteCompassRef.current) return;
      if (ev.absolute && typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        applyHeading(360 - ev.alpha + getScreenAngle());
      } else if (typeof ev.alpha === 'number' && !Number.isNaN(ev.alpha)) {
        applyHeading(360 - ev.alpha + getScreenAngle());
      }
    };

    window.addEventListener('deviceorientationabsolute', handleAbsoluteOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => {
      window.removeEventListener(
        'deviceorientationabsolute',
        handleAbsoluteOrientation as EventListener,
        true
      );
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [compact]);

  // Keep lookup maps fresh for hover tooltips & click handlers
  useEffect(() => {
    venuesBySlugRef.current = new Map(venues.map((v) => [v.slug, v]));
    eventsByIdRef.current = new Map(events.map((e) => [e.id, e]));
  }, [venues, events]);

  // Auto-start route preview when triggered from VenueDetailSheet ("Route")
  const lastAutoRouteTickRef = useRef(0);
  useEffect(() => {
    if (autoRouteTick > 0 && autoRouteTick !== lastAutoRouteTickRef.current && activeVenueSlug) {
      lastAutoRouteTickRef.current = autoRouteTick;
      setRouteMode('foot');
      setNavPhase('preview');
      setSelectedOptionIdx(0);
      setFollowCamera(false);
      setIs3D(false);
      setStepsExpanded(false);
      return;
    }
    if (!activeVenueSlug) {
      setRouteMode(null);
      setNavPhase('preview');
      setSelectedOptionIdx(0);
      setRouteInfo(null);
      setFollowCamera(false);
      setStepsExpanded(false);
    }
  }, [activeVenueSlug, autoRouteTick]);

  // Keep phone screen awake during active Live Navigation (Screen Wake Lock API)
  useEffect(() => {
    if (!isLiveNavigating || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let sentinel: any = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        sentinel = await (navigator as any).wakeLock.request('screen');
        if (cancelled && sentinel) {
          sentinel.release().catch(() => {});
        }
      } catch {
        // Wake Lock not permitted or low battery — silently ignore
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !cancelled) acquire();
    };

    acquire();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      sentinel?.release?.().catch(() => {});
    };
  }, [isNavMode]);

  // Resize MapLibre smoothly & hide distracting club/bar pins/clusters during Navigation Mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mapLoadedRef.current) {
      const vis = isNavMode ? 'none' : 'visible';
      for (const layerId of [
        'cluster-halo',
        'clusters',
        'cluster-count',
        'unclustered-point',
        'unclustered-label',
      ]) {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, 'visibility', vis);
        }
      }
    }
    const id = window.setTimeout(() => map.resize(), 60);
    return () => window.clearTimeout(id);
  }, [isNavMode, mapReadyTick]);

  // Always-live GPS watchPosition whenever GPS was granted OR Navigation Mode is active!
  const gpsActive = Boolean(isNavMode || userCoords?.isGps);
  useEffect(() => {
    if (compact || !gpsActive || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    if (!effectiveGps) setGpsStatus('searching');

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsStatus('ready');
        const rawSpeedMs = pos.coords.speed;
        const speedKmh =
          typeof rawSpeedMs === 'number' && Number.isFinite(rawSpeedMs) && rawSpeedMs > 0.4
            ? Math.round(rawSpeedMs * 3.6)
            : 0;
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: Number.isFinite(pos.coords.heading) ? pos.coords.heading : null,
          speedKmh,
        };
        setLiveGps(next);

        // Smoothly move existing MapLibre marker without destroying DOM
        if (userMarkerRef.current) {
          userMarkerRef.current.setLngLat([next.lng, next.lat]);
        }

        // In Navigation Mode: immediately switch from city-center to real GPS,
        // or refresh route every ~45m / 12s so ETA & geometry stay 100% live!
        if (isNavMode) {
          const now = Date.now();
          const movedFromOriginM = lastRouteOriginRef.current
            ? haversineKm(
                lastRouteOriginRef.current.lat,
                lastRouteOriginRef.current.lng,
                next.lat,
                next.lng
              ) * 1000
            : 9999;

          if (
            !lastRouteOriginRef.current ||
            routeInfo?.fromCenter ||
            (movedFromOriginM > 45 && now - lastRerouteAtRef.current > 12_000)
          ) {
            lastRerouteAtRef.current = now;
            setRerouteTick((n) => n + 1);
          }
        }
      },
      (err) => {
        if (err?.code === 1) {
          setGpsStatus('denied');
        }
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [compact, gpsActive, isNavMode, routeInfo?.fromCenter]);

  // Live OpenStreetMap Speed Limit (maxspeed) & Real Lane Count / turn:lanes lookup while Driving
  useEffect(() => {
    if (!isNavMode || routeMode !== 'driving' || !effectiveGps) {
      if (routeMode !== 'driving') {
        setSpeedLimitKmh(null);
        setRoadLanesInfo(null);
      }
      return;
    }
    const now = Date.now();
    const prev = lastSpeedLimitQueryRef.current;
    if (
      prev &&
      now - prev.at < 15_000 &&
      haversineKm(prev.lat, prev.lng, effectiveGps.lat, effectiveGps.lng) * 1000 < 120
    ) {
      return;
    }
    lastSpeedLimitQueryRef.current = { lat: effectiveGps.lat, lng: effectiveGps.lng, at: now };

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 4500);
    const query = `[out:json][timeout:4];way(around:30,${effectiveGps.lat},${effectiveGps.lng})["highway"];out tags 3;`;

    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const els: any[] = data?.elements || [];
        const withSpeed = els.find((e) => e.tags?.maxspeed);
        const parsed = parseOsmMaxSpeed(withSpeed?.tags?.maxspeed);
        if (parsed != null) setSpeedLimitKmh(parsed);

        const withLanes = els.find((e) => e.tags?.['turn:lanes'] || e.tags?.['turn:lanes:forward'] || e.tags?.lanes);
        if (withLanes?.tags) {
          setRoadLanesInfo({
            turnLanes: withLanes.tags['turn:lanes:forward'] || withLanes.tags['turn:lanes'],
            lanes: withLanes.tags['lanes:forward'] || withLanes.tags.lanes,
          });
        } else {
          setRoadLanesInfo(null);
        }
      })
      .catch(() => {
        // Silently ignore Overpass timeouts / rate limits
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isNavMode, routeMode, effectiveGps?.lat, effectiveGps?.lng]);

  // Auto-advance Turn-by-Turn step & dynamic speed-adaptive 3D camera follow as live GPS moves
  const lastSpokenStepRef = useRef<string>('');
  useEffect(() => {
    if (!isNavMode || !liveGps || !routeInfo?.steps?.length) return;

    // Advance step if within 25m of upcoming maneuver
    const steps = routeInfo.steps;
    let nextIdx = activeStepIdx;
    for (let i = activeStepIdx; i < steps.length; i++) {
      const [lng, lat] = steps[i].location;
      const dMeters = haversineKm(liveGps.lat, liveGps.lng, lat, lng) * 1000;
      if (dMeters < 24 && i + 1 < steps.length) {
        nextIdx = i + 1;
      }
    }
    if (nextIdx !== activeStepIdx) {
      setActiveStepIdx(nextIdx);
    }

    // Dynamic Speed-Adaptive 3D Follow Camera when active: zooms out at higher speeds, zooms in for turns!
    if (followCamera && mapRef.current) {
      const cam = getDynamicNavCamera(routeMode, liveGps.speedKmh);
      mapRef.current.easeTo({
        center: [liveGps.lng, liveGps.lat],
        zoom: cam.zoom,
        pitch: cam.pitch,
        padding: { top: 150, bottom: 200, left: 20, right: 20 },
        bearing: compassHeadingRef.current ?? liveGps.heading ?? mapRef.current.getBearing(),
        duration: 600,
      });
    }
  }, [isNavMode, liveGps, routeInfo?.steps, activeStepIdx, followCamera, routeMode]);

  // Warm up browser speechSynthesis voice list asynchronously (Chrome/Edge load voices after first call)
  const [voicesReadyTick, setVoicesReadyTick] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    const onVoicesChanged = () => setVoicesReadyTick((n) => n + 1);
    synth.getVoices();
    synth.addEventListener?.('voiceschanged', onVoicesChanged);
    return () => synth.removeEventListener?.('voiceschanged', onVoicesChanged);
  }, []);

  // Persist nav volume & haptics preferences
  useEffect(() => {
    try {
      localStorage.setItem('clubify_nav_volume', String(navVolume));
    } catch {
      // ignore storage errors
    }
  }, [navVolume]);

  useEffect(() => {
    try {
      localStorage.setItem('clubify_nav_haptics', hapticsEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [hapticsEnabled]);

  const triggerNavVibration = useCallback(
    (isArrival = false) => {
      if (!hapticsEnabled) return;
      if (isArrival) {
        hapticNotification('success');
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([120, 70, 180]);
        }
      } else {
        hapticTap('medium');
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate([80, 45, 80]);
        }
      }
    },
    [hapticsEnabled]
  );

  // Trigger haptic pulse on step advance during live navigation
  const lastVibratedStepRef = useRef<string>('');
  useEffect(() => {
    if (!isNavMode || !routeInfo?.steps?.[activeStepIdx]) return;
    const step = routeInfo.steps[activeStepIdx];
    const key = `${activeVenueSlug}-${routeMode}-${activeStepIdx}`;
    if (lastVibratedStepRef.current === key) return;
    lastVibratedStepRef.current = key;
    if (activeStepIdx > 0 || step.type === 'arrive') {
      triggerNavVibration(step.type === 'arrive');
    }
  }, [isNavMode, routeInfo?.steps, activeStepIdx, activeVenueSlug, routeMode, triggerNavVibration]);

  // Optional Voice Guidance via Web Speech API using highest-rated Neural/Natural voice
  useEffect(() => {
    if (!voiceEnabled || navVolume <= 0 || !isNavMode || !routeInfo?.steps?.[activeStepIdx]) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const step = routeInfo.steps[activeStepIdx];
    const key = `${activeVenueSlug}-${routeMode}-${activeStepIdx}`;
    if (lastSpokenStepRef.current === key) return;
    lastSpokenStepRef.current = key;

    const text = buildSpokenInstruction(step, language, tp);
    const utter = new SpeechSynthesisUtterance(text);
    const bestVoice = pickBestVoice(language);
    if (bestVoice) {
      utter.voice = bestVoice;
      utter.lang = bestVoice.lang;
    } else {
      utter.lang = SPEECH_LANG[language] || 'de-DE';
    }
    utter.volume = Math.max(0, Math.min(1, navVolume));
    utter.rate = 0.98;
    utter.pitch = 1.0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, [
    voiceEnabled,
    navVolume,
    isNavMode,
    routeInfo?.steps,
    activeStepIdx,
    activeVenueSlug,
    routeMode,
    language,
    tp,
    voicesReadyTick,
  ]);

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

      // In-App Live Route Source & High-Contrast 2-Tone Layers (placed under venue pins)
      map.addSource(ROUTE_SOURCE_ID, {
        type: 'geojson',
        data: EMPTY_FC,
      });

      map.addSource(ROUTE_NEXT_SOURCE_ID, {
        type: 'geojson',
        data: EMPTY_FC,
      });

      map.addLayer({
        id: 'route-casing',
        type: 'line',
        source: ROUTE_SOURCE_ID,
        filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'isTransitWalk'], 1]],
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': theme === 'dark' ? '#09090b' : '#ffffff',
          'line-width': ['case', ['==', ['get', 'isAlt'], 1], 6, 8.5],
          'line-opacity': 0.88,
        },
      });

      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: ROUTE_SOURCE_ID,
        filter: ['all', ['==', ['geometry-type'], 'LineString'], ['!=', ['get', 'isTransitWalk'], 1]],
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': ['coalesce', ['get', 'lineColor'], '#3b82f6'],
          'line-width': ['case', ['==', ['get', 'isAlt'], 1], 4, 5.5],
          'line-opacity': ['case', ['==', ['get', 'isAlt'], 1], 0.82, 0.98],
        },
      });

      // Clean dotted walking connector for Public Transit
      map.addLayer({
        id: 'route-transit-walk',
        type: 'line',
        source: ROUTE_SOURCE_ID,
        filter: ['all', ['==', ['geometry-type'], 'LineString'], ['==', ['get', 'isTransitWalk'], 1]],
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': '#93c5fd',
          'line-width': 4,
          'line-dasharray': [0.05, 1.85],
          'line-opacity': 0.95,
        },
      });

      // Crisp white station dots along transit routes (like Google Maps stop dots!)
      map.addLayer({
        id: 'route-stop-dots',
        type: 'circle',
        source: ROUTE_SOURCE_ID,
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'isStopDot'], 1]],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'isTransfer'], 1], 5, 3.8],
          'circle-color': '#ffffff',
          'circle-stroke-width': 1.8,
          'circle-stroke-color': '#09090b',
        },
      });

      // Subtle highlighted turn corner segment during active live navigation
      map.addLayer({
        id: 'route-next-turn',
        type: 'line',
        source: ROUTE_NEXT_SOURCE_ID,
        layout: {
          'line-cap': 'round',
          'line-join': 'round',
        },
        paint: {
          'line-color': '#ffffff',
          'line-width': 4.5,
          'line-opacity': 0.92,
        },
      });

      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: geojsonRef.current,
        cluster: true,
        clusterMaxZoom: 13,
        clusterRadius: 48,
      });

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

      const handleHoverMove = (e: maplibregl.MapLayerMouseEvent) => {
        if (window.matchMedia && !window.matchMedia('(hover: hover)').matches) return;
        const feat = e.features?.[0];
        if (!feat?.properties) return;
        const { kind, slug, id } = feat.properties as { kind: string; slug: string; id: number };
        if (kind === 'event') {
          const ev = eventsByIdRef.current.get(Number(id));
          if (ev) setHoveredPin({ event: ev, x: e.point.x, y: e.point.y });
        } else if (slug) {
          const v = venuesBySlugRef.current.get(slug);
          if (v) setHoveredPin({ venue: v, x: e.point.x, y: e.point.y });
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
      map.on('dragstart', () => setFollowCamera(false));
      map.on('rotate', () => {
        if (!headingConeRef.current) return;
        if (followCameraRef.current) {
          headingConeRef.current.style.transform = 'rotate(0deg)';
          unwrappedConeDegRef.current = 0;
        } else if (compassHeadingRef.current != null) {
          const relDeg = compassHeadingRef.current - map.getBearing();
          headingConeRef.current.style.transform = `rotate(${relDeg}deg)`;
        }
      });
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
      turnMarkerRef.current?.remove();
      turnMarkerRef.current = null;
      transitMarkersRef.current.forEach((m) => m.remove());
      transitMarkersRef.current = [];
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
    if (src) src.setData(geojson);
  }, [geojson, compact]);

  // 3. Pulsing User GPS Location Marker ("Du bist hier")
  // Normal Map: Sky-blue dot | Foot Nav: Clubify 3D Arrow Puck | Driving Nav: Sleek Top-Down Sports Car Puck!
  const userMarkerNavStyleRef = useRef<string | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || compact) return;

    if (!effectiveGps) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      headingConeRef.current = null;
      userMarkerNavStyleRef.current = null;
      return;
    }

    const styleKey = !isNavMode ? 'dot' : routeMode === 'driving' ? 'car' : 'foot';

    // Recreate marker DOM when switching between normal dot, foot arrow puck, and driving car puck
    if (userMarkerRef.current && userMarkerNavStyleRef.current !== styleKey) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
      headingConeRef.current = null;
    }

    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([effectiveGps.lng, effectiveGps.lat]);
    } else {
      userMarkerNavStyleRef.current = styleKey;
      const wrap = document.createElement('div');
      wrap.className = 'relative flex items-center justify-center pointer-events-none z-20';

      if (styleKey === 'car') {
        // Driving Mode: Sleek Top-Down Obsidian & Violet Sports Car Silhouette with subtle headlight cone!
        const aura = document.createElement('span');
        aura.className = 'absolute w-14 h-14 rounded-full bg-violet-500/20 blur-[3px]';

        const puck = document.createElement('div');
        puck.className = 'relative w-12 h-12 flex items-center justify-center transition-transform duration-300 ease-out';
        const initialHeading = effectiveGps.heading ?? 0;
        unwrappedConeDegRef.current = followCameraRef.current ? 0 : initialHeading - map.getBearing();
        puck.style.transform = `rotate(${unwrappedConeDegRef.current}deg)`;
        puck.innerHTML = `
          <svg viewBox="0 0 64 64" class="w-12 h-12 overflow-visible drop-shadow-[0_6px_14px_rgba(139,92,246,0.75)]">
            <defs>
              <linearGradient id="clubify-car-body" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#c4b5fd" />
                <stop offset="50%" stop-color="#7c3aed" />
                <stop offset="100%" stop-color="#3b0764" />
              </linearGradient>
              <radialGradient id="clubify-headlights" cx="50%" cy="100%" r="90%">
                <stop offset="0%" stop-color="#e0f2fe" stop-opacity="0.65" />
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
              </radialGradient>
            </defs>
            <path d="M22 14 L12 -18 L52 -18 L42 14 Z" fill="url(#clubify-headlights)" />
            <rect x="20" y="12" width="24" height="40" rx="10" fill="url(#clubify-car-body)" stroke="#ffffff" stroke-width="2.2" />
            <path d="M24 23 Q32 19 40 23 L39 31 Q32 29 25 31 Z" fill="#09090f" opacity="0.85" />
            <path d="M25 39 Q32 41 39 39 L38 45 Q32 47 26 45 Z" fill="#09090f" opacity="0.7" />
            <rect x="23" y="13" width="4.5" height="2.2" rx="1" fill="#ffffff" />
            <rect x="36.5" y="13" width="4.5" height="2.2" rx="1" fill="#ffffff" />
            <rect x="23" y="49" width="5" height="2" rx="1" fill="#f43f5e" />
            <rect x="36" y="49" width="5" height="2" rx="1" fill="#f43f5e" />
          </svg>
        `;
        headingConeRef.current = puck;

        wrap.appendChild(aura);
        wrap.appendChild(puck);
      } else if (styleKey === 'foot') {
        // Walking Mode: Clubify Signature 3D Glowing Navigation Arrow Puck (buttery smooth rotation!)
        const aura = document.createElement('span');
        aura.className = 'absolute w-16 h-16 rounded-full bg-violet-500/20 animate-ping';
        const halo = document.createElement('span');
        halo.className = 'absolute w-12 h-12 rounded-full bg-violet-500/20 blur-[2px]';

        const puck = document.createElement('div');
        puck.className = 'relative w-12 h-12 flex items-center justify-center transition-transform duration-300 ease-out';
        const initialHeading = effectiveGps.heading ?? 0;
        unwrappedConeDegRef.current = followCameraRef.current ? 0 : initialHeading - map.getBearing();
        puck.style.transform = `rotate(${unwrappedConeDegRef.current}deg)`;
        puck.innerHTML = `
          <svg viewBox="0 0 64 64" class="w-12 h-12 overflow-visible drop-shadow-[0_6px_14px_rgba(139,92,246,0.75)]">
            <defs>
              <linearGradient id="clubify-puck-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#8b5cf6" />
                <stop offset="100%" stop-color="#4f46e5" />
              </linearGradient>
              <radialGradient id="clubify-nav-cone" cx="50%" cy="60%" r="55%">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.55" />
                <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0" />
              </radialGradient>
            </defs>
            <path d="M32 32 L10 -14 A38 38 0 0 1 54 -14 Z" fill="url(#clubify-nav-cone)" />
            <circle cx="32" cy="32" r="21" fill="url(#clubify-puck-bg)" stroke="#ffffff" stroke-width="3" />
            <path d="M32 16 L43 43 L32 37.5 L21 43 Z" fill="#ffffff" />
          </svg>
        `;
        headingConeRef.current = puck;

        wrap.appendChild(aura);
        wrap.appendChild(halo);
        wrap.appendChild(puck);
      } else {
        // Normal Map: Clean Sky-Blue GPS Dot + Soft Directional Heading Cone
        const cone = document.createElement('div');
        cone.className = 'absolute w-24 h-24 flex items-start justify-center transition-opacity duration-300';
        const initialHeading = effectiveGps.heading;
        cone.style.opacity = initialHeading != null ? '1' : '0';
        if (initialHeading != null) {
          cone.style.transform = `rotate(${initialHeading - map.getBearing()}deg)`;
        }
        cone.innerHTML = `
          <svg viewBox="0 0 96 96" class="w-24 h-24 overflow-visible">
            <defs>
              <radialGradient id="clubify-heading-beam" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.65" />
                <stop offset="60%" stop-color="#38bdf8" stop-opacity="0.22" />
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0" />
              </radialGradient>
            </defs>
            <path d="M48 48 L22 8 A46 46 0 0 1 74 8 Z" fill="url(#clubify-heading-beam)" />
          </svg>
        `;
        headingConeRef.current = cone;

        const ping = document.createElement('span');
        ping.className = 'absolute w-10 h-10 rounded-full bg-sky-400/30 animate-ping';
        const ring = document.createElement('span');
        ring.className = 'absolute w-6 h-6 rounded-full bg-sky-400/25';
        const dot = document.createElement('span');
        dot.className =
          'relative w-4 h-4 rounded-full bg-sky-400 border-2 border-white shadow-lg shadow-sky-500/70';

        wrap.appendChild(cone);
        wrap.appendChild(ping);
        wrap.appendChild(ring);
        wrap.appendChild(dot);
      }

      userMarkerRef.current = new maplibregl.Marker({ element: wrap, anchor: 'center' })
        .setLngLat([effectiveGps.lng, effectiveGps.lat])
        .addTo(map);
    }

    if (pendingFlyToUserRef.current) {
      pendingFlyToUserRef.current = false;
      if (isNavMode) {
        const cam = getDynamicNavCamera(routeMode, liveGps?.speedKmh ?? 0);
        setFollowCamera(true);
        setIs3D(true);
        map.easeTo({
          center: [effectiveGps.lng, effectiveGps.lat],
          zoom: cam.zoom,
          pitch: cam.pitch,
          padding: { top: 150, bottom: 200, left: 20, right: 20 },
          bearing: compassHeadingRef.current ?? effectiveGps.heading ?? 0,
          duration: 650,
          essential: true,
        });
      } else {
        const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
        const clampedLeft = Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
        map.flyTo({
          center: [effectiveGps.lng, effectiveGps.lat],
          zoom: 15.2,
          padding: { top: 48, bottom: 48, left: clampedLeft + 28, right: 32 },
          duration: 750,
          essential: true,
        });
      }
    }
  }, [effectiveGps?.lat, effectiveGps?.lng, compact, leftInsetPx, mapReadyTick, isNavMode, routeMode]);

  // 4. In-App Live Route (Real FOSSGIS OSRM Pedestrian & Car Profiles + Turn-by-Turn Steps)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current || compact) return;
    const src = map.getSource(ROUTE_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;

    routeStartMarkerRef.current?.remove();
    routeStartMarkerRef.current = null;
    transitMarkersRef.current.forEach((m) => m.remove());
    transitMarkersRef.current = [];

    if (!routeMode || !activeVenue || activeVenue.lat == null || activeVenue.lng == null) {
      src?.setData(EMPTY_FC);
      (map.getSource(ROUTE_NEXT_SOURCE_ID) as maplibregl.GeoJSONSource | undefined)?.setData(EMPTY_FC);
      transitMarkersRef.current.forEach((m) => m.remove());
      transitMarkersRef.current = [];
      setRouteInfo(null);
      setActiveStepIdx(0);
      lastRouteOriginRef.current = null;
      return;
    }

    if (map.getLayer('route-line')) {
      map.setPaintProperty(
        'route-line',
        'line-dasharray',
        routeMode === 'foot' ? [0.05, 1.85] : [1, 0]
      );
      map.setPaintProperty(
        'route-line',
        'line-width',
        routeMode === 'foot'
          ? 4.5
          : ['case', ['==', ['get', 'isAlt'], 1], 4, 5.5]
      );
    }
    if (map.getLayer('route-casing')) {
      map.setLayoutProperty(
        'route-casing',
        'visibility',
        routeMode === 'foot' ? 'none' : 'visible'
      );
    }

    const cityCenter = CITY_COORDS[activeVenue.city] || fallbackCoords;
    const useGps =
      Boolean(effectiveGps) &&
      haversineKm(effectiveGps!.lat, effectiveGps!.lng, activeVenue.lat, activeVenue.lng) <= 120;

    // Extract a helper so we don't clear transit markers mid-air; also clear transit markers when GPS waiting
    if (!useGps && !allowCenterFallback) {
      src?.setData(EMPTY_FC);
      (map.getSource(ROUTE_NEXT_SOURCE_ID) as maplibregl.GeoJSONSource | undefined)?.setData(EMPTY_FC);
      transitMarkersRef.current.forEach((m) => m.remove());
      transitMarkersRef.current = [];
      setRouteInfo(null);
      return;
    }

    let startLat = useGps ? effectiveGps!.lat : cityCenter.lat;
    let startLng = useGps ? effectiveGps!.lng : cityCenter.lng;

    if (haversineKm(startLat, startLng, activeVenue.lat, activeVenue.lng) < 0.06) {
      startLat += 0.004;
      startLng -= 0.005;
    }

    lastRouteOriginRef.current = { lat: startLat, lng: startLng };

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

    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    setRouteInfo((prev) => ({
      durationMin: prev?.durationMin ?? 0,
      distanceKm: prev?.distanceKm ?? 0,
      loading: true,
      fromCenter: !useGps,
      steps: prev?.steps ?? [],
    }));
    setActiveStepIdx(0);

    const fitRouteBounds = (coords: Array<[number, number]>) => {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024;
      const canvasWidth = containerRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1200);
      const clampedLeft = isMobile ? 0 : Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
      const bounds = new maplibregl.LngLatBounds();
      for (const c of coords) bounds.extend(c);
      map.fitBounds(bounds, {
        padding: isMobile
          ? { top: 135, bottom: 185, left: 48, right: 56 }
          : { top: 64, bottom: 115, left: clampedLeft + 44, right: 64 },
        maxZoom: 16.2,
        duration: 650,
      });
    };

    const applyResolvedOptions = (options: RouteOption[]) => {
      if (cancelled || options.length === 0) return;
      const idx = Math.min(selectedOptionIdx, options.length - 1);
      const chosen = options[idx] || options[0];

      renderRouteOverlaysOnMap({
        map,
        options,
        selectedIdx: idx,
        isLiveNav: navPhase === 'active',
        markersRef: transitMarkersRef,
        routeCoordsRef,
        onSelectOption: (nextIdx) => selectRouteOptionRef.current(nextIdx),
      });

      setRouteInfo({
        durationMin: Math.max(1, chosen.durationMin),
        distanceKm: Math.max(0.1, chosen.distanceKm),
        loading: false,
        fromCenter: !useGps,
        steps: chosen.steps,
        transitLegs: chosen.transitLegs,
        options,
      });

      if (
        navPhase === 'active' &&
        routeMode !== 'transit' &&
        useGps &&
        effectiveGps &&
        typeof window !== 'undefined' &&
        window.innerWidth < 1024
      ) {
        const cam = getDynamicNavCamera(routeMode, liveGps?.speedKmh ?? 0);
        setFollowCamera(true);
        setIs3D(true);
        if (headingConeRef.current) {
          headingConeRef.current.style.transform = 'rotate(0deg)';
          unwrappedConeDegRef.current = 0;
        }
        map.easeTo({
          center: [effectiveGps.lng, effectiveGps.lat],
          zoom: cam.zoom,
          pitch: cam.pitch,
          padding: { top: 150, bottom: 200, left: 20, right: 20 },
          bearing: compassHeadingRef.current ?? effectiveGps.heading ?? map.getBearing(),
          duration: 600,
        });
      } else {
        fitRouteBounds(chosen.coords);
      }
    };

    const parseValhallaTrip = (trip: any, label: string): RouteOption | null => {
      const leg = trip?.legs?.[0];
      if (!leg?.shape) return null;
      const coords = decodePolyline(leg.shape, 6);
      if (coords.length < 2) return null;
      const maneuvers: any[] = leg.maneuvers || [];
      const parsedSteps: NavStep[] = maneuvers.map((m: any, idx: number) => {
        const mapped = mapValhallaManeuver(Number(m.type));
        const loc = coords[m.begin_shape_index ?? 0] || coords[coords.length - 1];
        const exitNum = m.sign?.exit_number_elements?.[0]?.text;
        const highwayShield = m.sign?.exit_branch_elements?.[0]?.text || m.sign?.exit_toward_elements?.[0]?.text;
        const exitBadge = exitNum
          ? `Exit ${exitNum}`
          : highwayShield
            ? String(highwayShield).slice(0, 14)
            : undefined;
        return {
          id: idx,
          type: mapped.type,
          modifier: mapped.modifier,
          street: Array.isArray(m.street_names) ? m.street_names[0] || '' : '',
          instruction: String(m.instruction || '').trim(),
          exitBadge,
          distanceM: Math.round((Number(m.length) || 0) * 1000),
          durationS: Math.round(Number(m.time) || 0),
          location: loc,
        };
      });
      const distKm = Math.round((Number(trip.summary?.length) || 0.1) * 10) / 10;
      const durMin = Math.round((Number(trip.summary?.time) || 60) / 60);
      return {
        durationMin: Math.max(1, durMin),
        distanceKm: Math.max(0.1, distKm),
        steps: parsedSteps,
        coords,
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: coords },
          },
        ],
        label,
      };
    };

    // Real Public Transit Routing via Transitous (returns up to 3 real itineraries!)
    const fetchTransitous = async () => {
      const url = `https://api.transitous.org/api/v1/plan?fromPlace=${startLat},${startLng}&toPlace=${activeVenue.lat},${activeVenue.lng}&numItineraries=3`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('Transitous HTTP error');
      const data = await res.json();
      const itins: any[] = (data?.itineraries || []).slice(0, 3);
      if (!itins.length) throw new Error('No transit itinerary');

      const options: RouteOption[] = [];
      for (let itIdx = 0; itIdx < itins.length; itIdx++) {
        const itin = itins[itIdx];
        if (!itin?.legs?.length) continue;
        const allCoords: Array<[number, number]> = [];
        const features: GeoJSON.Feature[] = [];
        const transitLegs: TransitLeg[] = [];
        const parsedSteps: NavStep[] = [];
        let totalDistM = 0;

        // Pre-decode each leg's coordinates (filtering out noisy indoor station staircase zigzags on WALK legs!)
        const legDecodedCoords: Array<Array<[number, number]>> = itin.legs.map((leg: any) => {
          const precision = Number(leg.legGeometry?.precision) || 7;
          let pts = leg.legGeometry?.points ? decodePolyline(leg.legGeometry.points, precision) : [];
          if (leg.mode === 'WALK') {
            // Keep only outdoor surface street segments if steps exist, then smooth zigzags via RDP
            const rawSteps: any[] = leg.steps || [];
            const surfacePts: Array<[number, number]> = [];
            for (const st of rawSteps) {
              if ((st.fromLevel ?? 0) === 0 && (st.toLevel ?? 0) === 0 && st.polyline?.points) {
                surfacePts.push(...decodePolyline(st.polyline.points, Number(st.polyline.precision) || 7));
              }
            }
            if (surfacePts.length >= 2) {
              // Anchor cleanly to station entrance/exit endpoint
              const startPt: [number, number] | undefined =
                leg.from?.lat != null && leg.from?.lon != null ? [leg.from.lon, leg.from.lat] : pts[0];
              const endPt: [number, number] | undefined =
                leg.to?.lat != null && leg.to?.lon != null ? [leg.to.lon, leg.to.lat] : pts[pts.length - 1];
              pts = simplifyPathMeters(
                [...(startPt ? [startPt] : []), ...surfacePts, ...(endPt ? [endPt] : [])],
                14
              );
            } else {
              pts = simplifyPathMeters(pts, 14);
            }
          }
          return pts;
        });

        for (let i = 0; i < itin.legs.length; i++) {
          const leg = itin.legs[i];
          const legCoords = legDecodedCoords[i];
          if (legCoords.length >= 2) allCoords.push(...legCoords);

          const isWalk = leg.mode === 'WALK';
          const rawColor = leg.routeColor ? `#${String(leg.routeColor).replace(/^#/, '')}` : '';
          const lineColor = isWalk ? '#60a5fa' : rawColor || '#3b82f6';

          if (legCoords.length >= 2) {
            features.push({
              type: 'Feature',
              properties: {
                lineColor,
                isAlt: 0,
                isTransitWalk: isWalk ? 1 : 0,
              },
              geometry: { type: 'LineString', coordinates: legCoords },
            });
          }

          const durMinLeg = Math.max(1, Math.round((Number(leg.duration) || 60) / 60));
          totalDistM += Number(leg.distance) || 0;
          const fromName = leg.from?.name === 'START' ? tp('Mein Standort') : leg.from?.name || '';
          const toName = leg.to?.name === 'END' ? activeVenue.name : leg.to?.name || '';
          const routeName = leg.routeShortName || (isWalk ? tp('Zu Fuß') : leg.mode);

          const nextWalkCoords = itin.legs[i + 1]?.mode === 'WALK' ? legDecodedCoords[i + 1] : [];
          const stationEndCoord: [number, number] | undefined =
            leg.to?.lat != null && leg.to?.lon != null
              ? [leg.to.lon, leg.to.lat]
              : legCoords[legCoords.length - 1];
          const stationStartCoord: [number, number] | undefined =
            leg.from?.lat != null && leg.from?.lon != null ? [leg.from.lon, leg.from.lat] : legCoords[0];
          const midCoord: [number, number] | undefined =
            legCoords.length >= 2 ? legCoords[Math.floor(legCoords.length / 2)] : undefined;

          if (!isWalk) {
            if (stationStartCoord) {
              features.push({
                type: 'Feature',
                properties: { isStopDot: 1, isTransfer: 1 },
                geometry: { type: 'Point', coordinates: stationStartCoord },
              });
            }
            if (Array.isArray(leg.intermediateStops)) {
              for (const st of leg.intermediateStops) {
                if (st?.lat != null && st?.lon != null) {
                  features.push({
                    type: 'Feature',
                    properties: { isStopDot: 1, isTransfer: 0 },
                    geometry: { type: 'Point', coordinates: [st.lon, st.lat] },
                  });
                }
              }
            }
            if (stationEndCoord) {
              features.push({
                type: 'Feature',
                properties: { isStopDot: 1, isTransfer: 1 },
                geometry: { type: 'Point', coordinates: stationEndCoord },
              });
            }
          }

          const boardingPos = !isWalk
            ? computeBoardingPosition(legCoords, nextWalkCoords, stationEndCoord)
            : undefined;
          const exitStreet = !isWalk
            ? (itin.legs[i + 1]?.steps || [])
                .map((s: any) => String(s.streetName || '').trim())
                .find((sn: string) => sn.length >= 3 && !/^\d+$/.test(sn))
            : undefined;
          const intermediateStops: string[] = Array.isArray(leg.intermediateStops)
            ? leg.intermediateStops.map((s: any) => String(s.name || '').replace(/^Wien\s+/, '')).filter(Boolean)
            : [];
          const intermediateStopDetails: Array<{ name: string; time?: string }> = Array.isArray(leg.intermediateStops)
            ? leg.intermediateStops
                .map((s: any) => {
                  const name = String(s.name || '').replace(/^Wien\s+/, '').trim();
                  const iso = s.departure || s.arrival || '';
                  const time = iso
                    ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : undefined;
                  return { name, time };
                })
                .filter((s: { name: string }) => Boolean(s.name))
            : [];

          transitLegs.push({
            id: i,
            mode: leg.mode,
            routeName,
            headsign: leg.headsign || '',
            fromName,
            toName,
            fromStopId: leg.from?.stopId ? String(leg.from.stopId) : undefined,
            fromTrack: leg.from?.track || leg.from?.scheduledTrack || undefined,
            toTrack: leg.to?.track || leg.to?.scheduledTrack || undefined,
            fromCoord: stationStartCoord,
            toCoord: stationEndCoord,
            midCoord,
            startTime: leg.startTime || '',
            endTime: leg.endTime || '',
            durationMin: durMinLeg,
            distanceM: Math.round(Number(leg.distance) || 0),
            color: lineColor,
            intermediateStops,
            intermediateStopDetails,
            boardingPos,
            exitHint: exitStreet,
          });

          const depTime = leg.startTime
            ? new Date(leg.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '';
          const instr = isWalk
            ? `${tp('Zu Fuß')} → ${toName}`
            : `${routeName}${leg.headsign ? ` (${tp('Richtung')} ${leg.headsign})` : ''} · ${depTime} ${fromName} → ${toName}`;

          parsedSteps.push({
            id: i,
            type: isWalk ? 'depart' : 'turn',
            modifier: 'straight',
            street: toName,
            instruction: instr,
            exitBadge: isWalk ? undefined : routeName,
            distanceM: Math.round(Number(leg.distance) || 0),
            durationS: Math.round(Number(leg.duration) || 60),
            location: legCoords[0] || [activeVenue.lng!, activeVenue.lat!],
          });
        }

        if (allCoords.length < 2) continue;
        const distKm = Math.max(
          0.1,
          Math.round(((totalDistM || haversineKm(startLat, startLng, activeVenue.lat!, activeVenue.lng!) * 1000) / 1000) * 10) / 10
        );
        const durMin = Math.max(1, Math.round((Number(itin.duration) || 60) / 60));
        options.push({
          durationMin: durMin,
          distanceKm: distKm,
          steps: parsedSteps,
          coords: allCoords,
          features,
          transitLegs,
          label: itIdx === 0 ? tp('Schnellste') : `${tp('Alternative')} ${itIdx}`,
        });
      }

      if (!options.length) throw new Error('No transit geometry');
      setTransitNextDeps({});
      applyResolvedOptions(options);

      // Non-blocking: fetch upcoming departures for every transit boarding stop across all options
      const uniqueStopIds = Array.from(
        new Set(
          options.flatMap((opt) =>
            (opt.transitLegs || [])
              .filter((l) => l.mode !== 'WALK' && l.fromStopId)
              .map((l) => l.fromStopId!)
          )
        )
      ).slice(0, 6);

      if (uniqueStopIds.length > 0) {
        Promise.allSettled(
          uniqueStopIds.map(async (stopId) => {
            const stRes = await fetch(
              `https://api.transitous.org/api/v1/stoptimes?stopId=${encodeURIComponent(stopId)}&n=40`,
              { signal: controller.signal }
            );
            if (!stRes.ok) return null;
            const stJson = await stRes.json();
            return { stopId, stopTimes: (stJson?.stopTimes || []) as any[] };
          })
        )
          .then((results) => {
            if (cancelled) return;
            const byStop = new Map<string, any[]>();
            for (const r of results) {
              if (r.status === 'fulfilled' && r.value) {
                byStop.set(r.value.stopId, r.value.stopTimes);
              }
            }
            const nextMap: Record<string, string[]> = {};
            const normHs = (s: string) => s.toLowerCase().replace(/^wien\s+/, '').trim();
            for (const opt of options) {
              for (const leg of opt.transitLegs || []) {
                if (leg.mode === 'WALK' || !leg.fromStopId) continue;
                const key = `${leg.fromStopId}_${leg.routeName}_${leg.headsign}`;
                if (nextMap[key]) continue;
                const rawList = byStop.get(leg.fromStopId) || [];
                const targetHs = normHs(leg.headsign || '');
                const legStartMs = leg.startTime ? new Date(leg.startTime).getTime() : Date.now();
                let matches = rawList.filter(
                  (st) =>
                    String(st.routeShortName || '') === leg.routeName &&
                    (!targetHs || normHs(String(st.headsign || '')) === targetHs)
                );
                if (!matches.length) {
                  matches = rawList.filter((st) => String(st.routeShortName || '') === leg.routeName);
                }
                const times = Array.from(
                  new Set(
                    matches
                      .map((st) => st.place?.departure || st.place?.scheduledDeparture)
                      .filter((iso: unknown): iso is string => typeof iso === 'string' && new Date(iso).getTime() >= legStartMs - 60_000)
                      .map((iso: string) =>
                        new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      )
                  )
                ).slice(0, 4);
                if (times.length > 0) nextMap[key] = times;
              }
            }
            setTransitNextDeps(nextMap);
          })
          .catch(() => {});
      }
    };

    // Primary: Valhalla (fast ~500ms, returns primary + 1 alternative route!)
    const fetchValhalla = async () => {
      const payload = {
        locations: [
          { lat: startLat, lon: startLng },
          { lat: activeVenue.lat!, lon: activeVenue.lng! },
        ],
        costing: routeMode === 'foot' ? 'pedestrian' : 'auto',
        alternates: 1,
        language: SPEECH_LANG[language] || 'de-DE',
      };
      const res = await fetch(
        `https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify(payload))}`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error('Valhalla HTTP error');
      const data = await res.json();
      const options: RouteOption[] = [];
      const mainOpt = parseValhallaTrip(data?.trip, tp('Schnellste'));
      if (mainOpt) options.push(mainOpt);
      const alts: any[] = data?.alternates || [];
      for (let i = 0; i < alts.length; i++) {
        const altOpt = parseValhallaTrip(alts[i]?.trip, tp('Alternative'));
        if (altOpt) options.push(altOpt);
      }
      if (!options.length) throw new Error('Valhalla empty');
      applyResolvedOptions(options);
    };

    // Backup: FOSSGIS OSRM (routed-foot / routed-car)
    const fetchOsrmBackup = async () => {
      const url =
        routeMode === 'foot'
          ? `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${startLng},${startLat};${activeVenue.lng},${activeVenue.lat}?overview=full&geometries=geojson&steps=true`
          : `https://routing.openstreetmap.de/routed-car/route/v1/driving/${startLng},${startLat};${activeVenue.lng},${activeVenue.lat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error('OSRM HTTP error');
      const data = await res.json();
      const route = data?.routes?.[0];
      if (!route?.geometry?.coordinates?.length) throw new Error('OSRM no route');
      const rawSteps: any[] = route.legs?.[0]?.steps || [];
      const parsedSteps: NavStep[] = rawSteps
        .filter((s: any) => s.maneuver?.type === 'arrive' || (s.distance ?? 0) >= 8)
        .map((s: any, idx: number) => ({
          id: idx,
          type: s.maneuver?.type || 'turn',
          modifier: s.maneuver?.modifier || 'straight',
          street: (s.name || '').trim(),
          distanceM: Math.round(s.distance || 0),
          durationS: Math.round(s.duration || 0),
          location: (s.maneuver?.location || [activeVenue.lng!, activeVenue.lat!]) as [number, number],
        }));
      const distKm = Math.round((route.distance / 1000) * 10) / 10;
      const durMin = Math.round(route.duration / 60);
      applyResolvedOptions([
        {
          durationMin: Math.max(1, durMin),
          distanceKm: Math.max(0.1, distKm),
          steps: parsedSteps,
          coords: route.geometry.coordinates,
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: route.geometry.coordinates },
            },
          ],
          label: tp('Schnellste'),
        },
      ]);
    };

    const primaryPromise = routeMode === 'transit' ? fetchTransitous() : fetchValhalla();
    primaryPromise
      .catch(() => {
        if (cancelled) return;
        return routeMode === 'transit' ? fetchValhalla() : fetchOsrmBackup();
      })
      .catch(() => {
        if (cancelled) return;
        const straightCoords: Array<[number, number]> = [
          [startLng, startLat],
          [activeVenue.lng!, activeVenue.lat!],
        ];
        const distKm = Math.max(
          0.1,
          Math.round(haversineKm(startLat, startLng, activeVenue.lat!, activeVenue.lng!) * 10) / 10
        );
        const speedKmh = routeMode === 'foot' ? 4.8 : 28;
        applyResolvedOptions([
          {
            durationMin: Math.max(1, Math.round((distKm / speedKmh) * 60)),
            distanceKm: distKm,
            steps: [
              {
                id: 0,
                type: 'depart',
                modifier: 'straight',
                street: activeVenue.name,
                distanceM: Math.round(distKm * 1000),
                durationS: Math.round((distKm / speedKmh) * 3600),
                location: [activeVenue.lng!, activeVenue.lat!],
              },
            ],
            coords: straightCoords,
            features: [
              {
                type: 'Feature',
                properties: {},
                geometry: { type: 'LineString', coordinates: straightCoords },
              },
            ],
            label: tp('Schnellste'),
          },
        ]);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeMode, activeVenue, compact, leftInsetPx, fallbackCoords, mapReadyTick, rerouteTick, allowCenterFallback]);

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
      wrap.className = 'flex flex-col items-center pointer-events-none z-[5]';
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

  // 5b. Project Flat Asphalt Turn Arrow (Apple/Google-Maps Style) + White Turn Segment Highlight
  useEffect(() => {
    const map = mapRef.current;
    turnMarkerRef.current?.remove();
    turnMarkerRef.current = null;
    const nextSrc = map?.getSource(ROUTE_NEXT_SOURCE_ID) as maplibregl.GeoJSONSource | undefined;

    if (!map || compact || !isNavMode || routeMode === 'transit' || !routeInfo?.steps?.length) {
      nextSrc?.setData(EMPTY_FC);
      return;
    }

    const cur = routeInfo.steps[activeStepIdx];
    const nxt = routeInfo.steps[activeStepIdx + 1];
    const turnStep =
      cur && cur.type !== 'depart' && cur.type !== 'arrive'
        ? cur
        : nxt && nxt.type !== 'arrive'
          ? nxt
          : null;

    if (!turnStep?.location) {
      nextSrc?.setData(EMPTY_FC);
      return;
    }

    // Extract the ~35m road segment right around the upcoming turn so it glows crisp white!
    const allCoords = routeCoordsRef.current;
    let closestIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < allCoords.length; i++) {
      const d = haversineKm(allCoords[i][1], allCoords[i][0], turnStep.location[1], turnStep.location[0]);
      if (d < bestDist) {
        bestDist = d;
        closestIdx = i;
      }
    }

    let arrowPos: [number, number] = turnStep.location;
    let arrowBearing = 0;

    if (closestIdx >= 0 && allCoords.length >= 2) {
      // Exact meter-based slice: 18m before the corner -> corner -> 18m AFTER the corner onto the new street!
      const turnSlice = sliceRouteByMeters(allCoords, closestIdx, 18, 18);
      if (turnSlice.length >= 2) {
        nextSrc?.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: { type: 'LineString', coordinates: turnSlice },
            },
          ],
        });
        const tipFrom = turnSlice[turnSlice.length - 2];
        const tipTo = turnSlice[turnSlice.length - 1];
        if (tipFrom && tipTo && (tipFrom[0] !== tipTo[0] || tipFrom[1] !== tipTo[1])) {
          arrowBearing = bearingDeg(tipFrom, tipTo);
          arrowPos = tipTo;
        }
      }
    } else {
      nextSrc?.setData(EMPTY_FC);
    }

    // Seamless pure-white chevron integrated cleanly at the outgoing end of the white turn line
    const el = document.createElement('div');
    el.className = 'pointer-events-none flex items-center justify-center z-[6]';
    el.innerHTML = `
      <svg viewBox="0 0 24 24" class="w-4 h-4 drop-shadow-[0_0_5px_rgba(139,92,246,0.95)]">
        <path d="M12 2 L21 19 L12 14.5 L3 19 Z" fill="#ffffff" />
      </svg>
    `;

    turnMarkerRef.current = new maplibregl.Marker({
      element: el,
      anchor: 'center',
      pitchAlignment: 'map',
      rotationAlignment: 'map',
      rotation: arrowBearing,
    })
      .setLngLat(arrowPos)
      .addTo(map);
  }, [isNavMode, routeMode, routeInfo?.steps, activeStepIdx, compact]);

  // 6. Smoothly center camera in the exact VISIBLE map region (never hidden under Cards or Sheet!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoadedRef.current || routeMode) return;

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
  }, [activeVenue, cityLabel, geojson, isEventsMode, compact, leftInsetPx, mapReadyTick, routeMode]);

  const handleLocateMe = () => {
    requestCompassPermission();
    const map = mapRef.current;
    if (effectiveGps && map) {
      if (isNavMode) {
        const cam = getDynamicNavCamera(routeMode, liveGps?.speedKmh ?? 0);
        setFollowCamera(true);
        setIs3D(true);
        map.easeTo({
          center: [effectiveGps.lng, effectiveGps.lat],
          zoom: cam.zoom,
          pitch: cam.pitch,
          padding: { top: 150, bottom: 200, left: 20, right: 20 },
          bearing: compassHeadingRef.current ?? effectiveGps.heading ?? 0,
          duration: 600,
          essential: true,
        });
      } else {
        const nextFollow = !followCamera;
        setFollowCamera(nextFollow);
        const canvasWidth = containerRef.current?.clientWidth || window.innerWidth;
        const clampedLeft = Math.min(leftInsetPx, Math.max(0, Math.floor(canvasWidth * 0.68)));
        map.flyTo({
          center: [effectiveGps.lng, effectiveGps.lat],
          zoom: nextFollow ? 16.2 : 14.8,
          pitch: nextFollow ? 42 : 0,
          bearing: nextFollow ? (effectiveGps.heading ?? 0) : 0,
          padding: { top: 48, bottom: 48, left: clampedLeft + 28, right: 32 },
          duration: 700,
          essential: true,
        });
      }
    } else {
      pendingFlyToUserRef.current = true;
      setFollowCamera(true);
      if (isNavMode && map && lastRouteOriginRef.current) {
        const cam = getDynamicNavCamera(routeMode, 0);
        setIs3D(true);
        map.easeTo({
          center: [lastRouteOriginRef.current.lng, lastRouteOriginRef.current.lat],
          zoom: cam.zoom,
          pitch: cam.pitch,
          padding: { top: 150, bottom: 200, left: 20, right: 20 },
          duration: 600,
        });
      }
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

  // Switch immediately between route alternatives without refetching!
  const handleSelectRouteOption = (idx: number) => {
    const options = routeInfo?.options;
    const map = mapRef.current;
    if (!options || !options[idx] || !map) return;
    setSelectedOptionIdx(idx);
    setActiveStepIdx(0);
    setExpandedTransitLegIds({});
    const chosen = options[idx];
    renderRouteOverlaysOnMap({
      map,
      options,
      selectedIdx: idx,
      isLiveNav: navPhase === 'active',
      markersRef: transitMarkersRef,
      routeCoordsRef,
      onSelectOption: (nextIdx) => selectRouteOptionRef.current(nextIdx),
    });
    setRouteInfo((prev) =>
      prev
        ? {
            ...prev,
            durationMin: chosen.durationMin,
            distanceKm: chosen.distanceKm,
            steps: chosen.steps,
            transitLegs: chosen.transitLegs,
          }
        : prev
    );
  };
  selectRouteOptionRef.current = handleSelectRouteOption;

  // Start Active Live Navigation (Phase 2: slim dock, 3D Follow, Wake Lock, Turn-by-Turn!)
  const handleStartLiveNavigation = () => {
    requestCompassPermission();
    setNavPhase('active');
    setRideMenuOpen(false);
    setStepsExpanded(false);
    setTransitSheetDetent('peek');
    setTransitDragHeightPx(null);
    setExpandedTransitLegIds({});
    const map = mapRef.current;
    if (map && routeInfo?.options?.length) {
      renderRouteOverlaysOnMap({
        map,
        options: routeInfo.options,
        selectedIdx: Math.min(selectedOptionIdx, routeInfo.options.length - 1),
        isLiveNav: true,
        markersRef: transitMarkersRef,
        routeCoordsRef,
        onSelectOption: (nextIdx) => selectRouteOptionRef.current(nextIdx),
      });
    }
    if (map && effectiveGps && routeMode !== 'transit') {
      const cam = getDynamicNavCamera(routeMode, liveGps?.speedKmh ?? 0);
      setFollowCamera(true);
      setIs3D(true);
      if (headingConeRef.current) {
        headingConeRef.current.style.transform = 'rotate(0deg)';
        unwrappedConeDegRef.current = 0;
      }
      map.easeTo({
        center: [effectiveGps.lng, effectiveGps.lat],
        zoom: cam.zoom,
        pitch: cam.pitch,
        padding: { top: 150, bottom: 165, left: 20, right: 20 },
        bearing: compassHeadingRef.current ?? effectiveGps.heading ?? 0,
        duration: 650,
        essential: true,
      });
    }
  };

  // Exit Active Live Navigation -> back to Route Preview (Phase 1) so user can pick another mode/route OR tap Back!
  const handleStopLiveNavigation = () => {
    setNavPhase('preview');
    setFollowCamera(false);
    setStepsExpanded(false);
    setVoiceEnabled(false);
    setAudioMenuOpen(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const map = mapRef.current;
    if (map && routeInfo?.options?.length) {
      renderRouteOverlaysOnMap({
        map,
        options: routeInfo.options,
        selectedIdx: Math.min(selectedOptionIdx, routeInfo.options.length - 1),
        isLiveNav: false,
        markersRef: transitMarkersRef,
        routeCoordsRef,
        onSelectOption: (nextIdx) => selectRouteOptionRef.current(nextIdx),
      });
    }
    handleShowRouteOverview();
  };

  // Close Route Preview completely -> back to previous screen / venue!
  const handleExitNavigation = () => {
    setRouteMode(null);
    setNavPhase('preview');
    setSelectedOptionIdx(0);
    setFollowCamera(false);
    setStepsExpanded(false);
    setTransitSheetDetent('peek');
    setTransitDragHeightPx(null);
    setExpandedTransitLegIds({});
    setVoiceEnabled(false);
    setAudioMenuOpen(false);
    setRideMenuOpen(false);
    setAllowCenterFallback(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (mapRef.current && is3D) {
      setIs3D(false);
      mapRef.current.easeTo({ pitch: 0, bearing: 0, duration: 400 });
    }
    onClearRoute?.();
  };

  const handleShowRouteOverview = () => {
    const map = mapRef.current;
    if (!map) return;
    setFollowCamera(false);
    setIs3D(false);
    const coords = routeCoordsRef.current;
    if (coords.length >= 2) {
      const bounds = new maplibregl.LngLatBounds();
      for (const c of coords) bounds.extend(c);
      map.fitBounds(bounds, {
        padding: { top: 135, bottom: 185, left: 48, right: 56 },
        pitch: 0,
        bearing: 0,
        maxZoom: 16,
        duration: 600,
      });
    } else if (activeVenue?.lat != null && activeVenue?.lng != null) {
      map.easeTo({
        center: [activeVenue.lng, activeVenue.lat],
        zoom: 14.5,
        pitch: 0,
        bearing: 0,
        duration: 500,
      });
    }
  };

  const trackMobilityClick = (provider: 'uber' | 'bolt' | 'taxi') => {
    apiFetch('/api/v1/public/mobility-partners/click', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    }).catch(() => {});
  };

  const handleShareEta = async () => {
    if (!activeVenue || !routeInfo) return;
    hapticTap('light');
    const origin =
      typeof window !== 'undefined' &&
      window.location.origin.startsWith('http') &&
      !window.location.hostname.includes('localhost')
        ? window.location.origin
        : 'https://clubify-v3.vercel.app';
    // Points to dynamic OpenGraph endpoint so WhatsApp/iMessage renders a rich preview card with the real venue photo!
    const shareUrl = `${origin}/api/v1/public/share/venue/${encodeURIComponent(activeVenue.slug)}`;
    const addressLine = [activeVenue.address, activeVenue.city].filter(Boolean).join(', ');
    const modePhrase =
      language === 'en'
        ? routeMode === 'driving'
          ? 'Driving to'
          : 'Walking to'
        : routeMode === 'driving'
          ? 'Bin mit dem Auto unterwegs zu'
          : 'Bin zu Fuß unterwegs zu';

    const text =
      language === 'en'
        ? `${modePhrase} *${activeVenue.name}*${addressLine ? ` (${addressLine})` : ''}.\nETA *${arrivalTimeLabel}* (~${routeInfo.durationMin} min)`
        : `${modePhrase} *${activeVenue.name}*${addressLine ? ` (${addressLine})` : ''}.\nAnkunft ca. *${arrivalTimeLabel}* (~${routeInfo.durationMin} min)`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${activeVenue.name} · CLUBIFY`,
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unavailable — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      toast(tp('Ankunftszeit kopiert!'), 'success');
    } catch {
      toast(`${text} ${shareUrl}`, 'info');
    }
  };

  const hasAnyMobilityPartner = Boolean(
    mobilityConfig
      ? mobilityConfig.uberEnabled || mobilityConfig.boltEnabled || mobilityConfig.taxiEnabled
      : true
  );

  const uberUrl = useMemo(() => {
    if (!activeVenue || activeVenue.lat == null || activeVenue.lng == null) return '#';
    if (mobilityConfig?.uberAffiliateUrl) return mobilityConfig.uberAffiliateUrl;
    const params = new URLSearchParams({
      action: 'setPickup',
      pickup: 'my_location',
      'dropoff[latitude]': String(activeVenue.lat),
      'dropoff[longitude]': String(activeVenue.lng),
      'dropoff[nickname]': activeVenue.name,
      'dropoff[formatted_address]': [activeVenue.address, activeVenue.city].filter(Boolean).join(', '),
    });
    if (mobilityConfig?.uberClientId) params.set('client_id', mobilityConfig.uberClientId);
    return `https://m.uber.com/ul/?${params.toString()}`;
  }, [activeVenue, mobilityConfig]);

  const boltUrl = useMemo(() => {
    if (!activeVenue || activeVenue.lat == null || activeVenue.lng == null) return '#';
    if (mobilityConfig?.boltAffiliateUrl) return mobilityConfig.boltAffiliateUrl;
    return `https://m.bolt.eu/ride?destination_lat=${activeVenue.lat}&destination_lng=${activeVenue.lng}&destination_name=${encodeURIComponent(activeVenue.name)}`;
  }, [activeVenue, mobilityConfig]);

  const isArrivedAtVenue = useMemo(() => {
    if (!isNavMode || !activeVenue || activeVenue.lat == null || activeVenue.lng == null) return false;
    if (routeInfo?.steps?.[activeStepIdx]?.type === 'arrive') return true;
    if (effectiveGps) {
      return haversineKm(effectiveGps.lat, effectiveGps.lng, activeVenue.lat, activeVenue.lng) * 1000 <= 55;
    }
    return false;
  }, [isNavMode, activeVenue, routeInfo?.steps, activeStepIdx, effectiveGps]);

  const pointCount = isEventsMode ? events.length : venues.length;

  const activeVenueTransitUrl = useMemo(() => {
    if (!activeVenue) return '#';
    const query = encodeURIComponent(
      [activeVenue.name, activeVenue.address, activeVenue.city].filter(Boolean).join(', ')
    );
    return `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=transit`;
  }, [activeVenue]);

  const arrivalTimeLabel = useMemo(() => {
    if (!routeInfo || routeInfo.durationMin <= 0) return '';
    const eta = new Date(Date.now() + routeInfo.durationMin * 60_000);
    return eta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [routeInfo?.durationMin]);

  const currentStep = routeInfo?.steps?.[activeStepIdx] || null;
  const nextStep = routeInfo?.steps?.[activeStepIdx + 1] || null;
  const activeTransitLeg =
    routeMode === 'transit' && routeInfo?.transitLegs
      ? routeInfo.transitLegs[activeStepIdx] || routeInfo.transitLegs[0] || null
      : null;
  const nextTransitLeg =
    routeMode === 'transit' && routeInfo?.transitLegs
      ? routeInfo.transitLegs[activeStepIdx + 1] || null
      : null;

  // Live distance countdown to upcoming maneuver when GPS is active
  const liveStepDistanceM = useMemo(() => {
    if (!currentStep) return 0;
    if (liveGps && !routeInfo?.fromCenter && currentStep.type !== 'arrive') {
      const targetLoc = nextStep?.location || currentStep.location;
      return Math.round(haversineKm(liveGps.lat, liveGps.lng, targetLoc[1], targetLoc[0]) * 1000);
    }
    return currentStep.distanceM;
  }, [currentStep, nextStep, liveGps, routeInfo?.fromCenter]);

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

  const formatStopsWord = (cnt: number) => {
    if (cnt === 1) {
      if (language === 'de') return 'Station';
      if (language === 'en') return 'stop';
    }
    return tp('Stationen');
  };

  const handleTransitDragStart = (clientY: number, captureTarget?: HTMLElement | null, pointerId?: number) => {
    transitDragStartYRef.current = clientY;
    const h = previewSheetRef.current?.getBoundingClientRect().height || 280;
    transitDragStartHeightRef.current = h;
    if (captureTarget && pointerId != null) {
      try {
        captureTarget.setPointerCapture(pointerId);
      } catch {}
    }
  };

  const handleTransitDragMove = (clientY: number) => {
    const startY = transitDragStartYRef.current;
    if (startY == null) return;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const dy = clientY - startY;
    const nextH = Math.max(
      Math.round(vh * 0.28),
      Math.min(Math.round(vh * 0.94), Math.round(transitDragStartHeightRef.current - dy))
    );
    setTransitDragHeightPx(nextH);
  };

  const handleTransitDragEnd = (clientY: number) => {
    const startY = transitDragStartYRef.current;
    transitDragStartYRef.current = null;
    if (startY == null) {
      setTransitDragHeightPx(null);
      return;
    }
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const dy = clientY - startY;
    const endH = transitDragHeightPx ?? transitDragStartHeightRef.current;
    const endRatio = endH / vh;
    let nextDetent: 'peek' | 'half' | 'full' = transitSheetDetent;
    if (dy < -160 || endRatio >= 0.78) {
      nextDetent = 'full';
    } else if (dy > 160 || endRatio < 0.43) {
      nextDetent = 'peek';
    } else if (dy < -24) {
      nextDetent = transitSheetDetent === 'peek' ? 'half' : 'full';
    } else if (dy > 24) {
      nextDetent = transitSheetDetent === 'full' ? 'half' : 'peek';
    }
    setTransitSheetDetent(nextDetent);
    setTransitDragHeightPx(null);
  };

  const handleTransitDragCancel = () => {
    transitDragStartYRef.current = null;
    setTransitDragHeightPx(null);
  };

  const renderTransitLegCard = (
    leg: TransitLeg,
    idx: number,
    opts?: { active?: boolean; onJump?: () => void }
  ) => {
    if (leg.mode === 'WALK') {
      return (
        <div
          key={`walk-${leg.id}`}
          onClick={() => opts?.onJump?.()}
          className={`px-2.5 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 transition-colors ${
            opts?.onJump ? 'cursor-pointer' : ''
          } ${
            opts?.active
              ? 'bg-violet-600/20 border-violet-400/40 text-white'
              : 'bg-white/[0.025] border-white/6 text-zinc-300'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 truncate">
            <Footprints className="w-3 h-3 text-violet-400 shrink-0" />
            <span className="font-medium text-zinc-200">{tp('Zu Fuß')}</span>
            <span className="text-zinc-400 truncate">→ {leg.toName.replace(/^Wien\s+/, '')}</span>
          </span>
          <span className="text-[10px] text-zinc-400 shrink-0 tabular-nums">
            {leg.durationMin} min{leg.distanceM ? ` · ${leg.distanceM} m` : ''}
          </span>
        </div>
      );
    }

    const dep = leg.startTime
      ? new Date(leg.startTime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    const arr = leg.endTime
      ? new Date(leg.endTime).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';
    const stopsCount = (leg.intermediateStops?.length ?? 0) + 1;
    const isLegOpen = Boolean(expandedTransitLegIds[leg.id]);
    const carTip =
      leg.boardingPos === 'front'
        ? tp('Vorne einsteigen')
        : leg.boardingPos === 'back'
          ? tp('Hinten einsteigen')
          : leg.boardingPos === 'middle'
            ? tp('Mittig einsteigen')
            : '';
    const nextDeps = leg.fromStopId
      ? transitNextDeps[`${leg.fromStopId}_${leg.routeName}_${leg.headsign}`] || []
      : [];

    return (
      <div
        key={`detail-${leg.id}-${idx}`}
        role="button"
        tabIndex={0}
        onClick={() => {
          opts?.onJump?.();
          setExpandedTransitLegIds((prev) => ({
            ...prev,
            [leg.id]: !prev[leg.id],
          }));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            opts?.onJump?.();
            setExpandedTransitLegIds((prev) => ({
              ...prev,
              [leg.id]: !prev[leg.id],
            }));
          }
        }}
        className={`p-2 rounded-xl border text-[11px] space-y-1.5 transition-colors cursor-pointer select-none ${
          isLegOpen || opts?.active
            ? 'bg-white/[0.07] border-violet-400/35'
            : 'bg-white/[0.04] hover:bg-white/[0.06] border-white/8'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              style={{ backgroundColor: leg.color }}
              className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-white shrink-0"
            >
              {leg.routeName}
            </span>
            <span className="font-bold text-white truncate">
              {leg.headsign ? `${tp('Richtung')} ${leg.headsign}` : leg.toName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-zinc-300 font-semibold tabular-nums">
              {dep}
              {arr ? `–${arr}` : ''}
            </span>
            {isLegOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-violet-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </div>
        </div>

        {!isLegOpen ? (
          <div className="flex items-center flex-wrap gap-1.5 text-[10px] text-zinc-300">
            <span>
              {leg.fromName.replace(/^Wien\s+/, '')}
              {leg.fromTrack ? ` (${tp('Bahnsteig')} ${leg.fromTrack})` : ''}
            </span>
            <span className="text-zinc-500">→</span>
            <span className="font-semibold text-violet-300">
              {tp('Aussteigen bei')} {leg.toName.replace(/^Wien\s+/, '')}
              {leg.toTrack ? ` (${tp('Bahnsteig')} ${leg.toTrack})` : ''}
            </span>
            {stopsCount > 0 && (
              <span className="text-zinc-500">
                · {stopsCount} {formatStopsWord(stopsCount)}
              </span>
            )}
          </div>
        ) : (
          <div className="ml-2 pl-3 border-l-2 space-y-2 py-0.5" style={{ borderColor: leg.color }}>
            <div className="relative flex items-center justify-between gap-2 text-[10.5px]">
              <span
                className="absolute -left-[17px] w-2.5 h-2.5 rounded-full border-2 border-zinc-950"
                style={{ backgroundColor: leg.color }}
              />
              <span className="font-bold text-white">
                {leg.fromName.replace(/^Wien\s+/, '')}
                {leg.fromTrack ? ` (${tp('Bahnsteig')} ${leg.fromTrack})` : ''}
              </span>
              {dep && <span className="font-mono text-zinc-300 tabular-nums">{dep}</span>}
            </div>

            {leg.intermediateStopDetails && leg.intermediateStopDetails.length > 0 ? (
              leg.intermediateStopDetails.map((st, sIdx) => (
                <div
                  key={`${leg.id}-st-${sIdx}`}
                  className="relative flex items-center justify-between gap-2 text-[10px] text-zinc-300"
                >
                  <span className="absolute -left-[16px] w-2 h-2 rounded-full bg-white border border-zinc-900" />
                  <span className="truncate">{st.name}</span>
                  {st.time && (
                    <span className="font-mono text-zinc-500 tabular-nums shrink-0">{st.time}</span>
                  )}
                </div>
              ))
            ) : (
              <div className="text-[10px] text-zinc-400">
                {stopsCount} {formatStopsWord(stopsCount)} · {leg.durationMin} min
              </div>
            )}

            <div className="relative flex items-center justify-between gap-2 text-[10.5px]">
              <span
                className="absolute -left-[17px] w-2.5 h-2.5 rounded-full bg-white border-2"
                style={{ borderColor: leg.color }}
              />
              <span className="font-bold text-violet-300">
                {tp('Aussteigen bei')} {leg.toName.replace(/^Wien\s+/, '')}
                {leg.toTrack ? ` (${tp('Bahnsteig')} ${leg.toTrack})` : ''}
              </span>
              {arr && <span className="font-mono text-zinc-300 tabular-nums">{arr}</span>}
            </div>
          </div>
        )}

        {nextDeps.length > 0 && (
          <div className="flex items-center flex-wrap gap-1 text-[10px] text-emerald-300/90">
            <span className="font-semibold text-zinc-400">{tp('Nächste Abfahrten')}:</span>
            <span className="font-mono tabular-nums text-emerald-300">{nextDeps.join(' · ')}</span>
          </div>
        )}

        {(carTip || leg.exitHint) && (
          <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
            {carTip && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-[10px] font-semibold text-amber-300">
                {carTip}
              </span>
            )}
            {leg.exitHint && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[10px] text-zinc-300 truncate max-w-[200px]">
                {tp('Ausgang')} {leg.exitHint}
              </span>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={
        isNavMode
          ? 'fixed inset-0 z-[75] lg:relative lg:inset-auto lg:z-auto w-full h-full bg-[#07070D]'
          : 'relative w-full h-full bg-[#07070D]'
      }
    >
      <div ref={containerRef} className="w-full h-full" />

      {!compact && (
        <>
          {/* Top-Left Live Count Pill (Always visible on Desktop, hidden in Mobile Fullscreen Nav!) */}
          <div
            style={{ left: `${leftInsetPx + 14}px` }}
            className={`${
              isNavMode ? 'hidden lg:inline-flex' : 'inline-flex'
            } absolute top-3.5 z-10 px-3 py-1.5 rounded-full bg-zinc-950/85 backdrop-blur-xl border border-white/12 text-xs text-zinc-200 items-center gap-1.5 shadow-xl pointer-events-none transition-[left] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]`}
          >
            <MapPin className="w-3.5 h-3.5 text-violet-400" />
            <span className="font-semibold text-white">{cityLabel || t.homeExp.hero.cityAll}</span>
            <span className="text-zinc-400">· {pointCount}</span>
          </div>

          {/* ═══════════════════════════════════════════════════════════════════
              MOBILE PHASE 1 (PREVIEW): Clean Top-Left "← Zurück" Pill (exits back to venue!)
             ═══════════════════════════════════════════════════════════════════ */}
          {isNavMode && !isLiveNavigating && (
            <button
              type="button"
              onClick={handleExitNavigation}
              className="lg:hidden absolute top-[max(0.75rem,var(--safe-top))] left-3 z-30 px-3.5 py-2 rounded-full bg-zinc-950/92 backdrop-blur-xl border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-violet-400" />
              {t.common.back}
            </button>
          )}

          {/* ═══════════════════════════════════════════════════════════════════
              MOBILE PHASE 2 (ACTIVE LIVE NAV):
              - Foot / Driving: Top Turn-by-Turn Banner + Lane Guidance
              - Public Transit: Ultra-Slim Top Next-Cue Pill (Full Details Live at Bottom!)
             ═══════════════════════════════════════════════════════════════════ */}
          {isLiveNavigating && routeMode === 'transit' && activeTransitLeg && (
            <div className="lg:hidden absolute top-[max(0.75rem,var(--safe-top))] inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[440px] z-30 pointer-events-none flex justify-center">
              <div className="pointer-events-auto max-w-full px-3 py-2 rounded-full bg-zinc-950/92 backdrop-blur-xl border border-white/15 shadow-xl flex items-center gap-2 text-xs">
                {activeTransitLeg.mode === 'WALK' ? (
                  <>
                    <span className="w-6 h-6 rounded-full bg-violet-600 text-white flex items-center justify-center shrink-0">
                      <Footprints className="w-3.5 h-3.5" />
                    </span>
                    <span className="font-bold text-white truncate">
                      {activeTransitLeg.durationMin}m {tp('Zu Fuß')} → {activeTransitLeg.toName.replace(/^Wien\s+/, '')}
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      style={{ backgroundColor: activeTransitLeg.color }}
                      className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white shrink-0 leading-tight"
                    >
                      {activeTransitLeg.routeName}
                    </span>
                    <span className="font-semibold text-white truncate">
                      {tp('Aussteigen bei')} {activeTransitLeg.toName.replace(/^Wien\s+/, '')}
                    </span>
                    {activeTransitLeg.endTime && (
                      <span className="text-zinc-400 font-mono tabular-nums shrink-0">
                        {new Date(activeTransitLeg.endTime).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {isLiveNavigating && routeMode !== 'transit' && (
            <div className="lg:hidden absolute top-[max(0.75rem,var(--safe-top))] inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[440px] z-30 flex flex-col">
              <button
                type="button"
                onClick={() => setStepsExpanded((v) => !v)}
                className="w-full text-left rounded-2xl bg-zinc-950/96 backdrop-blur-2xl border border-violet-500/40 overflow-hidden shadow-2xl shadow-black/80 cursor-pointer"
              >
                <div className="p-3 flex items-center gap-3">
                  {activeTransitLeg ? (
                    activeTransitLeg.mode === 'WALK' ? (
                      <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-violet-600/40">
                        <Footprints className="w-6 h-6" />
                      </div>
                    ) : (
                      <div
                        style={{ backgroundColor: activeTransitLeg.color }}
                        className="w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0 shadow-lg font-extrabold text-sm tracking-tight px-1 text-center"
                      >
                        {activeTransitLeg.routeName}
                      </div>
                    )
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-violet-600/40">
                      {routeInfo?.loading && !currentStep ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : currentStep ? (
                        <ManeuverIcon
                          type={currentStep.type}
                          modifier={currentStep.modifier}
                          className="w-6 h-6"
                        />
                      ) : (
                        <Navigation className="w-6 h-6" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    {!effectiveGps && !allowCenterFallback ? (
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-zinc-100 inline-flex items-center gap-2">
                          {gpsStatus === 'denied' ? (
                            tp('Standort nicht freigegeben')
                          ) : (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin text-sky-400 shrink-0" />
                              {tp('Suche GPS-Signal...')}
                            </>
                          )}
                        </div>
                        {gpsStatus === 'denied' && (
                          <div className="text-[11px] text-zinc-400">
                            {activeVenue.name}
                          </div>
                        )}
                      </div>
                    ) : routeInfo?.loading && !currentStep ? (
                      <div className="text-sm font-semibold text-zinc-200">
                        {tp('Route wird berechnet...')}
                      </div>
                    ) : activeTransitLeg ? (
                      activeTransitLeg.mode === 'WALK' ? (
                        <>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-lg font-extrabold text-white tracking-tight tabular-nums leading-none">
                              {activeTransitLeg.durationMin} min
                            </span>
                            {activeTransitLeg.distanceM ? (
                              <span className="text-xs font-semibold text-zinc-400">
                                {formatMeters(activeTransitLeg.distanceM)}
                              </span>
                            ) : null}
                            {effectiveGps && (
                              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-400/25">
                                GPS
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs sm:text-sm font-semibold text-zinc-100 leading-snug truncate">
                            {tp('Zu Fuß')} → {activeTransitLeg.toName.replace(/^Wien\s+/, '')}
                          </div>
                        </>
                      ) : (
                        (() => {
                          const dep = activeTransitLeg.startTime
                            ? new Date(activeTransitLeg.startTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '';
                          const arr = activeTransitLeg.endTime
                            ? new Date(activeTransitLeg.endTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '';
                          const stopsCnt = (activeTransitLeg.intermediateStops?.length ?? 0) + 1;
                          const tip =
                            activeTransitLeg.boardingPos === 'front'
                              ? tp('Vorne einsteigen')
                              : activeTransitLeg.boardingPos === 'back'
                                ? tp('Hinten einsteigen')
                                : activeTransitLeg.boardingPos === 'middle'
                                  ? tp('Mittig einsteigen')
                                  : '';
                          const deps = activeTransitLeg.fromStopId
                            ? transitNextDeps[
                                `${activeTransitLeg.fromStopId}_${activeTransitLeg.routeName}_${activeTransitLeg.headsign}`
                              ] || []
                            : [];
                          return (
                            <>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {dep && (
                                  <span className="text-sm font-extrabold text-white tabular-nums leading-none">
                                    {dep}
                                    {arr ? `–${arr}` : ''}
                                  </span>
                                )}
                                {activeTransitLeg.fromTrack && (
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">
                                    {tp('Bahnsteig')} {activeTransitLeg.fromTrack}
                                  </span>
                                )}
                                <span className="text-[10px] font-semibold text-zinc-400">
                                  · {stopsCnt} {formatStopsWord(stopsCnt)}
                                </span>
                              </div>
                              <div className="mt-0.5 text-xs sm:text-sm font-bold text-white leading-snug truncate">
                                {activeTransitLeg.headsign
                                  ? `${tp('Richtung')} ${activeTransitLeg.headsign}`
                                  : activeTransitLeg.toName}
                              </div>
                              <div className="mt-1 flex items-center flex-wrap gap-1 text-[10px]">
                                <span className="text-violet-300 font-semibold">
                                  {tp('Aussteigen bei')} {activeTransitLeg.toName.replace(/^Wien\s+/, '')}
                                  {activeTransitLeg.toTrack ? ` (${tp('Bahnsteig')} ${activeTransitLeg.toTrack})` : ''}
                                </span>
                                {tip && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/30 text-amber-300 font-semibold">
                                    {tip}
                                  </span>
                                )}
                                {activeTransitLeg.exitHint && (
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">
                                    {tp('Ausgang')} {activeTransitLeg.exitHint}
                                  </span>
                                )}
                                {deps.length > 0 && (
                                  <span className="text-emerald-300 font-mono tabular-nums">
                                    · {deps.slice(0, 3).join(' · ')}
                                  </span>
                                )}
                              </div>
                            </>
                          );
                        })()
                      )
                    ) : currentStep ? (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          {currentStep.type !== 'arrive' && liveStepDistanceM > 0 && (
                            <span className="text-xl font-extrabold text-white tracking-tight tabular-nums leading-none">
                              {formatMeters(liveStepDistanceM)}
                            </span>
                          )}
                          {currentStep.exitBadge && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-600 text-white tracking-tight">
                              {currentStep.exitBadge}
                            </span>
                          )}
                          {effectiveGps && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-300 border border-sky-400/25">
                              GPS
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs sm:text-sm font-semibold text-zinc-100 leading-snug line-clamp-2">
                          {getManeuverLabel(currentStep, tp)}
                        </div>
                      </>
                    ) : null}
                  </div>

                  {routeInfo && routeInfo.steps.length > 1 && (
                    <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-400 shrink-0">
                      {stepsExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  )}
                </div>

                {/* Real OpenStreetMap Lane Guidance Bar (ONLY shown on multi-lane roads / highway exits!) */}
                {routeMode === 'driving' &&
                  currentStep &&
                  liveStepDistanceM <= 800 &&
                  (() => {
                    const lanes = parseOsmTurnLanes(
                      roadLanesInfo?.turnLanes,
                      roadLanesInfo?.lanes,
                      currentStep
                    );
                    if (!lanes) return null;
                    return (
                      <div className="px-3 py-2 bg-violet-950/55 border-t border-white/10 flex items-center justify-center gap-4">
                        {lanes.map((lane, i) => (
                          <div key={i} className="flex items-center gap-4">
                            {i > 0 && <span className="h-5 border-l border-dashed border-white/25" />}
                            {lane.dir === 'left' ? (
                              <CornerUpLeft
                                className={`w-5 h-5 ${
                                  lane.active ? 'text-white scale-110' : 'text-white/30'
                                }`}
                              />
                            ) : lane.dir === 'right' ? (
                              <CornerUpRight
                                className={`w-5 h-5 ${
                                  lane.active ? 'text-white scale-110' : 'text-white/30'
                                }`}
                              />
                            ) : (
                              <ArrowUp
                                className={`w-5 h-5 ${
                                  lane.active ? 'text-white scale-110' : 'text-white/30'
                                }`}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                {/* Dynamic Exit / Turn Approach Countdown Progress Bar (ticks smoothly as you get closer!) */}
                {currentStep &&
                  currentStep.type !== 'arrive' &&
                  currentStep.distanceM > 0 &&
                  liveStepDistanceM <= (routeMode === 'driving' ? 600 : 200) && (
                    <div className="h-1 w-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-400 to-white transition-all duration-300"
                        style={{
                          width: `${Math.max(
                            6,
                            Math.min(
                              100,
                              Math.round(
                                (1 -
                                  liveStepDistanceM /
                                    Math.max(
                                      currentStep.distanceM,
                                      routeMode === 'driving' ? 600 : 200
                                    )) *
                                  100
                              )
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  )}
              </button>

              {/* Google-Maps-Style Attached "Danach:" Next-Step Pill tucked under top-left! */}
              {(nextTransitLeg || nextStep) && !stepsExpanded && (
                <div className="self-start ml-2 -mt-[1px] px-3 py-1.5 rounded-b-xl bg-zinc-900/95 backdrop-blur-xl border border-t-0 border-violet-500/35 shadow-xl inline-flex items-center gap-2 text-xs font-bold text-zinc-100 max-w-[92%]">
                  <span className="text-zinc-400 font-semibold shrink-0">{tp('Danach')}:</span>
                  {nextTransitLeg ? (
                    nextTransitLeg.mode === 'WALK' ? (
                      <span className="inline-flex items-center gap-1.5 truncate text-zinc-200">
                        <Footprints className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                        <span className="truncate">
                          {nextTransitLeg.durationMin}m → {nextTransitLeg.toName.replace(/^Wien\s+/, '')}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <span
                          style={{ backgroundColor: nextTransitLeg.color }}
                          className="px-1.5 py-0.5 rounded text-[10px] font-extrabold text-white shrink-0 leading-none"
                        >
                          {nextTransitLeg.routeName}
                        </span>
                        <span className="truncate">
                          {nextTransitLeg.toName.replace(/^Wien\s+/, '')}
                        </span>
                      </span>
                    )
                  ) : nextStep ? (
                    <ManeuverIcon
                      type={nextStep.type}
                      modifier={nextStep.modifier}
                      className="w-4 h-4 text-violet-300"
                    />
                  ) : null}
                </div>
              )}

              {/* Expandable Full Step-by-Step List (Driving & Foot Navigation) */}
              {stepsExpanded && routeInfo && routeInfo.steps.length > 0 && (
                <div className="max-h-60 overflow-y-auto rounded-2xl bg-zinc-950/95 backdrop-blur-2xl border border-white/12 divide-y divide-white/[0.06] shadow-2xl">
                  {routeInfo.steps.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(idx);
                        setFollowCamera(false);
                        mapRef.current?.easeTo({
                          center: st.location,
                          zoom: 16.8,
                          duration: 450,
                        });
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                        idx === activeStepIdx
                          ? 'bg-violet-600/20 text-white'
                          : 'text-zinc-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      <ManeuverIcon
                        type={st.type}
                        modifier={st.modifier}
                        className={`w-4 h-4 shrink-0 ${
                          idx === activeStepIdx ? 'text-violet-400' : 'text-zinc-400'
                        }`}
                      />
                      <span className="text-xs font-medium flex-1 truncate">
                        {getManeuverLabel(st, tp)}
                      </span>
                      {st.distanceM > 0 && (
                        <span className="text-[11px] font-semibold text-zinc-400 shrink-0">
                          {formatMeters(st.distanceM)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Right-Side Floating Map Controls (GPS, Zoom +/−, 3D Tilt) */}
          <div
            className={`absolute right-3.5 z-20 flex flex-col gap-1.5 ${
              isNavMode ? 'top-28 lg:top-16' : 'top-16'
            }`}
          >
            <button
              type="button"
              onClick={handleLocateMe}
              title={tp('Mein Standort')}
              aria-label={tp('Mein Standort')}
              className={`w-9 h-9 rounded-xl backdrop-blur-xl border flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                effectiveGps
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

          {/* Bottom-Left Subtle Crowd Status Legend (Desktop/Tablet, hidden in Nav Mode) */}
          {!isEventsMode && !isNavMode && (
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

          {/* ═══════════════════════════════════════════════════════════════════
              BOTTOM NAVIGATION DOCK (Fullscreen Native Bar on Mobile, Compact on Desktop)
             ═══════════════════════════════════════════════════════════════════ */}
          {activeVenue?.lat != null && activeVenue?.lng != null && (
            <>
              {isNavMode ? (
                <div
                  className={`absolute inset-x-3 bottom-[max(0.75rem,var(--safe-bottom))] sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[440px] lg:left-auto lg:translate-x-0 lg:right-4 lg:bottom-4 lg:w-[390px] flex flex-col gap-2 ${
                    transitSheetDetent !== 'peek' && routeMode === 'transit' && (!rideMenuOpen || isLiveNavigating)
                      ? 'z-40'
                      : 'z-30'
                  }`}
                >
                  {/* Arrival Banner (< 50m from venue door — Mobile Active Nav only!) */}
                  {isLiveNavigating && isArrivedAtVenue && (
                    <div className="lg:hidden rounded-2xl bg-emerald-950/95 backdrop-blur-2xl border border-emerald-400/40 p-3 shadow-2xl flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-emerald-200">{tp('Angekommen!')}</div>
                          <div className="text-[11px] text-emerald-100/80 truncate">
                            {activeVenue.name} ·{' '}
                            {activeVenue.waitMinutes > 0
                              ? `~${activeVenue.waitMinutes} min`
                              : t.homeExp.discover.noWaitShort}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleExitNavigation();
                          navigate('/tickets');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {tp('QR-Pass öffnen')}
                      </button>
                    </div>
                  )}

                  {/* Live Speedometer (km/h) & EU Speed Limit Sign in Driving Mode (Mobile Active Nav only!) */}
                  {isLiveNavigating && routeMode === 'driving' && (
                    <div className="lg:hidden flex items-center gap-2 self-start">
                      <div
                        className={`px-3 py-1.5 rounded-2xl backdrop-blur-xl border shadow-xl flex items-baseline gap-1 transition-colors ${
                          speedLimitKmh != null && (liveGps?.speedKmh ?? 0) > speedLimitKmh + 5
                            ? 'bg-rose-950/90 border-rose-400/50 text-rose-200'
                            : 'bg-zinc-950/92 border-white/15 text-white'
                        }`}
                      >
                        <span className="text-lg font-extrabold tabular-nums leading-none">
                          {liveGps?.speedKmh ?? 0}
                        </span>
                        <span className="text-[10px] font-semibold text-zinc-400">km/h</span>
                      </div>
                      {speedLimitKmh != null && (
                        <div
                          title={`Max ${speedLimitKmh} km/h`}
                          className="w-10 h-10 rounded-full bg-white border-[3.5px] border-rose-600 shadow-xl flex items-center justify-center shrink-0"
                        >
                          <span className="text-xs font-black text-zinc-950 tabular-nums leading-none">
                            {speedLimitKmh}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Floating Action Pills: Zentrieren + Übersicht + ETA Teilen (Mobile Active Nav only!) */}
                  {isLiveNavigating && (
                    <div className="lg:hidden flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleLocateMe}
                        className={`px-3 py-1.5 rounded-full backdrop-blur-xl border text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl transition-colors cursor-pointer ${
                          followCamera
                            ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
                            : 'bg-zinc-950/92 border-white/15 text-zinc-200 hover:text-white'
                        }`}
                      >
                        <LocateFixed className="w-3.5 h-3.5 text-sky-400" />
                        {tp('Zentrieren')}
                      </button>

                      <button
                        type="button"
                        onClick={handleShowRouteOverview}
                        className="px-3 py-1.5 rounded-full bg-zinc-950/92 backdrop-blur-xl border border-white/15 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl transition-colors cursor-pointer"
                      >
                        <MapIcon className="w-3.5 h-3.5 text-violet-400" />
                        {tp('Übersicht')}
                      </button>

                      {routeInfo && routeInfo.durationMin > 0 && (
                        <button
                          type="button"
                          onClick={handleShareEta}
                          className="ml-auto px-3 py-1.5 rounded-full bg-zinc-950/92 backdrop-blur-xl border border-white/15 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5 text-amber-400" />
                          {tp('ETA teilen')}
                        </button>
                      )}
                    </div>
                  )}

                  {/* ═══════════════════════════════════════════════════════════
                      PHASE 2 (ACTIVE NAV):
                      - Transit: 3-Stage Draggable Bottom Sheet (all exit/platform/boarding details right under your thumb!)
                      - Foot/Driving: Ultra-Slim 1-Row Bottom Dock (Max Map Real Estate!)
                     ═══════════════════════════════════════════════════════════ */}
                  {isLiveNavigating ? (
                    routeMode === 'transit' && routeInfo?.transitLegs && routeInfo.transitLegs.length > 0 ? (
                      <div
                        ref={previewSheetRef}
                        style={
                          transitDragHeightPx != null ? { height: `${transitDragHeightPx}px` } : undefined
                        }
                        className={`rounded-2xl bg-zinc-950/96 backdrop-blur-2xl border border-white/15 px-3.5 py-2.5 shadow-2xl shadow-black/80 flex flex-col gap-2 overflow-hidden ${
                          transitDragHeightPx == null ? 'transition-[height,max-height] duration-200 ease-out' : ''
                        } ${
                          transitDragHeightPx != null
                            ? ''
                            : transitSheetDetent === 'full'
                              ? 'h-[calc(100dvh-1.75rem)] lg:h-[82vh]'
                              : transitSheetDetent === 'half'
                                ? 'h-[58dvh]'
                                : ''
                        }`}
                      >
                        {/* Drag Handle Pill (bottom / middle / full top) */}
                        <div
                          onPointerDown={(e) =>
                            handleTransitDragStart(e.clientY, e.currentTarget as HTMLElement, e.pointerId)
                          }
                          onPointerMove={(e) => handleTransitDragMove(e.clientY)}
                          onPointerUp={(e) => handleTransitDragEnd(e.clientY)}
                          onPointerCancel={handleTransitDragCancel}
                          className="shrink-0 flex items-center justify-center py-1.5 -mt-1 -mb-1 select-none touch-none cursor-ns-resize"
                        >
                          <div className="w-11 h-1.5 rounded-full bg-white/30 hover:bg-white/45 transition-colors" />
                        </div>

                        {/* Summary Header + Beenden (also draggable!) */}
                        <div
                          onPointerDown={(e) => {
                            if ((e.target as HTMLElement).closest('button, a')) return;
                            handleTransitDragStart(e.clientY);
                          }}
                          onPointerMove={(e) => handleTransitDragMove(e.clientY)}
                          onPointerUp={(e) => handleTransitDragEnd(e.clientY)}
                          onPointerCancel={handleTransitDragCancel}
                          className="shrink-0 flex items-center justify-between gap-2 touch-none select-none"
                        >
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-xl font-extrabold text-white tracking-tight">
                                {routeInfo.durationMin > 0 ? `${routeInfo.durationMin} min` : '…'}
                              </span>
                              {routeInfo.distanceKm > 0 && (
                                <span className="text-xs font-medium text-zinc-400">
                                  {routeInfo.distanceKm.toFixed(1).replace('.', ',')} km
                                  {arrivalTimeLabel ? ` · ${arrivalTimeLabel}` : ''}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate">{activeVenue.name}</div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {routeInfo.transitLegs.length > 1 && (
                              <div className="inline-flex items-center rounded-xl bg-white/[0.05] border border-white/10 overflow-hidden">
                                <button
                                  type="button"
                                  disabled={activeStepIdx <= 0}
                                  onClick={() => {
                                    const nextIdx = Math.max(0, activeStepIdx - 1);
                                    setActiveStepIdx(nextIdx);
                                    const leg = routeInfo.transitLegs?.[nextIdx];
                                    if (leg?.fromCoord) {
                                      setFollowCamera(false);
                                      mapRef.current?.easeTo({ center: leg.fromCoord, zoom: 15.6, duration: 450 });
                                    }
                                  }}
                                  aria-label="Previous leg"
                                  className="h-9 px-2 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] font-bold text-zinc-300 tabular-nums px-1">
                                  {Math.min(activeStepIdx + 1, routeInfo.transitLegs.length)}/{routeInfo.transitLegs.length}
                                </span>
                                <button
                                  type="button"
                                  disabled={activeStepIdx >= routeInfo.transitLegs.length - 1}
                                  onClick={() => {
                                    const nextIdx = Math.min(routeInfo.transitLegs!.length - 1, activeStepIdx + 1);
                                    setActiveStepIdx(nextIdx);
                                    const leg = routeInfo.transitLegs?.[nextIdx];
                                    if (leg?.fromCoord) {
                                      setFollowCamera(false);
                                      mapRef.current?.easeTo({ center: leg.fromCoord, zoom: 15.6, duration: 450 });
                                    }
                                  }}
                                  aria-label="Next leg"
                                  className="h-9 px-2 text-zinc-300 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={handleStopLiveNavigation}
                              className="h-9 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              {tp('Beenden')}
                            </button>
                          </div>
                        </div>

                        {/* Active Step + Scrollable All Legs / Stops Timeline right at Bottom */}
                        <div
                          className={`min-h-0 flex-1 overflow-y-auto space-y-1.5 pr-0.5 pt-1.5 border-t border-white/10 ${
                            transitSheetDetent === 'peek' && transitDragHeightPx == null ? 'max-h-44' : ''
                          }`}
                        >
                          {routeInfo.transitLegs
                            .map((leg, idx) => ({ leg, idx }))
                            .filter(({ idx }) =>
                              transitSheetDetent === 'peek' && transitDragHeightPx == null
                                ? idx === activeStepIdx
                                : true
                            )
                            .map(({ leg, idx }) =>
                              renderTransitLegCard(leg, idx, {
                                active: idx === activeStepIdx,
                                onJump: () => {
                                  setActiveStepIdx(idx);
                                  if (leg.fromCoord) {
                                    setFollowCamera(false);
                                    mapRef.current?.easeTo({
                                      center: leg.fromCoord,
                                      zoom: 15.6,
                                      duration: 450,
                                    });
                                  }
                                },
                              })
                            )}
                        </div>
                      </div>
                    ) : (
                    <div className="rounded-2xl bg-zinc-950/95 backdrop-blur-2xl border border-white/15 px-3.5 py-2.5 shadow-2xl shadow-black/80 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-xl font-extrabold text-white tracking-tight">
                            {routeInfo && routeInfo.durationMin > 0 ? `${routeInfo.durationMin} min` : '…'}
                          </span>
                          {routeInfo && routeInfo.distanceKm > 0 && (
                            <span className="text-xs font-medium text-zinc-400">
                              {routeInfo.distanceKm.toFixed(1).replace('.', ',')} km
                              {arrivalTimeLabel ? ` · ${arrivalTimeLabel}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-400 truncate">{activeVenue.name}</div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Audio & Vibration Controls Popover */}
                        <div className="relative flex items-center">
                          {audioMenuOpen && (
                            <div className="absolute bottom-11 right-0 w-64 rounded-2xl bg-zinc-950/98 backdrop-blur-2xl border border-white/15 p-3.5 shadow-2xl shadow-black/85 space-y-3 z-40">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5">
                                  {voiceEnabled && navVolume > 0 ? (
                                    <Volume2 className="w-3.5 h-3.5 text-violet-400" />
                                  ) : (
                                    <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
                                  )}
                                  {tp('Sprachansagen')}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoiceEnabled((v) => {
                                      const next = !v;
                                      if (next) {
                                        if (navVolume === 0) setNavVolume(0.8);
                                        lastSpokenStepRef.current = '';
                                      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                                        window.speechSynthesis.cancel();
                                      }
                                      return next;
                                    });
                                  }}
                                  className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                                    voiceEnabled && navVolume > 0 ? 'bg-violet-600' : 'bg-white/15'
                                  }`}
                                >
                                  <span
                                    className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                      voiceEnabled && navVolume > 0 ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                                  <span>{tp('Lautstärke')}</span>
                                  <span className="font-semibold text-zinc-200">
                                    {Math.round((voiceEnabled ? navVolume : 0) * 100)} %
                                  </span>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={Math.round((voiceEnabled ? navVolume : 0) * 100)}
                                  onChange={(e) => {
                                    const nextVol = Number(e.target.value) / 100;
                                    setNavVolume(nextVol);
                                    if (nextVol > 0 && !voiceEnabled) {
                                      setVoiceEnabled(true);
                                      lastSpokenStepRef.current = '';
                                    } else if (nextVol === 0) {
                                      setVoiceEnabled(false);
                                      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                                        window.speechSynthesis.cancel();
                                      }
                                    }
                                  }}
                                  className="w-full h-1.5 rounded-lg appearance-none bg-white/15 accent-violet-500 cursor-pointer"
                                />
                              </div>
                              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5">
                                  <Vibrate
                                    className={`w-3.5 h-3.5 ${
                                      hapticsEnabled ? 'text-violet-400' : 'text-zinc-500'
                                    }`}
                                  />
                                  {tp('Vibrationen')}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHapticsEnabled((prev) => {
                                      const next = !prev;
                                      if (next) {
                                        hapticTap('light');
                                        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                                          navigator.vibrate(45);
                                        }
                                      }
                                      return next;
                                    });
                                  }}
                                  className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                                    hapticsEnabled ? 'bg-violet-600' : 'bg-white/15'
                                  }`}
                                >
                                  <span
                                    className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                      hapticsEnabled ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => setAudioMenuOpen((v) => !v)}
                            aria-label={tp('Sprachansagen')}
                            className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              audioMenuOpen || (voiceEnabled && navVolume > 0)
                                ? 'bg-violet-600/25 border-violet-400/40 text-violet-300'
                                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            {voiceEnabled && navVolume > 0 ? (
                              <Volume2 className="w-4 h-4" />
                            ) : (
                              <VolumeX className="w-4 h-4" />
                            )}
                            {hapticsEnabled && <Vibrate className="w-3.5 h-3.5 opacity-80" />}
                          </button>
                        </div>

                        {/* Beenden -> returns to Phase 1 (Route Preview) so you can change mode/route OR go back! */}
                        <button
                          type="button"
                          onClick={handleStopLiveNavigation}
                          className="h-9 px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          {tp('Beenden')}
                        </button>
                      </div>
                    </div>
                    )
                  ) : (
                    /* ═══════════════════════════════════════════════════════════
                       PHASE 1 (ROUTE PREVIEW): Pick Mode, Pick Route Alternative, Start Navigation!
                       ═══════════════════════════════════════════════════════════ */
                    <div
                      ref={previewSheetRef}
                      style={
                        routeMode === 'transit' && !rideMenuOpen && transitDragHeightPx != null
                          ? { height: `${transitDragHeightPx}px` }
                          : undefined
                      }
                      className={`rounded-2xl bg-zinc-950/96 backdrop-blur-2xl border border-white/15 p-3 shadow-2xl shadow-black/80 flex flex-col gap-2.5 overflow-hidden ${
                        transitDragHeightPx == null ? 'transition-[height,max-height] duration-200 ease-out' : ''
                      } ${
                        routeMode === 'transit' && !rideMenuOpen
                          ? transitDragHeightPx != null
                            ? ''
                            : transitSheetDetent === 'full'
                              ? 'h-[calc(100dvh-1.75rem)] lg:h-[82vh]'
                              : transitSheetDetent === 'half'
                                ? 'h-[58dvh]'
                                : ''
                          : ''
                      }`}
                    >
                      {/* Pure Drag Handle Pill (Public Transit — 3 snap points: bottom / middle / full top, drag only!) */}
                      {routeMode === 'transit' && !rideMenuOpen && routeInfo?.transitLegs && routeInfo.transitLegs.length > 0 && (
                        <div
                          onPointerDown={(e) =>
                            handleTransitDragStart(e.clientY, e.currentTarget as HTMLElement, e.pointerId)
                          }
                          onPointerMove={(e) => handleTransitDragMove(e.clientY)}
                          onPointerUp={(e) => handleTransitDragEnd(e.clientY)}
                          onPointerCancel={handleTransitDragCancel}
                          className="shrink-0 flex items-center justify-center py-2 -mt-1.5 -mb-1 select-none touch-none cursor-ns-resize"
                        >
                          <div className="w-11 h-1.5 rounded-full bg-white/30 hover:bg-white/45 transition-colors" />
                        </div>
                      )}

                      {/* Header Row: Venue Name / GPS Status & Close (also draggable across 3 snap points!) */}
                      <div
                        onPointerDown={(e) => {
                          if (routeMode !== 'transit' || rideMenuOpen) return;
                          if ((e.target as HTMLElement).closest('button, a')) return;
                          handleTransitDragStart(e.clientY);
                        }}
                        onPointerMove={(e) => {
                          if (routeMode === 'transit' && !rideMenuOpen) handleTransitDragMove(e.clientY);
                        }}
                        onPointerUp={(e) => {
                          if (routeMode === 'transit' && !rideMenuOpen) handleTransitDragEnd(e.clientY);
                        }}
                        onPointerCancel={handleTransitDragCancel}
                        className={`shrink-0 flex items-center justify-between gap-2 ${
                          routeMode === 'transit' && !rideMenuOpen ? 'touch-none select-none' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          {!effectiveGps && !allowCenterFallback ? (
                            <div className="space-y-1">
                              <div className="text-sm font-bold text-white inline-flex items-center gap-2">
                                {gpsStatus === 'denied' ? (
                                  tp('Standort nicht freigegeben')
                                ) : (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin text-sky-400 shrink-0" />
                                    {tp('Suche GPS-Signal...')}
                                  </>
                                )}
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-zinc-400 truncate">{activeVenue.name}</span>
                                <button
                                  type="button"
                                  onClick={() => setAllowCenterFallback(true)}
                                  className="text-[11px] font-semibold text-violet-400 hover:text-violet-300 underline underline-offset-2 cursor-pointer"
                                >
                                  {tp('Ab Zentrum planen')}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div
                                className={`flex items-baseline gap-2 transition-opacity duration-200 ${
                                  routeInfo?.loading ? 'opacity-60' : 'opacity-100'
                                }`}
                              >
                                <span className="text-xl font-extrabold text-white tracking-tight inline-flex items-center gap-1.5">
                                  {routeInfo && routeInfo.durationMin > 0 ? `${routeInfo.durationMin} min` : '…'}
                                  {routeInfo?.loading && (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
                                  )}
                                </span>
                                {routeInfo && routeInfo.distanceKm > 0 && (
                                  <span className="text-xs font-medium text-zinc-400">
                                    {routeInfo.distanceKm.toFixed(1).replace('.', ',')} km
                                    {arrivalTimeLabel ? ` · ${tp('Ankunft')} ${arrivalTimeLabel}` : ''}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-zinc-400 truncate">
                                {activeVenue.name}
                                {routeInfo?.fromCenter ? ` · ${tp('ab Zentrum')}` : ''}
                              </div>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleExitNavigation}
                          className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span className="hidden lg:inline">{tp('Beenden')}</span>
                        </button>
                      </div>

                      {/* Mode Selector Row: Zu Fuß | Auto | Öffis | Taxi */}
                      <div className="shrink-0 flex items-center gap-1 flex-wrap pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => {
                            setRideMenuOpen(false);
                            setTransitSheetDetent('peek');
                            setTransitDragHeightPx(null);
                            setSelectedOptionIdx(0);
                            setRouteMode('foot');
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            routeMode === 'foot' && !rideMenuOpen
                              ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <Footprints className="w-3.5 h-3.5" />
                          {tp('Zu Fuß')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRideMenuOpen(false);
                            setTransitSheetDetent('peek');
                            setTransitDragHeightPx(null);
                            setSelectedOptionIdx(0);
                            setRouteMode('driving');
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            routeMode === 'driving' && !rideMenuOpen
                              ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <Car className="w-3.5 h-3.5" />
                          {tp('Auto')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRideMenuOpen(false);
                            setSelectedOptionIdx(0);
                            setRouteMode('transit');
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                            routeMode === 'transit' && !rideMenuOpen
                              ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                              : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <TrainFront className="w-3.5 h-3.5" />
                          {tp('Öffis')}
                        </button>
                        {hasAnyMobilityPartner && (
                          <button
                            type="button"
                            onClick={() => {
                              setRideMenuOpen((v) => !v);
                              setTransitSheetDetent('peek');
                              setTransitDragHeightPx(null);
                            }}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              rideMenuOpen
                                ? 'bg-violet-600 text-white shadow-lg shadow-violet-600/30'
                                : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <CarTaxiFront className="w-3.5 h-3.5" />
                            {tp('Taxi')}
                          </button>
                        )}
                      </div>

                      {/* Inline Taxi / Uber / Bolt Row (renders directly under Mode Buttons — never buried below details!) */}
                      {rideMenuOpen && hasAnyMobilityPartner && (
                        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-1.5">
                          {(mobilityConfig ? mobilityConfig.uberEnabled : true) && (
                            <a
                              href={uberUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                trackMobilityClick('uber');
                                setRideMenuOpen(false);
                              }}
                              className="flex-1 min-w-[90px] px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <span>Uber</span>
                              <ExternalLink className="w-3 h-3 text-zinc-400" />
                            </a>
                          )}
                          {(mobilityConfig ? mobilityConfig.boltEnabled : true) && (
                            <a
                              href={boltUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => {
                                trackMobilityClick('bolt');
                                setRideMenuOpen(false);
                              }}
                              className="flex-1 min-w-[90px] px-3 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 text-xs font-semibold text-emerald-300 flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <span>Bolt</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {mobilityConfig?.taxiEnabled && (
                            <a
                              href={mobilityConfig.taxiUrl || 'tel:+43140100'}
                              target={mobilityConfig.taxiUrl?.startsWith('http') ? '_blank' : undefined}
                              rel="noreferrer"
                              onClick={() => {
                                trackMobilityClick('taxi');
                                setRideMenuOpen(false);
                              }}
                              className="flex-1 min-w-[100px] px-3 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/25 text-xs font-semibold text-amber-300 flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <span className="truncate">{mobilityConfig.taxiLabel || 'Taxi'}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                          {mobilityConfig?.boltEnabled && mobilityConfig?.boltPromoCode && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(mobilityConfig.boltPromoCode);
                                toast(tp('Promo-Code kopiert!'), 'success');
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-300 hover:bg-emerald-500/20 text-center cursor-pointer"
                            >
                              Bolt Code: {mobilityConfig.boltPromoCode}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Selectable Route Alternatives (up to 3 when transit expanded past peek, 2 otherwise) */}
                      {!rideMenuOpen && routeInfo?.options && routeInfo.options.length > 1 && (
                        <div
                          className={`shrink-0 grid gap-1.5 pt-1 ${
                            transitSheetDetent !== 'peek' && routeMode === 'transit' && routeInfo.options.length >= 3
                              ? 'grid-cols-3'
                              : 'grid-cols-2'
                          }`}
                        >
                          {routeInfo.options
                            .slice(0, transitSheetDetent !== 'peek' && routeMode === 'transit' ? 3 : 2)
                            .map((opt, idx) => {
                              const firstTransit = opt.transitLegs?.find((l) => l.startTime);
                              const lastTransit = [...(opt.transitLegs || [])].reverse().find((l) => l.endTime);
                              const depLbl = firstTransit?.startTime
                                ? new Date(firstTransit.startTime).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '';
                              const arrLbl = lastTransit?.endTime
                                ? new Date(lastTransit.endTime).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '';
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => handleSelectRouteOption(idx)}
                                  className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                                    selectedOptionIdx === idx
                                      ? 'bg-violet-600/20 border-violet-400/50 text-white'
                                      : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]'
                                  }`}
                                >
                                  <div className="flex items-baseline justify-between gap-1">
                                    <span className="text-xs font-bold text-white">{opt.durationMin} min</span>
                                    <span className="text-[10px] text-zinc-400">
                                      {opt.distanceKm.toFixed(1).replace('.', ',')} km
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                                    {opt.transitLegs ? (
                                      <span className="inline-flex items-center gap-1">
                                        {opt.transitLegs
                                          .filter((l) => l.mode !== 'WALK')
                                          .slice(0, 2)
                                          .map((l) => l.routeName)
                                          .join(' → ') || opt.label}
                                      </span>
                                    ) : (
                                      opt.label
                                    )}
                                  </div>
                                  {transitSheetDetent !== 'peek' && depLbl && (
                                    <div className="text-[9px] text-zinc-400 tabular-nums mt-0.5 truncate">
                                      {depLbl}
                                      {arrLbl ? `–${arrLbl}` : ''}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                        </div>
                      )}

                      {/* Real In-App Public Transit Leg Chain (Direction, Track, Departures, Boarding & Stops!) */}
                      {!rideMenuOpen && routeMode === 'transit' && routeInfo?.transitLegs && routeInfo.transitLegs.length > 0 && (
                        <div className="min-h-0 flex-1 flex flex-col pt-2 border-t border-white/10 space-y-2">
                          <div className="shrink-0 flex items-center gap-1.5 flex-wrap">
                            {routeInfo.transitLegs.map((leg, idx) => (
                              <div key={leg.id} className="inline-flex items-center gap-1.5">
                                {idx > 0 && <span className="text-zinc-600 text-[10px]">→</span>}
                                {leg.mode === 'WALK' ? (
                                  <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-[11px] font-medium text-zinc-300 inline-flex items-center gap-1">
                                    <Footprints className="w-3 h-3 text-violet-400" />
                                    {leg.durationMin}m
                                  </span>
                                ) : (
                                  <span
                                    style={{ backgroundColor: leg.color }}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-extrabold text-white shadow-sm"
                                  >
                                    {leg.routeName}
                                  </span>
                                )}
                              </div>
                            ))}
                            <a
                              href={activeVenueTransitUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Google Maps"
                              className="ml-auto text-[11px] text-zinc-400 hover:text-white inline-flex items-center gap-1"
                            >
                              Maps <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>

                          {(transitSheetDetent !== 'peek' || transitDragHeightPx != null) && (
                            <div className="space-y-1.5 overflow-y-auto pr-1 min-h-0 flex-1">
                              {routeInfo.transitLegs.map((leg, idx) => renderTransitLegCard(leg, idx))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Primary Mobile Start Navigation CTA (enters ultra-slim Phase 2!) */}
                      {routeInfo && routeInfo.durationMin > 0 && (
                        <button
                          type="button"
                          onClick={handleStartLiveNavigation}
                          className="shrink-0 lg:hidden w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-xl shadow-violet-600/35 transition-colors cursor-pointer"
                        >
                          <Navigation className="w-4 h-4" />
                          {tp('Navigation starten')}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="absolute bottom-[5.25rem] md:bottom-4 right-3.5 z-20 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      requestCompassPermission();
                      setFollowCamera(true);
                      setIs3D(true);
                      setRouteMode('foot');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xl shadow-violet-600/35 transition-colors cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {tp('Route anzeigen')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      requestCompassPermission();
                      setRouteMode('transit');
                    }}
                    title={tp('Öffis')}
                    className="px-3 py-2 rounded-xl bg-zinc-950/90 hover:bg-zinc-900 backdrop-blur-xl border border-white/15 text-zinc-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xl transition-colors cursor-pointer"
                  >
                    <TrainFront className="w-3.5 h-3.5 text-zinc-200" />
                    <span className="hidden sm:inline">{tp('Öffis')}</span>
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
