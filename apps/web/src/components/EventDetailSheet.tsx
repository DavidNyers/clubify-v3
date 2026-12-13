import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  BellPlus,
  Calendar,
  Clock,
  Disc3,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Shirt,
  Ticket,
  Zap,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, pickLocalized, type BookingDTO, type EventDTO } from '@clubify/shared';
import { apiFetch, getStoredReferral } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from './ClubifyLogo';
import { UnifiedCityMap } from './UnifiedCityMap';
import { CheckoutModal, type CheckoutPaymentMethod } from './CheckoutModal';

interface EventDetailSheetProps {
  venueSlug: string;
  eventSlug: string;
  initialEvent?: EventDTO | null;
  onClose?: () => void;
  onOpenVenue?: (venueSlug: string) => void;
  showMobileInlineMap?: boolean;
  onOpenFullMap?: () => void;
  className?: string;
}

export function EventDetailSheet({
  venueSlug,
  eventSlug,
  initialEvent = null,
  onClose,
  onOpenVenue,
  showMobileInlineMap = false,
  onOpenFullMap,
  className = '',
}: EventDetailSheetProps) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, t, locale, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const [selectedTierId, setSelectedTierId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    setSelectedTierId(null);
    setQuantity(1);
  }, [venueSlug, eventSlug]);

  const { data, isLoading } = useQuery({
    queryKey: ['event', venueSlug, eventSlug],
    queryFn: () => apiFetch<{ event: EventDTO }>(`/api/v1/events/${venueSlug}/${eventSlug}`),
    enabled: Boolean(venueSlug && eventSlug),
    placeholderData: initialEvent ? { event: initialEvent } : undefined,
  });

  const event = data?.event || initialEvent;

  useEffect(() => {
    if (event && !selectedTierId) {
      const firstAvail = event.ticketCategories.find((c) => c.available && c.remaining > 0);
      if (firstAvail) setSelectedTierId(firstAvail.id);
    }
  }, [event, selectedTierId]);

  const checkoutMutation = useMutation({
    mutationFn: async (opts?: { paymentMethod: CheckoutPaymentMethod; referralCode: string }) => {
      const res = await apiFetch<{ booking: BookingDTO; checkoutUrl: string | null }>(
        `/api/v1/bookings/checkout/event/${event!.id}`,
        {
          method: 'POST',
          body: JSON.stringify({
            ticketCategoryId: selectedTierId,
            quantity,
            referralCode: opts?.referralCode || getStoredReferral(),
            notes: opts?.paymentMethod ? `payment:${opts.paymentMethod}` : undefined,
          }),
        }
      );
      if (!res.checkoutUrl) {
        await new Promise((r) => setTimeout(r, 650));
      }
      return res;
    },
    onSuccess: (res) => {
      setCheckoutOpen(false);
      hapticNotification('success');
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      } else {
        toast(t.tickets.bookingConfirmed, 'success');
        navigate(`/checkout/success/${res.booking.id}`);
      }
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  const waitlistMutation = useMutation({
    mutationFn: () => apiFetch<{ message: string }>(`/api/v1/events/${event!.id}/waitlist`, { method: 'POST' }),
    onSuccess: (res) => {
      hapticNotification('success');
      toast(res.message, 'success');
      qc.invalidateQueries({ queryKey: ['event', venueSlug, eventSlug] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (!event) {
    return (
      <div className={`h-full flex flex-col bg-white dark:bg-[#0B0B13] ${className}`}>
        <div className="flex-1 flex items-center justify-center">
          <ClubifyLoader label={t.common.loading} />
        </div>
      </div>
    );
  }

  const selectedTier = event.ticketCategories.find((c) => c.id === selectedTierId);
  const totalCents = selectedTier ? selectedTier.priceCents * quantity : 0;
  const dt = new Date(event.startTime);
  const endDt = event.endTime ? new Date(event.endTime) : null;
  const title = pickLocalized(event.title, event.translations, 'title', language);
  const description = pickLocalized(event.description, event.translations, 'description', language);
  const hasActiveAlliance = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');

  const mapsQuery = encodeURIComponent(`${event.venueName}, ${event.venueAddress}, ${event.venueCity}`);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

  const handleCheckout = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    hapticTap('light');
    setCheckoutOpen(true);
  };

  return (
    <div className={`h-full flex flex-col bg-white dark:bg-[#0B0B13] text-zinc-900 dark:text-white ${className}`}>
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {/* Hero Poster */}
        <div className="relative h-56 sm:h-64 bg-[#07070D] overflow-hidden shrink-0">
          {event.coverImageUrl ? (
            <img src={event.coverImageUrl} alt={title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-violet-950 via-[#0E0E18] to-[#08080D]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B13] via-[#0B0B13]/45 to-black/35" />

          {/* Top Floating Controls */}
          <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                hapticTap('light');
                if (onClose) onClose();
                else navigate(-1);
              }}
              className="h-9 px-3 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.common.back}</span>
            </button>

            <div className="flex items-center gap-1.5">
              {event.genre && (
                <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white text-[11px] font-semibold">
                  {event.genre}
                </span>
              )}
              {event.minAge && (
                <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-zinc-200 text-[11px] font-semibold">
                  {event.minAge}+
                </span>
              )}
            </div>
          </div>

          {/* Bottom Title & Date */}
          <div className="absolute bottom-3.5 inset-x-4 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-full bg-violet-600 text-white text-[11px] font-semibold inline-flex items-center gap-1.5">
                <Calendar className="w-3 h-3" />
                {dt.toLocaleDateString(locale, {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              {endDt && (
                <span className="px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-zinc-200 text-[11px] font-medium inline-flex items-center gap-1 border border-white/10">
                  <Clock className="w-3 h-3 text-violet-400" />
                  {dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })} –{' '}
                  {endDt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
              {event.dresscode && (
                <span className="px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-zinc-200 text-[11px] font-medium inline-flex items-center gap-1 border border-white/10">
                  <Shirt className="w-3 h-3 text-violet-400" />
                  {event.dresscode}
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold font-display text-white leading-tight tracking-tight">
              {title}
            </h1>
          </div>
        </div>

        {/* Sheet Body */}
        <div className="p-4 sm:p-5 space-y-5 pb-6">
          {/* Venue Strip */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/[0.08] p-3.5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (onOpenVenue) onOpenVenue(event.venueSlug);
                else navigate(`/venues/${event.venueSlug}`);
              }}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center text-violet-500 dark:text-violet-300 shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm text-zinc-950 dark:text-white group-hover:text-violet-400 transition-colors truncate">
                  {event.venueName}
                </div>
                <div className="text-xs text-zinc-500 truncate">
                  {event.venueAddress}, {event.venueCity}
                </div>
              </div>
            </button>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="h-8 px-2.5 rounded-lg bg-white dark:bg-white/[0.06] border border-black/10 dark:border-white/[0.1] text-[11px] font-semibold inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-200 hover:border-violet-500/45 shrink-0"
            >
              <ExternalLink className="w-3 h-3 text-violet-400" />
              {L('Route')}
            </a>
          </div>

          {/* About */}
          {description && (
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {description}
            </p>
          )}

          {/* DJ Lineup */}
          {event.lineup && event.lineup.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Disc3 className="w-3.5 h-3.5 text-violet-400" />
                {t.ui.venue.djLineup}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {event.lineup.map((artist) => (
                  <span
                    key={artist}
                    className="px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-violet-700 dark:text-violet-300 text-xs font-semibold"
                  >
                    {artist}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Ticket Categories */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-violet-400" />
                {t.events.ticketCategories}
              </div>
              <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-500" />
                {L('Sofortiger QR-Code & PDF')}
              </span>
            </div>

            {isLoading && event.ticketCategories.length === 0 ? (
              <div className="h-24 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] animate-pulse" />
            ) : (
              <div className="space-y-2">
                {event.ticketCategories.map((tier) => {
                  const selected = tier.id === selectedTierId;
                  const soldOut = !tier.available || tier.remaining <= 0;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      disabled={soldOut}
                      onClick={() => {
                        hapticTap('light');
                        setSelectedTierId(tier.id);
                        setQuantity(1);
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                        soldOut
                          ? 'opacity-45 cursor-not-allowed border-black/8 dark:border-white/[0.07]'
                          : selected
                            ? 'border-violet-500 bg-violet-600/12 shadow-sm shadow-violet-600/15 cursor-pointer'
                            : 'border-black/8 dark:border-white/[0.08] hover:border-violet-500/40 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-zinc-950 dark:text-white">{tier.name}</span>
                        <span className="font-bold text-sm text-violet-600 dark:text-violet-300">
                          {tier.priceCents === 0 ? t.common.free : formatEur(tier.priceCents, locale)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500 mt-1">
                        <span>{tier.description || t.events.entry}</span>
                        <span className={tier.remaining <= 15 && !soldOut ? 'text-amber-400 font-semibold' : ''}>
                          {soldOut ? t.common.soldOut : `${tier.remaining} ${t.events.remaining}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Inline Quantity Stepper */}
            {selectedTier && (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/[0.07]">
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">{t.events.quantity}</span>
                <div className="inline-flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setQuantity((q) => Math.max(1, q - 1));
                    }}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-white/[0.07] border border-black/10 dark:border-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-bold text-sm w-5 text-center">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setQuantity((q) => Math.min(Math.min(10, selectedTier.remaining), q + 1));
                    }}
                    className="w-7 h-7 rounded-lg bg-white dark:bg-white/[0.07] border border-black/10 dark:border-white/10 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {event.waitlistEnabled && (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  waitlistMutation.mutate();
                }}
                disabled={waitlistMutation.isPending}
                className="w-full py-2.5 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-violet-500/18 transition-colors"
              >
                <BellPlus className="w-3.5 h-3.5" />
                {t.ui.venue.joinWaitlist} ({event.waitlistCount})
              </button>
            )}
          </div>

          {/* Alliance Strip */}
          <Link
            to={hasActiveAlliance ? '/profile?tab=alliance' : '/alliance'}
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-400/[0.07] border border-amber-400/20 hover:border-amber-400/45 transition-colors group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-amber-400/15 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-950 dark:text-white">Clubify Alliance</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {hasActiveAlliance
                    ? L('Dein VIP-Pass ist aktiv — QR-Code im Profil öffnen.')
                    : L('Fast-Lane Einlass & Welcome-Drinks in 50+ Partner-Locations.')}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-violet-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          {/* Mobile Inline Map */}
          {showMobileInlineMap && event.venueLat != null && event.venueLng != null && (
            <div className="lg:hidden space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  {L('Standort & Stadt')}
                </span>
                {onOpenFullMap && (
                  <button
                    type="button"
                    onClick={onOpenFullMap}
                    className="text-xs font-semibold text-violet-400 cursor-pointer"
                  >
                    {L('Live-Karte')} →
                  </button>
                )}
              </div>
              <div className="h-44 rounded-2xl overflow-hidden border border-black/10 dark:border-white/10">
                <UnifiedCityMap
                  venues={[]}
                  events={[event]}
                  compact
                  cityLabel={event.venueCity}
                  onSelectVenue={() => {}}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom Action Bar (with Thumb-Zone Back Button on Mobile!) */}
      <div className="shrink-0 px-3.5 sm:px-5 py-3 border-t border-black/8 dark:border-white/[0.08] bg-white/95 dark:bg-[#0B0B13]/95 backdrop-blur-xl flex items-center justify-between gap-2.5 pb-[calc(0.75rem+var(--safe-bottom))]">
        {onClose && (
          <button
            type="button"
            onClick={() => {
              hapticTap('light');
              onClose();
            }}
            aria-label={t.common.back}
            className="lg:hidden w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] border border-black/8 dark:border-white/10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          {selectedTier ? (
            <>
              <div className="text-[11px] text-zinc-500 truncate">
                {selectedTier.name} · {quantity}×
              </div>
              <div className="text-base sm:text-lg font-bold font-display text-zinc-950 dark:text-white leading-tight">
                {totalCents === 0 ? t.common.free : formatEur(totalCents, locale)}
              </div>
            </>
          ) : (
            <div className="text-xs font-semibold text-zinc-500">{t.common.soldOut}</div>
          )}
        </div>

        <button
          type="button"
          disabled={!selectedTier || checkoutMutation.isPending}
          onClick={handleCheckout}
          className="h-11 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shrink-0 shadow-lg shadow-violet-600/25 cursor-pointer transition-colors"
        >
          <Ticket className="w-4 h-4" />
          <span>{checkoutMutation.isPending ? t.common.loading : t.events.buyNow}</span>
        </button>
      </div>

      {selectedTier && (
        <CheckoutModal
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          title={title}
          subtitle={`${event.venueName} · ${dt.toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
          itemLabel={selectedTier.name}
          quantity={quantity}
          totalCents={totalCents}
          isSubmitting={checkoutMutation.isPending}
          onConfirm={(opts) => checkoutMutation.mutate(opts)}
        />
      )}
    </div>
  );
}
