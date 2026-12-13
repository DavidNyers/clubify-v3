import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Star,
  Heart,
  Clock,
  Wine,
  ExternalLink,
  Navigation,
  Check,
  Users,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Zap,
  ThumbsUp,
  MessageSquare,
  Flag,
  Music2,
  Armchair,
  Split,
  Disc3,
  ChevronDown,
  X,
} from 'lucide-react';
import {
  DAYS_OF_WEEK,
  formatEur,
  localizeClubifyPhrase,
  pickLocalized,
  type AllianceBenefitDTO,
  type BottlePackageDTO,
  type DayOfWeek,
  type EventDTO,
  type ReviewDTO,
  type VenueListItemDTO,
  type VenueTableDTO,
  type VenueZoneDTO,
} from '@clubify/shared';
import { apiFetch, getStoredReferral } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from './ClubifyLogo';
import { UnifiedCityMap } from './UnifiedCityMap';
import { ReserveModal } from './ReserveModal';

export interface VenueDetailResponse {
  venue: VenueListItemDTO;
  bottlePackages: BottlePackageDTO[];
  zones: VenueZoneDTO[];
  tables: VenueTableDTO[];
  allianceBenefits: AllianceBenefitDTO[];
  reviews: ReviewDTO[];
  upcomingEvents: EventDTO[];
}

const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

export const CLUB_MOSAIC_FALLBACKS = [
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1000&q=80',
];

export const BAR_MOSAIC_FALLBACKS = [
  'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1000&q=80',
];

interface VenueDetailSheetProps {
  slug: string;
  initialVenue?: VenueListItemDTO | null;
  onClose?: () => void;
  showMobileInlineMap?: boolean;
  onOpenFullMap?: () => void;
  onShowRoute?: () => void;
  className?: string;
}

export function VenueDetailSheet({
  slug,
  initialVenue = null,
  onClose,
  showMobileInlineMap = true,
  onOpenFullMap,
  onShowRoute,
  className = '',
}: VenueDetailSheetProps) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, t, locale, language, toast } = useApp();
  const L = (s: string | null | undefined) => localizeClubifyPhrase(s, language);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [crewFormOpen, setCrewFormOpen] = useState(false);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);

  // Review & Report state
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [reportTarget, setReportTarget] = useState<{ type: 'venue' | 'review'; id: number; label: string } | null>(null);
  const [reportReason, setReportReason] = useState('Unangemessener Inhalt');
  const [reportDetails, setReportDetails] = useState('');

  // VIP Table / Bottle Booking Modal state
  const [selectedPkg, setSelectedPkg] = useState<BottlePackageDTO | null>(null);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(23, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [guestCount, setGuestCount] = useState(4);
  const [bookingNotes, setBookingNotes] = useState('');
  const [vibeNote, setVibeNote] = useState('');
  const [currentTrack, setCurrentTrack] = useState('');

  const { data: fetchedData, isLoading } = useQuery({
    queryKey: ['venue', slug],
    queryFn: () => apiFetch<VenueDetailResponse>(`/api/v1/venues/${slug}`),
    enabled: Boolean(slug),
    staleTime: 60_000,
  });

  // Zero-ms instant render using already-loaded venue card data while extra details hydrate silently!
  const data: VenueDetailResponse | undefined = useMemo(() => {
    if (fetchedData && fetchedData.venue.slug === slug) return fetchedData;
    if (initialVenue && initialVenue.slug === slug) {
      return {
        venue: initialVenue,
        bottlePackages: [],
        zones: [],
        tables: [],
        allianceBenefits: [],
        reviews: [],
        upcomingEvents: [],
      };
    }
    return fetchedData;
  }, [fetchedData, initialVenue, slug]);

  useEffect(() => {
    setActivePhotoIdx(0);
    setHoursOpen(false);
    setCrewFormOpen(false);
    setReviewFormOpen(false);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [slug]);

  const { data: liveUpdatesData } = useQuery({
    queryKey: ['venue-live-updates', data?.venue?.id],
    queryFn: () =>
      apiFetch<{ updates: any[]; canPostUpdate: boolean }>(`/api/v1/social/crew?venueId=${data!.venue.id}`),
    enabled: Boolean(data?.venue?.id),
  });

  const liveUpdateMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/social/crew/toggle', {
        method: 'POST',
        body: JSON.stringify({
          venueId: data!.venue.id,
          vibeNote: vibeNote || undefined,
          currentTrack: currentTrack || undefined,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      setVibeNote('');
      setCurrentTrack('');
      setCrewFormOpen(false);
      toast(L('Live-Update veröffentlicht!'), 'success');
      qc.invalidateQueries({ queryKey: ['venue-live-updates', data?.venue?.id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const splitTableMutation = useMutation({
    mutationFn: (pkg: BottlePackageDTO) =>
      apiFetch<{ split: { token: string } }>('/api/v1/social/splits', {
        method: 'POST',
        body: JSON.stringify({
          venueId: data!.venue.id,
          title: pkg.name,
          totalCents: pkg.priceCents,
          splitCount: Math.max(2, guestCount),
          bookingDate: new Date(bookingDate).toISOString(),
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setSelectedPkg(null);
      toast('Split-the-Table Link erstellt!', 'success');
      navigate(`/split/${res.split.token}`);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const favMutation = useMutation({
    mutationFn: () => apiFetch(`/api/v1/venues/${data!.venue.id}/favorite`, { method: 'POST' }),
    onSuccess: () => {
      hapticTap('medium');
      qc.invalidateQueries({ queryKey: ['venue', slug] });
      qc.invalidateQueries({ queryKey: ['discover-venues'] });
      qc.invalidateQueries({ queryKey: ['profile-favorites'] });
    },
    onError: () => toast(L('Bitte melde dich an.'), 'error'),
  });

  const reviewMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/venues/${data!.venue.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, body: reviewBody }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      setReviewBody('');
      setReviewFormOpen(false);
      toast(t.common.saved, 'success');
      qc.invalidateQueries({ queryKey: ['venue', slug] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const likeMutation = useMutation({
    mutationFn: (reviewId: number) => apiFetch(`/api/v1/venues/reviews/${reviewId}/like`, { method: 'POST' }),
    onSuccess: () => {
      hapticTap('light');
      qc.invalidateQueries({ queryKey: ['venue', slug] });
    },
    onError: () => toast(L('Bitte melde dich an.'), 'error'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ reviewId, body }: { reviewId: number; body: string }) =>
      apiFetch(`/api/v1/venues/reviews/${reviewId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      }),
    onSuccess: (_, vars) => {
      setCommentDrafts((prev) => ({ ...prev, [vars.reviewId]: '' }));
      toast(t.common.saved, 'success');
      qc.invalidateQueries({ queryKey: ['venue', slug] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/venues/report', {
        method: 'POST',
        body: JSON.stringify({
          targetType: reportTarget!.type,
          targetId: reportTarget!.id,
          reason: reportReason,
          details: reportDetails || undefined,
        }),
      }),
    onSuccess: () => {
      setReportTarget(null);
      setReportDetails('');
      toast(t.common.saved, 'success');
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const bottleBookingMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ booking: { id: number } }>(`/api/v1/bookings/checkout/bottle/${selectedPkg!.id}`, {
        method: 'POST',
        body: JSON.stringify({
          bookingDate: new Date(bookingDate).toISOString(),
          guestCount,
          type: 'bottle',
          referralCode: getStoredReferral(),
          notes: bookingNotes || undefined,
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setSelectedPkg(null);
      toast(t.tickets.bookingConfirmed, 'success');
      navigate(`/tickets/${res.booking.id}`);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const mosaicPhotos = useMemo(() => {
    if (!data?.venue) return CLUB_MOSAIC_FALLBACKS;
    const v = data.venue;
    const fallbacks = v.kind === 'bar' ? BAR_MOSAIC_FALLBACKS : CLUB_MOSAIC_FALLBACKS;
    const list: string[] = [];
    if (v.coverImageUrl && !v.coverImageUrl.includes('1571266028243')) {
      list.push(v.coverImageUrl);
    }
    for (const g of v.gallery || []) {
      if (g && !g.includes('1571266028243') && !list.includes(g)) list.push(g);
    }
    for (const fb of fallbacks) {
      if (list.length >= 4) break;
      if (!list.includes(fb)) list.push(fb);
    }
    return list.slice(0, 4);
  }, [data?.venue]);

  if (isLoading && !data) {
    return (
      <div className={`flex flex-col h-full bg-white dark:bg-[#0B0B13] ${className}`}>
        <ClubifyLoader label={t.common.loading} className="flex-1 min-h-[320px]" />
      </div>
    );
  }

  if (!data) return null;

  const { venue, bottlePackages, zones, tables, allianceBenefits, reviews, upcomingEvents } = data;
  const crowdLabel = t.ui.crowd[(venue.crowdLevel as keyof typeof t.ui.crowd) || 'chill'] || t.ui.crowd.chill;
  const waitShort = venue.waitMinutes > 0 ? `~${venue.waitMinutes} min` : t.homeExp.discover.noWaitShort;
  const localizedDesc = pickLocalized(venue.description, venue.translations, 'description', language);
  const localizedHappyHour = venue.happyHour
    ? pickLocalized(venue.happyHour.description, venue.translations, 'happyHourDesc', language)
    : '';
  const tags = venue.kind === 'bar' ? venue.drinkTypes : venue.musicGenres;
  const officialUpdates = liveUpdatesData?.updates || [];
  const canPostUpdate = Boolean(liveUpdatesData?.canPostUpdate);
  const hasActiveAlliance = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');

  const dayMap: DayOfWeek[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const todayDayKey = dayMap[new Date().getDay()];
  const todayHours = venue.openingHours?.[todayDayKey];
  const todayHoursLabel = todayHours?.open
    ? `${todayHours.startTime}–${todayHours.endTime}`
    : t.common.closed;

  const openPkgModal = (pkg: BottlePackageDTO) => {
    if (!user) {
      navigate('/login');
      return;
    }
    hapticTap('medium');
    setGuestCount(Math.min(4, pkg.maxGuests));
    setSelectedPkg(pkg);
  };

  const hasLoadedFull = Boolean(fetchedData && fetchedData.venue.slug === slug);

  return (
    <>
      <div className={`flex flex-col h-full bg-white dark:bg-[#0B0B13] overflow-hidden ${className}`}>
        {/* Scrollable Sheet Body (Persistent DOM — zero unmount flicker between clubs!) */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
          {/* 1. Edge-to-Edge Photo Header */}
          <div className="relative h-60 sm:h-64 bg-zinc-950 overflow-hidden shrink-0">
            <img
              src={mosaicPhotos[activePhotoIdx] || mosaicPhotos[0]}
              alt={venue.name}
              className="w-full h-full object-cover transition-all duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B13] via-black/30 to-black/45 pointer-events-none" />

            {/* Floating Top Actions */}
            <div className="absolute top-3.5 inset-x-3.5 z-10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  if (onClose) onClose();
                  else navigate(-1);
                }}
                className="h-9 px-3 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                aria-label={t.common.back}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.common.back}</span>
              </button>

              <div className="flex items-center gap-1.5">
                {venue.allianceActive && (
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/35 text-[10px] font-bold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1">
                    <Zap className="w-3 h-3 fill-current" />
                    Alliance
                  </span>
                )}
                <button
                  type="button"
                  aria-label={t.homeExp.discover.favorites}
                  onClick={() => favMutation.mutate()}
                  className={`w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors cursor-pointer ${
                    venue.isFavorite
                      ? 'bg-violet-600 border-violet-400 text-white'
                      : 'bg-black/60 border-white/15 text-white hover:bg-black/85'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${venue.isFavorite ? 'fill-current' : ''}`} />
                </button>
                {user && (
                  <button
                    type="button"
                    aria-label={t.ui.venue.report}
                    onClick={() => setReportTarget({ type: 'venue', id: venue.id, label: venue.name })}
                    className="w-9 h-9 rounded-full bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-zinc-200 hover:text-rose-400 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Title & Gallery Dots */}
            <div className="absolute bottom-3.5 inset-x-4 z-10 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300 inline-flex items-center gap-1">
                  {venue.kind === 'bar' ? <Wine className="w-3 h-3" /> : <Music2 className="w-3 h-3" />}
                  {venue.kind === 'bar' ? t.ui.venue.barLabel : t.ui.venue.clubLabel}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold font-display text-white leading-tight truncate">
                  {venue.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-200 mt-0.5">
                  <span className="truncate">
                    {venue.address}, {venue.city}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-white">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {venue.averageRating > 0 ? venue.averageRating.toFixed(1) : '5.0'}
                    <span className="text-zinc-400 font-normal ml-0.5">({venue.reviewCount})</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 pb-1 shrink-0">
                {mosaicPhotos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Photo ${idx + 1}`}
                    onClick={() => {
                      hapticTap('light');
                      setActivePhotoIdx(idx);
                    }}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      activePhotoIdx === idx ? 'w-4 bg-violet-400' : 'w-1.5 bg-white/45 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* 2. Tight Hairline-Separated Single-Column Flow */}
          <div className="px-4 sm:px-5 py-4 space-y-5">
            {/* Quick Facts & Tags */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] font-semibold text-zinc-900 dark:text-white inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${CROWD_DOT[venue.crowdLevel] || 'bg-emerald-400'}`} />
                  {crowdLabel} · {waitShort}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300">
                  {venue.minAge}+ · {'€'.repeat(venue.priceLevel)}
                  {venue.dresscode ? ` · ${venue.dresscode}` : ''}
                  {venue.capacity ? ` · ${venue.capacity}` : ''}
                </span>
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-300 font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {localizedDesc && (
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{localizedDesc}</p>
              )}

              {venue.happyHour?.enabled && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-400/[0.08] border border-amber-400/20 text-xs flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-amber-600 dark:text-amber-300">
                      {t.venues.happyHour} · {venue.happyHour.startTime}–{venue.happyHour.endTime}
                    </span>
                    {localizedHappyHour && (
                      <span className="text-zinc-600 dark:text-zinc-300"> — {localizedHappyHour}</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* VIP Tische & Bottle Packages */}
            {bottlePackages.length > 0 && (
              <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
                    {t.venues.bottlePackages}
                  </h2>
                  {tables.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setReserveOpen(true);
                      }}
                      className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {L('Saalplan')} ({tables.length})
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {bottlePackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => openPkgModal(pkg)}
                      className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] hover:bg-violet-600/10 border border-black/8 dark:border-white/[0.08] hover:border-violet-500/40 text-left flex flex-col justify-between gap-2.5 transition-colors cursor-pointer"
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-sm text-zinc-950 dark:text-white leading-snug">
                            {pkg.name}
                          </span>
                          <span className="text-[11px] text-zinc-500 inline-flex items-center gap-0.5 shrink-0">
                            <Users className="w-3 h-3" /> {pkg.maxGuests}
                          </span>
                        </div>
                        <ul className="space-y-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                          {pkg.includes.slice(0, 2).map((inc, idx) => (
                            <li key={idx} className="flex items-center gap-1.5 truncate">
                              <Check className="w-3 h-3 text-violet-400 shrink-0" />
                              <span className="truncate">{L(inc)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-black/6 dark:border-white/[0.06]">
                        <span className="font-display font-bold text-sm text-violet-500 dark:text-violet-300">
                          {formatEur(pkg.priceCents, locale)}
                        </span>
                        <span className="text-[11px] font-semibold text-zinc-500">{L('Wählen')} →</span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Clubify Alliance Perks */}
            {allianceBenefits.length > 0 && (
              <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-amber-500 dark:text-amber-400 inline-flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    {t.ui.venue.alliancePerks}
                  </h2>
                  <Link
                    to={hasActiveAlliance ? '/profile?tab=alliance' : '/alliance'}
                    className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline"
                  >
                    {hasActiveAlliance ? L('QR-Pass →') : `${t.ui.venue.getPass} →`}
                  </Link>
                </div>
                <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                  {allianceBenefits.map((b) => (
                    <div key={b.id} className="py-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-xs sm:text-sm text-zinc-900 dark:text-white">{L(b.name)}</div>
                        {b.description && <p className="text-[11px] text-zinc-500 truncate">{L(b.description)}</p>}
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-md bg-amber-400/12 text-amber-500 dark:text-amber-300 text-[10px] font-bold">
                        Tier {b.requiredTier}+
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Upcoming Events */}
            {upcomingEvents.length > 0 && (
              <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
                  {t.venues.upcomingEvents}
                </h2>
                <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                  {upcomingEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/venues/${venue.slug}/events/${ev.slug}`}
                      className="py-2.5 flex items-center justify-between gap-3 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-violet-400">
                          {new Date(ev.startTime).toLocaleDateString(locale, {
                            weekday: 'short',
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                        <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">
                          {pickLocalized(ev.title, ev.translations, 'title', language)}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-violet-600/15 text-violet-500 dark:text-violet-300 text-xs font-bold shrink-0">
                        {ev.minPriceCents > 0 ? formatEur(ev.minPriceCents, locale) : t.common.free}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Official Club & DJ Live Updates (Privacy-first: zero personal guest tracking!) */}
            {(officialUpdates.length > 0 || canPostUpdate) && (
              <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 inline-flex items-center gap-1.5">
                    <Disc3 className="w-3.5 h-3.5 text-violet-400" />
                    {L('Live vom Club & DJ')}
                  </h2>
                  {canPostUpdate && (
                    <button
                      type="button"
                      onClick={() => setCrewFormOpen((v) => !v)}
                      className="px-2.5 py-1 rounded-lg bg-violet-600/15 hover:bg-violet-600 text-violet-500 dark:text-violet-300 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {crewFormOpen ? t.common.cancel : L('Live-Update posten')}
                    </button>
                  )}
                </div>

                {crewFormOpen && canPostUpdate && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-black/[0.025] dark:bg-white/[0.035] border border-black/8 dark:border-white/[0.08]">
                    <input
                      value={vibeNote}
                      onChange={(e) => setVibeNote(e.target.value)}
                      placeholder={L('Aktuelles Update (z. B. Mainfloor offen)')}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500/60"
                    />
                    <input
                      value={currentTrack}
                      onChange={(e) => setCurrentTrack(e.target.value)}
                      placeholder={L('Aktueller DJ-Track')}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500/60"
                    />
                    <button
                      type="button"
                      disabled={liveUpdateMutation.isPending}
                      onClick={() => liveUpdateMutation.mutate()}
                      className="sm:col-span-2 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {L('Live-Update posten')}
                    </button>
                  </div>
                )}

                {officialUpdates.length > 0 && (
                  <div className="space-y-2.5">
                    {officialUpdates.slice(0, 3).map((upd: any) => (
                      <div
                        key={upd.id}
                        className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.07] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-violet-500 dark:text-violet-300">
                            {L('Offizielles Club-Update')}
                          </span>
                          <span className="text-zinc-500">
                            {new Date(upd.createdAt).toLocaleTimeString(locale, {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        {upd.vibeNote && (
                          <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-200 leading-snug">
                            {upd.vibeNote}
                          </p>
                        )}
                        {upd.currentTrack && (
                          <div className="text-xs font-medium text-violet-500 dark:text-violet-300 inline-flex items-center gap-1.5">
                            <Disc3 className="w-3.5 h-3.5 shrink-0" />
                            <span>{upd.currentTrack}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Opening Hours (1-Line Collapsible Accordion) */}
            <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-2">
              <button
                type="button"
                onClick={() => setHoursOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.14em] text-zinc-500">
                  <Clock className="w-3.5 h-3.5 text-violet-400" />
                  {t.venues.openingHours}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900 dark:text-white">
                  {t.ui.weekdays[todayDayKey]} {todayHoursLabel}
                  <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${hoursOpen ? 'rotate-180' : ''}`} />
                </span>
              </button>
              {hoursOpen && (
                <div className="space-y-1 pt-1 text-xs">
                  {DAYS_OF_WEEK.map((day) => {
                    const h = venue.openingHours?.[day];
                    const isToday = day === todayDayKey;
                    return (
                      <div
                        key={day}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg ${
                          isToday ? 'bg-violet-600/15 font-semibold text-zinc-950 dark:text-white' : 'text-zinc-500'
                        }`}
                      >
                        <span>{t.ui.weekdays[day]}</span>
                        <span className={isToday ? 'text-violet-400' : 'text-zinc-700 dark:text-zinc-300'}>
                          {h?.open ? `${h.startTime}–${h.endTime}` : t.common.closed}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Compact Map Preview on Mobile (or when side map is hidden) */}
            {showMobileInlineMap && venue.lat && venue.lng && (
              <section className="lg:hidden pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-[0.14em] text-zinc-500 inline-flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    <span className="truncate">{venue.address}, {venue.city}</span>
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {onOpenFullMap && (
                      <button
                        type="button"
                        onClick={onOpenFullMap}
                        className="font-semibold text-violet-500 dark:text-violet-300 cursor-pointer"
                      >
                        {t.homeExp.discover.navMap}
                      </button>
                    )}
                    {onShowRoute ? (
                      <button
                        type="button"
                        onClick={() => {
                          hapticTap('light');
                          onShowRoute();
                        }}
                        className="font-semibold text-zinc-400 hover:text-violet-400 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Navigation className="w-3 h-3 text-violet-400" />
                        {L('Route')}
                      </button>
                    ) : (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([venue.name, venue.address, venue.city].filter(Boolean).join(', '))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-zinc-500 hover:text-violet-400 inline-flex items-center gap-1"
                      >
                        {L('Route')} <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="h-36 rounded-2xl overflow-hidden border border-black/8 dark:border-white/[0.08]">
                  <UnifiedCityMap
                    venues={[venue]}
                    activeVenueSlug={venue.slug}
                    compact={true}
                    onSelectVenue={() => {}}
                  />
                </div>
              </section>
            )}

            {/* Reviews */}
            <section className="pt-4 border-t border-black/8 dark:border-white/[0.08] space-y-3 pb-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500">
                  {t.venues.reviews} ({reviews.length})
                </h2>
                {user && (
                  <button
                    type="button"
                    onClick={() => setReviewFormOpen((v) => !v)}
                    className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                  >
                    {reviewFormOpen ? t.common.cancel : t.venues.writeReview}
                  </button>
                )}
              </div>

              {reviewFormOpen && user && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    reviewMutation.mutate();
                  }}
                  className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] border border-black/8 dark:border-white/[0.08] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{t.venues.writeReview}</span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            hapticTap('light');
                            setRating(s);
                          }}
                          className="p-0.5 cursor-pointer"
                        >
                          <Star className={`w-4 h-4 ${s <= rating ? 'text-amber-400 fill-amber-400' : 'text-zinc-500'}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewBody}
                    onChange={(e) => setReviewBody(e.target.value)}
                    required
                    minLength={3}
                    placeholder={t.venues.yourReview}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500/60"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={reviewMutation.isPending}
                      className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.common.submit}
                    </button>
                  </div>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-xs text-zinc-500">{L('Noch keine Bewertungen vorhanden.')}</p>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="font-semibold text-zinc-900 dark:text-white">{rev.userName}</span>
                          <span className="text-zinc-500 ml-2">
                            {new Date(rev.createdAt).toLocaleDateString(locale)}
                          </span>
                        </div>
                        <span className="font-semibold inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {rev.rating}/5
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">{rev.body}</p>
                      <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                        <button
                          type="button"
                          onClick={() => likeMutation.mutate(rev.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            rev.likedByMe ? 'text-violet-400' : 'hover:text-violet-400'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          {t.ui.venue.helpful} ({rev.likesCount})
                        </button>
                        <span className="inline-flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {(rev.comments || []).length}
                        </span>
                        {user && (
                          <button
                            type="button"
                            onClick={() => setReportTarget({ type: 'review', id: rev.id, label: rev.userName })}
                            className="inline-flex items-center gap-1 hover:text-rose-500 ml-auto cursor-pointer"
                          >
                            <Flag className="w-3 h-3" />
                            {t.ui.venue.report}
                          </button>
                        )}
                      </div>

                      {(rev.comments || []).length > 0 && (
                        <div className="pl-3 border-l-2 border-violet-500/30 space-y-1 pt-1">
                          {(rev.comments || []).map((cm) => (
                            <div key={cm.id} className="text-xs">
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">{cm.userName}: </span>
                              <span className="text-zinc-600 dark:text-zinc-400">{cm.body}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {user && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const body = (commentDrafts[rev.id] || '').trim();
                            if (body.length < 2) return;
                            commentMutation.mutate({ reviewId: rev.id, body });
                          }}
                          className="flex gap-1.5 pt-1"
                        >
                          <input
                            value={commentDrafts[rev.id] || ''}
                            onChange={(e) => setCommentDrafts((p) => ({ ...p, [rev.id]: e.target.value }))}
                            placeholder={t.ui.venue.writeReply}
                            className="flex-1 px-2.5 py-1 rounded-lg bg-black/[0.03] dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-xs outline-none focus:border-violet-500/60"
                          />
                          <button
                            type="submit"
                            className="px-2.5 py-1 rounded-lg bg-violet-600/15 hover:bg-violet-600 text-violet-500 dark:text-violet-300 hover:text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            {t.ui.venue.replyBtn}
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Sticky Thumb-Zone Conversion Footer (Includes easy 1-thumb Back button on Mobile!) */}
        <div className="px-3.5 sm:px-5 py-3 pb-[calc(0.75rem+var(--safe-bottom))] border-t border-black/10 dark:border-white/[0.09] bg-white/95 dark:bg-[#0D0D16]/95 backdrop-blur-xl flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                if (onClose) onClose();
                else navigate(-1);
              }}
              aria-label={t.common.back}
              className="lg:hidden w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] active:scale-95 border border-black/8 dark:border-white/[0.1] text-zinc-900 dark:text-white flex items-center justify-center shrink-0 transition-transform cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-bold text-zinc-950 dark:text-white flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full shrink-0 ${CROWD_DOT[venue.crowdLevel] || 'bg-emerald-400'}`} />
                <span className="truncate">{crowdLabel}</span>
              </div>
              <div className="text-[11px] text-zinc-500 truncate">
                {waitShort} · {todayHoursLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {venue.lat && venue.lng &&
              (onShowRoute ? (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    onShowRoute();
                  }}
                  aria-label={L('Route')}
                  className="h-10 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] hover:bg-violet-600/20 text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-violet-400" />
                  <span>{L('Route')}</span>
                </button>
              ) : (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([venue.name, venue.address, venue.city].filter(Boolean).join(', '))}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={L('Route')}
                  className="h-10 px-3 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] hover:bg-white/[0.14] text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5 text-violet-400" />
                  <span className="hidden sm:inline">{L('Route')}</span>
                </a>
              ))}
            {!hasLoadedFull || tables.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setReserveOpen(true);
                }}
                className="h-10 px-4 sm:px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-lg shadow-violet-600/25 whitespace-nowrap cursor-pointer"
              >
                <Armchair className="w-4 h-4 shrink-0" />
                {t.venues.reserveTable}
              </button>
            ) : bottlePackages.length > 0 ? (
              <button
                type="button"
                onClick={() => openPkgModal(bottlePackages[0])}
                className="h-10 px-4 sm:px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Armchair className="w-4 h-4 shrink-0" />
                {L('VIP Pakete')}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* In-Place Table Reservation Modal */}
      <ReserveModal
        open={reserveOpen}
        onClose={() => setReserveOpen(false)}
        venueSlug={venue.slug}
        initialVenue={venue}
        initialZones={hasLoadedFull ? zones : undefined}
        initialTables={hasLoadedFull ? tables : undefined}
      />

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold font-display">
              {L('Inhalt melden')}: {reportTarget.label}
            </h3>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
            >
              <option value="Unangemessener Inhalt">Unangemessener Inhalt / Beleidigung</option>
              <option value="Spam oder Fake">Spam oder Fake-Eintrag</option>
              <option value="Falsche Öffnungszeiten / Infos">Falsche Öffnungszeiten / Infos</option>
            </select>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/15 text-xs font-semibold cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => reportMutation.mutate()}
                disabled={reportMutation.isPending}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                {L('Meldung senden')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIP Bottle / Table Reservation Modal */}
      {selectedPkg && (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-violet-400">VIP Table / Bottle</span>
                <h3 className="text-lg font-bold font-display mt-0.5">{selectedPkg.name}</h3>
                <p className="text-xs text-zinc-400 font-semibold mt-0.5">
                  {formatEur(selectedPkg.priceCents, locale)} · {t.venues.maxGuests}: {selectedPkg.maxGuests}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPkg(null)}
                className="text-zinc-400 hover:text-zinc-200 text-lg font-bold px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                bottleBookingMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-[11px] font-semibold uppercase text-zinc-500 mb-1">
                  {L('Datum & Ankunft')}
                </label>
                <input
                  type="datetime-local"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-zinc-500 mb-1">
                  {L('Gästeanzahl')} (1 – {selectedPkg.maxGuests})
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedPkg.maxGuests}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-zinc-500 mb-1">
                  {L('Sonderwünsche (optional)')}
                </label>
                <textarea
                  rows={2}
                  value={bookingNotes}
                  onChange={(e) => setBookingNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <button
                  type="button"
                  disabled={splitTableMutation.isPending}
                  onClick={() => splitTableMutation.mutate(selectedPkg)}
                  className="flex-1 py-2.5 rounded-xl border border-violet-500/35 bg-violet-500/10 text-violet-500 dark:text-violet-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Split className="w-3.5 h-3.5" />
                  {t.ui.venue.splitCostBtn} ({formatEur(Math.ceil(selectedPkg.priceCents / Math.max(2, guestCount)), locale)}/P)
                </button>
                <button
                  type="submit"
                  disabled={bottleBookingMutation.isPending}
                  className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  {t.ui.venue.bookAloneBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
