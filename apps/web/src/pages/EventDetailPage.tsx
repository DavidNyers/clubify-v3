import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Shirt,
  ShieldCheck,
  Minus,
  Plus,
  Ticket,
  Disc3,
  BellPlus,
  Zap,
  ArrowRight,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, pickLocalized, type BookingDTO, type EventDTO } from '@clubify/shared';
import { apiFetch, getStoredReferral } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from '../components/ClubifyLogo';
import { CheckoutModal, type CheckoutPaymentMethod } from '../components/CheckoutModal';

export function EventDetailPage() {
  const { venueSlug, eventSlug } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, t, locale, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [selectedTierId, setSelectedTierId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['event', venueSlug, eventSlug],
    queryFn: () => apiFetch<{ event: EventDTO }>(`/api/v1/events/${venueSlug}/${eventSlug}`),
    enabled: Boolean(venueSlug && eventSlug),
  });

  const event = data?.event;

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

  if (isLoading || !event) {
    return <ClubifyLoader label={t.common.loading} className="min-h-[55vh]" />;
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
    <div className="max-w-6xl mx-auto pb-24 md:pb-10 space-y-5">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="h-9 px-3.5 rounded-full bg-white dark:bg-[#10101A] border border-black/10 dark:border-white/[0.1] hover:border-violet-500/45 inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t.common.back}
        </button>

        <Link
          to={`/venues/${event.venueSlug}`}
          className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline inline-flex items-center gap-1"
        >
          <span>{event.venueName}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Balanced 12-Column Editorial Split (Zero Ultrawide Stretch!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        {/* LEFT COLUMN: Poster Hero + Unified Event Info + Venue Location */}
        <div className="lg:col-span-7 space-y-5">
          {/* Crisp Poster Card */}
          <div className="relative h-64 sm:h-80 lg:h-[360px] rounded-3xl overflow-hidden border border-black/10 dark:border-white/[0.1] bg-[#0B0B13] shadow-xl">
            {event.coverImageUrl ? (
              <img src={event.coverImageUrl} alt={title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-violet-950 via-[#0E0E18] to-[#08080D]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#07070D] via-[#07070D]/45 to-transparent" />

            <div className="absolute inset-x-4 sm:inset-x-6 bottom-4 sm:bottom-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-full bg-violet-600 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-sm">
                  <Calendar className="w-3 h-3" />
                  {dt.toLocaleDateString(locale, {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {event.genre && (
                  <span className="px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-md text-white text-[11px] font-medium border border-white/10">
                    {event.genre}
                  </span>
                )}
                {event.minAge && (
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-zinc-200 text-[11px] font-semibold border border-white/15">
                    {event.minAge}+
                  </span>
                )}
                {event.dresscode && (
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-zinc-200 text-[11px] font-medium inline-flex items-center gap-1 border border-white/15">
                    <Shirt className="w-3 h-3 text-violet-400" />
                    {event.dresscode}
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display text-white leading-tight tracking-tight">
                {title}
              </h1>
            </div>
          </div>

          {/* Unified Event Details Card (About + Lineup + Venue in one cohesive surface) */}
          <div className="rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-6">
            {/* About */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500">{t.events.aboutEvent}</h2>
                {endDt && (
                  <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                    <Clock className="w-3.5 h-3.5 text-violet-400" />
                    {dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })} –{' '}
                    {endDt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {description}
              </p>
            </div>

            {/* Lineup */}
            {event.lineup && event.lineup.length > 0 && (
              <div className="pt-5 border-t border-black/6 dark:border-white/[0.07] space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                  <Disc3 className="w-3.5 h-3.5 text-violet-400" />
                  {t.ui.venue.djLineup}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {event.lineup.map((artist) => (
                    <span
                      key={artist}
                      className="px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-700 dark:text-violet-300 font-semibold text-xs"
                    >
                      {artist}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Venue & Directions */}
            <div className="pt-5 border-t border-black/6 dark:border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Link to={`/venues/${event.venueSlug}`} className="flex items-center gap-3 min-w-0 group">
                <div className="w-11 h-11 rounded-2xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center text-violet-500 dark:text-violet-300 shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-zinc-950 dark:text-white group-hover:text-violet-400 transition-colors truncate">
                    {event.venueName}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {event.venueAddress}, {event.venueCity}
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/8 dark:hover:bg-white/[0.1] border border-black/8 dark:border-white/[0.08] text-xs font-semibold inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-200 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-violet-400" />
                  {L('Route')}
                </a>
                <Link
                  to={`/venues/${event.venueSlug}`}
                  className="h-9 px-3 rounded-xl bg-violet-600/12 hover:bg-violet-600/20 border border-violet-500/25 text-xs font-semibold inline-flex items-center gap-1 text-violet-600 dark:text-violet-300 transition-colors"
                >
                  Location →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Ticket Checkout Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/8 dark:border-white/[0.09] p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold font-display flex items-center gap-2">
                <Ticket className="w-4 h-4 text-violet-400" />
                {t.events.ticketCategories}
              </h2>
              <span className="text-[11px] font-medium text-zinc-500">
                {t.common.offlineBadge}
              </span>
            </div>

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
                          ? 'border-violet-500 bg-violet-600/10 shadow-sm shadow-violet-600/15 cursor-pointer'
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

            {selectedTier && (
              <div className="pt-3 border-t border-black/8 dark:border-white/[0.08] space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    {t.events.quantity}
                  </span>
                  <div className="inline-flex items-center gap-2.5 bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setQuantity((q) => Math.max(1, q - 1));
                      }}
                      className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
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
                      className="w-7 h-7 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-semibold text-zinc-500">{t.events.total}</span>
                  <span className="text-2xl font-bold font-display text-zinc-950 dark:text-white">
                    {totalCents === 0 ? t.common.free : formatEur(totalCents, locale)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={checkoutMutation.isPending}
                  onClick={handleCheckout}
                  className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {checkoutMutation.isPending ? t.common.loading : t.events.buyNow}
                </button>

                <p className="text-[11px] text-center text-zinc-500 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  {L('Sofortiger QR-Code & PDF')}
                </p>
              </div>
            )}

            {/* Waitlist button when enabled */}
            {event.waitlistEnabled && (
              <div className="pt-3 border-t border-black/8 dark:border-white/[0.08]">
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
              </div>
            )}
          </div>

          {/* Subtle Alliance Nudge */}
          <Link
            to={hasActiveAlliance ? '/profile?tab=alliance' : '/alliance'}
            className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#0D0D16] border border-amber-400/20 hover:border-amber-400/45 transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-amber-400/12 text-amber-400 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 fill-current" />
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
        </div>
      </div>

      {/* Mobile Sticky Bottom Checkout Bar */}
      {selectedTier && (
        <div className="lg:hidden fixed inset-x-0 bottom-[calc(4.6rem+var(--safe-bottom))] md:bottom-0 z-30 px-3 pb-2 pointer-events-none">
          <div className="pointer-events-auto rounded-2xl bg-white/95 dark:bg-[#0F0F18]/95 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-[0_10px_30px_rgba(0,0,0,0.45)] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-zinc-500 truncate">
                {selectedTier.name} · {quantity}×
              </div>
              <div className="text-base font-bold font-display text-zinc-950 dark:text-white">
                {totalCents === 0 ? t.common.free : formatEur(totalCents, locale)}
              </div>
            </div>
            <button
              type="button"
              disabled={checkoutMutation.isPending}
              onClick={handleCheckout}
              className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0 shadow-md shadow-violet-600/25 cursor-pointer transition-colors"
            >
              {checkoutMutation.isPending ? t.common.loading : t.events.buyNow}
            </button>
          </div>
        </div>
      )}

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
