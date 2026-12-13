import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  Armchair,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  formatEur,
  localizeClubifyPhrase,
  type DayOfWeek,
  type OpeningHours,
  type VenueListItemDTO,
  type VenueTableDTO,
  type VenueZoneDTO,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { CustomSelect } from './ui/CustomSelect';
import { CustomDatePicker } from './ui/CustomDatePicker';

const DEFAULT_TIME_SLOTS = [
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
  '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
  '00:00', '00:30', '01:00', '01:30', '02:00',
];

const JS_DAY_TO_KEY: DayOfWeek[] = [
  'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday',
];

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function formatMinutes(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
}

function getDayHours(date: Date, openingHours?: OpeningHours | null) {
  if (!openingHours || Object.keys(openingHours).length === 0) return null;
  return openingHours[JS_DAY_TO_KEY[date.getDay()]] || null;
}

function isVenueOpenOnDate(date: Date, openingHours?: OpeningHours | null): boolean {
  if (!openingHours || Object.keys(openingHours).length === 0) return true;
  const h = getDayHours(date, openingHours);
  return Boolean(h?.open);
}

function getOpenSlotsForDate(isoDate: string, openingHours?: OpeningHours | null): { slots: string[]; rangeLabel: string | null } {
  if (!openingHours || Object.keys(openingHours).length === 0) {
    return { slots: DEFAULT_TIME_SLOTS, rangeLabel: null };
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y || 2026, (m || 1) - 1, d || 1);
  const h = getDayHours(date, openingHours);
  if (!h || !h.open) return { slots: [], rangeLabel: null };

  const start = parseMinutes(h.startTime);
  let end = parseMinutes(h.endTime);
  if (end <= start) end += 1440; // Overnight nightlife hours (e.g. 22:00 -> 05:00)

  const lastBookable = end - start > 90 ? end - 60 : end - 30;
  const slots: string[] = [];
  for (let cur = start; cur <= lastBookable; cur += 30) {
    slots.push(formatMinutes(cur));
  }
  return {
    slots: slots.length > 0 ? slots : [h.startTime],
    rangeLabel: `${h.startTime}–${h.endTime}`,
  };
}

function findNextOpenDateIso(openingHours?: OpeningHours | null): string {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let offset = 0; offset < 14; offset++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    if (isVenueOpenOnDate(candidate, openingHours)) {
      const y = candidate.getFullYear();
      const m = String(candidate.getMonth() + 1).padStart(2, '0');
      const day = String(candidate.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  }
  const tomorrow = new Date(base);
  tomorrow.setDate(base.getDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

interface ReserveModalProps {
  open: boolean;
  onClose: () => void;
  venueSlug: string | null;
  initialVenue?: VenueListItemDTO | null;
  initialZones?: VenueZoneDTO[];
  initialTables?: VenueTableDTO[];
}

export function ReserveModal({
  open,
  onClose,
  venueSlug,
  initialVenue = null,
  initialZones,
  initialTables,
}: ReserveModalProps) {
  const { user, locale, language, toast, t } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [selectedZoneId, setSelectedZoneId] = useState<number | 'all'>('all');
  const [selectedGroupKey, setSelectedGroupKey] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [reservedDate, setReservedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [reservedTime, setReservedTime] = useState('22:30');
  const [guestCount, setGuestCount] = useState(4);
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState<{
    id: number;
    qrCodeToken: string;
    reservedDate: string;
    reservedTime: string;
    guestCount: number;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmed(null);
      setSelectedZoneId('all');
      setSelectedGroupKey(null);
      setSelectedTableId(null);
      setNotes('');
      if (user) {
        setContactName((cur) => cur || user.name || '');
        setContactEmail((cur) => cur || user.email || '');
        setContactPhone((cur) => cur || user.phone || '');
      }
    }
  }, [open, venueSlug, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const needFetch = Boolean(open && venueSlug && (!initialVenue || !initialZones || !initialTables));
  const { data, isLoading } = useQuery({
    queryKey: ['venue-reserve', venueSlug],
    queryFn: () =>
      apiFetch<{ venue: VenueListItemDTO; zones: VenueZoneDTO[]; tables: VenueTableDTO[] }>(
        `/api/v1/venues/${venueSlug}`
      ),
    enabled: needFetch,
  });

  const venue = data?.venue || initialVenue;
  const zones = data?.zones || initialZones || [];
  const tables = data?.tables || initialTables || [];
  const visibleTables = selectedZoneId === 'all' ? tables : tables.filter((tbl) => tbl.zoneId === selectedZoneId);

  const { slots: availableTimeSlots, rangeLabel: openRangeLabel } = useMemo(
    () => getOpenSlotsForDate(reservedDate, venue?.openingHours),
    [reservedDate, venue?.openingHours]
  );

  // Auto-snap to the next open day if the currently selected day is a closed day
  useEffect(() => {
    if (!open || !venue?.openingHours) return;
    const [y, m, d] = reservedDate.split('-').map(Number);
    const curDate = new Date(y || 2026, (m || 1) - 1, d || 1);
    if (!isVenueOpenOnDate(curDate, venue.openingHours)) {
      setReservedDate(findNextOpenDateIso(venue.openingHours));
    }
  }, [open, venue?.openingHours, reservedDate]);

  // Auto-snap reservedTime into valid open slots for the chosen day
  useEffect(() => {
    if (availableTimeSlots.length > 0 && !availableTimeSlots.includes(reservedTime)) {
      setReservedTime(availableTimeSlots[0]);
    }
  }, [availableTimeSlots, reservedTime]);

  // Group identical tables (same zone + minSpend + capacity) so mega-clubs with 100+ tables stay ultra-clean!
  const tableGroups = useMemo(() => {
    const zoneColorMap = new Map(zones.map((z) => [z.id, z.color]));
    const map = new Map<
      string,
      {
        key: string;
        zoneId: number | null;
        zoneName: string;
        zoneColor: string;
        capacity: number;
        minSpendCents: number;
        tables: VenueTableDTO[];
      }
    >();
    for (const tbl of visibleTables) {
      const zName = tbl.zoneName || 'Main';
      const key = `${tbl.zoneId ?? 'none'}_${tbl.minSpendCents}_${tbl.capacity}`;
      const existing = map.get(key);
      if (existing) {
        existing.tables.push(tbl);
      } else {
        map.set(key, {
          key,
          zoneId: tbl.zoneId,
          zoneName: zName,
          zoneColor: (tbl.zoneId != null && zoneColorMap.get(tbl.zoneId)) || '#8b5cf6',
          capacity: tbl.capacity,
          minSpendCents: tbl.minSpendCents,
          tables: [tbl],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.minSpendCents - b.minSpendCents || a.capacity - b.capacity);
  }, [visibleTables, zones]);

  const activeGroup = tableGroups.find((g) => g.key === selectedGroupKey) || null;

  const reserveMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ reservation: any }>(`/api/v1/tables/venue/${venue!.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({
          tableId: selectedTableId,
          reservedDate,
          reservedTime,
          guestCount,
          durationMinutes: 150,
          source: 'app',
          contactName,
          contactEmail: contactEmail || undefined,
          contactPhone: contactPhone || undefined,
          notes: notes || undefined,
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setConfirmed(res.reservation);
      toast('Tisch erfolgreich reserviert!', 'success');
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  const [dragY, setDragY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  if (!open || !venueSlug) return null;

  const handleSheetTouchStart = (e: React.TouchEvent) => {
    dragStartYRef.current = e.touches[0].clientY;
  };

  const handleSheetTouchMove = (e: React.TouchEvent) => {
    if (dragStartYRef.current == null) return;
    const dy = e.touches[0].clientY - dragStartYRef.current;
    if (dy > 0) setDragY(dy);
  };

  const handleSheetTouchEnd = () => {
    if (dragY > 85) {
      hapticTap('light');
      setDragY(0);
      dragStartYRef.current = null;
      onClose();
      return;
    }
    setDragY(0);
    dragStartYRef.current = null;
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4">
      <button
        type="button"
        aria-label={L('Schließen')}
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
      />

      <div
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragY > 0 ? 'none' : 'transform 220ms cubic-bezier(0.22,1,0.36,1)',
        }}
        className="relative z-10 w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/10 dark:border-white/12 shadow-2xl overflow-hidden pb-[var(--safe-bottom)] sm:pb-0"
      >
        {/* Mobile Swipe-Down Drag Handle */}
        <div
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          className="sm:hidden pt-2.5 pb-1 flex justify-center cursor-grab touch-none shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header (also swipeable on mobile) */}
        <div
          onTouchStart={handleSheetTouchStart}
          onTouchMove={handleSheetTouchMove}
          onTouchEnd={handleSheetTouchEnd}
          className="px-5 py-3.5 sm:py-4 border-b border-black/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0 touch-none sm:touch-auto"
        >
          <div className="flex items-center gap-3 min-w-0">
            {venue?.coverImageUrl ? (
              <img
                src={venue.coverImageUrl}
                alt={venue.name}
                className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/10"
              />
            ) : (
              <span className="w-10 h-10 rounded-xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center text-violet-400 shrink-0">
                <Armchair className="w-5 h-5" />
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold font-display text-zinc-950 dark:text-white truncate">
                  {venue?.name || t.ui.reserve.badge}
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-400 text-[10px] font-semibold shrink-0">
                  <Sparkles className="w-2.5 h-2.5" />
                  {t.ui.reserve.instantConfirm}
                </span>
              </div>
              {venue && (
                <div className="text-[11px] text-zinc-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-violet-400 shrink-0" />
                  <span className="truncate">
                    {venue.address}, {venue.city}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={L('Schließen')}
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/[0.07] flex items-center justify-center text-zinc-500 dark:text-zinc-300 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {isLoading && !venue ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
          </div>
        ) : confirmed && venue ? (
          <div className="p-6 text-center space-y-4 overflow-y-auto">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                {t.tickets.bookingConfirmed}
              </span>
              <h3 className="text-xl font-bold font-display mt-0.5">{venue.name}</h3>
              <p className="text-xs text-zinc-500">
                {confirmed.reservedDate} · {confirmed.reservedTime} · {confirmed.guestCount} Gäste
              </p>
            </div>
            <div className="inline-block p-4 bg-white rounded-2xl border border-zinc-200 shadow-inner">
              <QRCodeSVG value={confirmed.qrCodeToken} size={172} />
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-xl border border-black/10 dark:border-white/12 text-xs font-semibold cursor-pointer"
              >
                {L('Schließen')}
              </button>
              <Link
                to="/tickets"
                onClick={onClose}
                className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center"
              >
                {t.nav.tickets}
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reserveMutation.mutate();
            }}
            className="flex-1 min-h-0 flex flex-col"
          >
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Zone & Table Picker */}
              {tables.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                      {t.ui.reserve.step1}
                    </span>
                    {zones.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedZoneId('all')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                            selectedZoneId === 'all'
                              ? 'bg-violet-600 text-white'
                              : 'bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                          }`}
                        >
                          {L('Alle')}
                        </button>
                        {zones.map((z) => (
                          <button
                            key={z.id}
                            type="button"
                            onClick={() => setSelectedZoneId(z.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              selectedZoneId === z.id
                                ? 'bg-violet-600 text-white'
                                : 'bg-black/[0.04] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300'
                            }`}
                          >
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: z.color }} />
                            {z.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {tableGroups.map((grp) => {
                      const selected = selectedGroupKey === grp.key;
                      const tooSmall = grp.capacity < guestCount;
                      const single = grp.tables.length === 1;
                      return (
                        <button
                          key={grp.key}
                          type="button"
                          onClick={() => {
                            hapticTap('light');
                            if (selected) {
                              setSelectedGroupKey(null);
                              setSelectedTableId(null);
                            } else {
                              setSelectedGroupKey(grp.key);
                              setSelectedTableId(grp.tables[0]?.id ?? null);
                            }
                          }}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-violet-500 bg-violet-600/12 shadow-sm shadow-violet-600/15'
                              : tooSmall
                                ? 'border-black/6 dark:border-white/[0.06] opacity-45 hover:opacity-80'
                                : 'border-black/8 dark:border-white/[0.09] hover:border-violet-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-bold text-xs text-zinc-950 dark:text-white truncate">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: grp.zoneColor }}
                              />
                              <span className="truncate">
                                {single ? `${grp.tables[0].label} · ${grp.zoneName}` : grp.zoneName}
                              </span>
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[10px] font-semibold text-zinc-600 dark:text-zinc-300 shrink-0">
                              {single ? `bis ${grp.capacity}` : `${grp.tables.length} frei`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-1.5">
                            <span className="text-xs font-bold text-violet-500 dark:text-violet-300">
                              {grp.minSpendCents > 0
                                ? `Min. ${formatEur(grp.minSpendCents, locale)}`
                                : 'Kein Mindestkonsum'}
                            </span>
                            <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              bis {grp.capacity} Gäste
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Optional specific table picker when a category has multiple identical tables */}
                  {activeGroup && activeGroup.tables.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 shrink-0 mr-1">
                        Tisch-Nr.:
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedTableId(activeGroup.tables[0].id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer border ${
                          selectedTableId === activeGroup.tables[0].id
                            ? 'bg-violet-600 text-white border-violet-500'
                            : 'border-black/10 dark:border-white/10 text-zinc-500 dark:text-zinc-300'
                        }`}
                      >
                        Automatisch
                      </button>
                      {activeGroup.tables.map((tbl) => (
                        <button
                          key={tbl.id}
                          type="button"
                          onClick={() => setSelectedTableId(tbl.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer border ${
                            selectedTableId === tbl.id
                              ? 'bg-violet-600/20 text-violet-300 border-violet-500'
                              : 'border-black/10 dark:border-white/10 text-zinc-500 dark:text-zinc-300'
                          }`}
                        >
                          {tbl.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Date, Time & Guests */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    <Calendar className="w-3 h-3 inline mr-1 text-violet-400" />
                    Datum *
                  </label>
                  <CustomDatePicker
                    value={reservedDate}
                    onChange={setReservedDate}
                    isDateDisabled={(d) => !isVenueOpenOnDate(d, venue?.openingHours)}
                    ariaLabel="Datum"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    <span>
                      <Clock className="w-3 h-3 inline mr-1 text-violet-400" />
                      Uhrzeit *
                    </span>
                    {openRangeLabel && <span className="text-[9px] text-emerald-400 font-semibold">{openRangeLabel}</span>}
                  </label>
                  <CustomSelect
                    value={reservedTime}
                    onChange={setReservedTime}
                    ariaLabel="Uhrzeit"
                    className="w-full"
                    buttonClassName="h-10 px-3 text-xs font-semibold bg-black/[0.03] dark:bg-white/[0.04]"
                    options={availableTimeSlots.map((slot) => ({ value: slot, label: `${slot} Uhr` }))}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    Gäste *
                  </label>
                  <div className="h-10 px-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setGuestCount((g) => Math.max(1, g - 1))}
                      className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-sm">{guestCount}</span>
                    <button
                      type="button"
                      onClick={() => setGuestCount((g) => Math.min(30, g + 1))}
                      className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    Name *
                  </label>
                  <input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    required
                    minLength={2}
                    placeholder="Dein Name"
                    className="w-full h-10 px-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    E-Mail
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="name@beispiel.at"
                    className="w-full h-10 px-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                    Telefon
                  </label>
                  <input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+43 ..."
                    className="w-full h-10 px-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                  Wünsche (optional)
                </label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="z.B. Geburtstagstisch, Nähe DJ-Pult..."
                  className="w-full h-10 px-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {/* Footer CTA */}
            <div className="px-5 py-3.5 border-t border-black/8 dark:border-white/[0.08] bg-white/95 dark:bg-[#0D0D16]/95 shrink-0">
              <button
                type="submit"
                disabled={reserveMutation.isPending || !venue || availableTimeSlots.length === 0}
                className="w-full h-11 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {reserveMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{reserveMutation.isPending ? t.common.loading : t.ui.reserve.confirmBtn}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
