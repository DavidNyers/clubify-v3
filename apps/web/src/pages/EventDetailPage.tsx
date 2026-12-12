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
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, pickLocalized, type BookingDTO, type EventDTO } from '@clubify/shared';
import { apiFetch, getStoredReferral } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { ClubifyLoader } from '../components/ClubifyLogo';

export function EventDetailPage() {
  const { venueSlug, eventSlug } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, t, locale, language, toast } = useApp();

  const [selectedTierId, setSelectedTierId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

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
    mutationFn: () =>
      apiFetch<{ booking: BookingDTO; checkoutUrl: string | null }>(
        `/api/v1/bookings/checkout/event/${event!.id}`,
        {
          method: 'POST',
          body: JSON.stringify({
            ticketCategoryId: selectedTierId,
            quantity,
            referralCode: getStoredReferral(),
          }),
        }
      ),
    onSuccess: (res) => {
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
    return <ClubifyLoader label={t.common.loading} className="min-h-[50vh]" />;
  }

  const selectedTier = event.ticketCategories.find((c) => c.id === selectedTierId);
  const totalCents = selectedTier ? selectedTier.priceCents * quantity : 0;
  const dt = new Date(event.startTime);

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-violet-500 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t.common.back}
      </button>

      {/* Hero */}
      <div className="relative h-64 sm:h-80 rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 shadow-2xl">
        {event.coverImageUrl ? (
          <img src={event.coverImageUrl} alt={event.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full club-gradient opacity-50" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 space-y-2">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              {dt.toLocaleDateString(locale, {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            {event.genre && (
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-xs font-bold">
                {event.genre}
              </span>
            )}
            {event.minAge && (
              <span className="px-3 py-1 rounded-full bg-rose-600/90 text-white text-xs font-bold">
                {event.minAge}+
              </span>
            )}
            {event.dresscode && (
              <span className="px-3 py-1 rounded-full bg-black/55 text-white text-xs font-bold inline-flex items-center gap-1 border border-white/15">
                <Shirt className="w-3.5 h-3.5 text-violet-400" />
                {event.dresscode}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-display text-white leading-tight">
            {pickLocalized(event.title, event.translations, 'title', language)}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-3xl p-6 space-y-3">
            <h2 className="text-xl font-bold">{t.events.aboutEvent}</h2>
            <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
              {pickLocalized(event.description, event.translations, 'description', language)}
            </p>
          </div>

          {event.lineup && event.lineup.length > 0 && (
            <div className="glass-card rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Disc3 className="w-5 h-5 text-pink-500" />
                {t.ui.venue.djLineup}
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {event.lineup.map((artist) => (
                  <span
                    key={artist}
                    className="px-4 py-2 rounded-2xl bg-violet-500/10 border border-violet-500/25 text-violet-600 dark:text-violet-300 font-bold text-sm"
                  >
                    {artist}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Link
            to={`/venues/${event.venueSlug}`}
            className="block glass-card rounded-3xl p-5 hover:border-violet-500/50 transition-all"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl club-gradient flex items-center justify-center text-white shadow-lg">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-bold text-lg">{event.venueName}</div>
                  <div className="text-sm text-zinc-500">
                    {event.venueAddress}, {event.venueCity}
                  </div>
                </div>
              </div>
              <span className="text-sm font-bold text-violet-500">Venue →</span>
            </div>
          </Link>
        </div>

        {/* Sticky Ticket Tier Selector */}
        <div className="glass-card rounded-3xl p-6 space-y-5 h-fit lg:sticky lg:top-24">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Ticket className="w-5 h-5 text-violet-500" />
            {t.events.ticketCategories}
          </h2>

          <div className="space-y-2.5">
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
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    soldOut
                      ? 'opacity-45 cursor-not-allowed border-black/8 dark:border-white/8'
                      : selected
                        ? 'border-violet-500 bg-violet-500/12 shadow-lg shadow-violet-500/10 cursor-pointer'
                        : 'border-black/10 dark:border-white/10 hover:border-violet-500/40 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{tier.name}</span>
                    <span className="font-black text-violet-600 dark:text-violet-300">
                      {tier.priceCents === 0 ? t.common.free : formatEur(tier.priceCents, locale)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 mt-1">
                    <span>{tier.description || t.events.entry}</span>
                    <span className={tier.remaining <= 15 && !soldOut ? 'text-rose-500 font-bold' : ''}>
                      {soldOut ? t.common.soldOut : `${tier.remaining} ${t.events.remaining}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedTier && (
            <>
              <div className="flex items-center justify-between py-3 border-y border-black/8 dark:border-white/8">
                <span className="text-sm font-bold">{t.events.quantity}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setQuantity((q) => Math.max(1, q - 1));
                    }}
                    className="w-8 h-8 rounded-xl border border-black/10 dark:border-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-black text-lg w-6 text-center">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setQuantity((q) => Math.min(Math.min(10, selectedTier.remaining), q + 1));
                    }}
                    className="w-8 h-8 rounded-xl border border-black/10 dark:border-white/15 flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-zinc-500 font-semibold">{t.events.total}</span>
                <span className="text-2xl font-black">
                  {totalCents === 0 ? t.common.free : formatEur(totalCents, locale)}
                </span>
              </div>

              <button
                type="button"
                disabled={checkoutMutation.isPending}
                onClick={() => {
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  checkoutMutation.mutate();
                }}
                className="w-full py-4 rounded-2xl club-gradient text-white font-bold text-base shadow-xl shadow-violet-500/30 active:scale-[0.98] transition-transform cursor-pointer"
              >
                {checkoutMutation.isPending ? t.common.loading : t.events.buyNow}
              </button>

              <p className="text-[11px] text-center text-zinc-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                Sofortiger QR-Code &amp; PDF · {t.common.offlineBadge}
              </p>
            </>
          )}

          {/* Contextual Clubify Alliance Pass Nudge */}
          <Link
            to={user && user.allianceStatus === 'active' && user.allianceTier !== 'none' ? '/profile?tab=alliance' : '/alliance'}
            className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] border border-amber-400/20 hover:border-amber-400/45 transition-colors group"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-amber-400/12 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">Clubify Alliance</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                  {user && user.allianceStatus === 'active' && user.allianceTier !== 'none'
                    ? localizeClubifyPhrase('Dein VIP-Pass ist aktiv — QR-Code im Profil öffnen.', language)
                    : localizeClubifyPhrase('Fast-Lane Einlass & Welcome-Drinks in 50+ Partner-Locations.', language)}
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-violet-400 shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </Link>

          {/* Waitlist button when enabled */}
          {event.waitlistEnabled && (
            <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-2">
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
                className="w-full py-2.5 rounded-xl border border-violet-500/35 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-violet-500/20"
              >
                <BellPlus className="w-4 h-4" />
                {t.ui.venue.joinWaitlist} ({event.waitlistCount})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
