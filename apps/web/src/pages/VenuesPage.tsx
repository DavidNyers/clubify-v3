import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  MapPin,
  Star,
  Heart,
  Sparkles,
  Clock,
  Shirt,
  Zap,
  Music2,
  Wine,
} from 'lucide-react';
import { localizeClubifyPhrase, pickLocalized, type VenueKind, type VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';

const CROWD_MAP: Record<string, { label: string; dot: string }> = {
  chill: { label: 'Entspannt', dot: 'bg-emerald-500' },
  busy: { label: 'Gut voll', dot: 'bg-amber-400' },
  packed: { label: 'Lange Schlange', dot: 'bg-orange-500' },
  full: { label: 'Einlassstopp', dot: 'bg-rose-500' },
};

export function VenuesPage({ kind = 'club' }: { kind?: VenueKind }) {
  const { user, t, toast, language } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [priceLevel, setPriceLevel] = useState('');
  const [openNow, setOpenNow] = useState(false);
  const [happyHour, setHappyHour] = useState(false);
  const [allianceOnly, setAllianceOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const qs = new URLSearchParams({ kind });
  if (search.trim()) qs.set('search', search.trim());
  if (city) qs.set('city', city);
  if (priceLevel) qs.set('priceLevel', priceLevel);
  if (openNow) qs.set('openNow', 'true');
  if (happyHour) qs.set('happyHour', 'true');
  if (allianceOnly) qs.set('allianceOnly', 'true');
  if (favoritesOnly) qs.set('favoritesOnly', 'true');

  const { data, isLoading } = useQuery({
    queryKey: ['venues', kind, search, city, priceLevel, openNow, happyHour, allianceOnly, favoritesOnly],
    queryFn: () =>
      apiFetch<{ venues: VenueListItemDTO[]; cities: string[] }>(`/api/v1/venues?${qs.toString()}`),
  });

  const favMutation = useMutation({
    mutationFn: (venueId: number) => apiFetch(`/api/v1/venues/${venueId}/favorite`, { method: 'POST' }),
    onSuccess: () => {
      hapticTap('medium');
      qc.invalidateQueries({ queryKey: ['venues'] });
    },
    onError: () => toast(L('Bitte zuerst anmelden.'), 'error'),
  });

  const venues = data?.venues ?? [];
  const cities = data?.cities ?? [];
  const isBar = kind === 'bar';

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-4 relative overflow-hidden">
        <div
          className={`absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none ${
            isBar ? 'bg-pink-600/20' : 'bg-violet-600/20'
          }`}
        />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <span className={`text-xs font-black uppercase tracking-widest ${isBar ? 'text-pink-500' : 'text-violet-500'}`}>
              {isBar ? L('Cocktailbars, Lounges & Rooftops') : L('Nightclubs & Underground')}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1 flex items-center gap-2.5">
              {isBar ? <Wine className="w-8 h-8 text-pink-500" /> : <Music2 className="w-8 h-8 text-violet-500" />}
              {isBar ? L('Bars & Lounges') : L('Clubs & Discotheken')}
            </h1>
          </div>
          <Link
            to="/map"
            className="hidden sm:inline-flex px-4 py-2.5 rounded-2xl club-gradient text-white text-xs font-bold shadow-lg"
          >
            {L('Auf Karte öffnen →')}
          </Link>
        </div>

        <div className="relative z-10">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBar ? L('Bar, Drink oder Stadt suchen...') : t.common.search}
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setOpenNow((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
              openNow ? 'bg-emerald-500 text-white border-emerald-400' : 'glass-card'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {t.common.openNow}
          </button>

          <button
            type="button"
            onClick={() => setHappyHour((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
              happyHour ? 'bg-amber-400 text-black border-amber-300' : 'glass-card'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Happy Hour
          </button>

          <button
            type="button"
            onClick={() => setAllianceOnly((v) => !v)}
            className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
              allianceOnly ? 'club-gradient text-white border-transparent' : 'glass-card'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Alliance Partner
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border ${
                favoritesOnly ? 'bg-rose-500 text-white border-rose-400' : 'glass-card'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              {t.venues.favoritesOnly}
            </button>
          )}

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border border-black/10 dark:border-white/10 bg-white dark:bg-[#141422]"
          >
            <option value="">{L('Alle Städte')}</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={priceLevel}
            onChange={(e) => setPriceLevel(e.target.value)}
            className="shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border border-black/10 dark:border-white/10 bg-white dark:bg-[#141422]"
          >
            <option value="">{L('Preis: Alle')}</option>
            <option value="1">€</option>
            <option value="2">€€</option>
            <option value="3">€€€</option>
            <option value="4">€€€€</option>
          </select>
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-80 rounded-3xl glass-card animate-pulse" />
          ))}
        </div>
      ) : venues.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center text-zinc-500">{t.common.noResults}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 min-[1900px]:grid-cols-5 gap-5">
          {venues.map((venue) => {
            const href = `/venues/${venue.slug}`;
            const crowd = CROWD_MAP[venue.crowdLevel] || CROWD_MAP.busy;
            const tags = isBar ? venue.drinkTypes : venue.musicGenres;

            return (
              <div
                key={venue.id}
                className="group editorial-card flex flex-col"
              >
                <Link to={href} className="block relative h-52 overflow-hidden bg-zinc-900">
                  {venue.coverImageUrl && (
                    <img
                      src={venue.coverImageUrl}
                      alt={venue.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                  <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                    {venue.isPromoted && (
                      <span className="px-2.5 py-1 rounded-full club-gradient text-white text-[10px] font-black uppercase">
                        {t.common.promoted}
                      </span>
                    )}
                    {venue.allianceActive && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-400/90 text-black text-[10px] font-black uppercase inline-flex items-center gap-1">
                        <Zap className="w-3 h-3" /> Alliance
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold mb-1">
                        <span className={`w-2 h-2 rounded-full ${crowd.dot}`} />
                        <span>{t.ui.crowd[(venue.crowdLevel as keyof typeof t.ui.crowd) || 'busy'] || crowd.label}</span>
                        {venue.waitMinutes > 0 && <span className="opacity-75">· ~{venue.waitMinutes}m</span>}
                      </div>
                      <h2 className="text-xl font-bold leading-tight">{venue.name}</h2>
                      <p className="text-xs text-zinc-200 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-violet-400" />
                        {venue.address}, {venue.city}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-black/65 backdrop-blur-md text-xs font-bold inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      {venue.averageRating || L('Neu')}
                    </span>
                  </div>
                </Link>

                <button
                  type="button"
                  onClick={() => favMutation.mutate(venue.id)}
                  aria-label="Favorite"
                  className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border ${
                    venue.isFavorite
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-black/45 text-white border-white/15'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${venue.isFavorite ? 'fill-current' : ''}`} />
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                    {pickLocalized(venue.description, venue.translations, 'description', language)}
                  </p>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/5 font-bold">
                      {'€'.repeat(venue.priceLevel)}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/5 font-semibold">
                      {venue.minAge}+
                    </span>
                    {tags.slice(0, 2).map((tg) => (
                      <span
                        key={tg}
                        className={`px-2 py-1 rounded-lg font-semibold ${
                          isBar ? 'bg-pink-500/12 text-pink-500' : 'bg-violet-500/12 text-violet-500'
                        }`}
                      >
                        {tg}
                      </span>
                    ))}
                    {venue.dresscode && !isBar && (
                      <span className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/5 inline-flex items-center gap-1">
                        <Shirt className="w-3 h-3" /> {venue.dresscode}
                      </span>
                    )}
                  </div>
                  <div className="pt-3 border-t border-black/6 dark:border-white/8 flex items-center justify-between text-xs">
                    <Link
                      to={`/reserve/${venue.slug}`}
                      className="font-bold text-pink-500 hover:underline"
                    >
                      {L('Tisch reservieren')}
                    </Link>
                    <Link to={href} className="font-bold text-violet-500 hover:underline">
                      {t.common.details} →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
