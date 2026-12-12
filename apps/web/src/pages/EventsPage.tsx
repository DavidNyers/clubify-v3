import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, Flame, MapPin, Clock, Sparkles, Shirt } from 'lucide-react';
import { formatEur, GENRES, type EventDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';

export function EventsPage() {
  const { t, locale } = useApp();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [genre, setGenre] = useState('');
  const filter = params.get('filter') || '';

  const qs = new URLSearchParams();
  if (search.trim()) qs.set('search', search.trim());
  if (genre) qs.set('genre', genre);
  if (filter) qs.set('filter', filter);

  const { data, isLoading } = useQuery({
    queryKey: ['events', search, genre, filter],
    queryFn: () => apiFetch<{ events: EventDTO[] }>(`/api/v1/events?${qs.toString()}`),
  });

  const events = data?.events ?? [];

  const setFilter = (next: string) => {
    hapticTap('light');
    if (filter === next) {
      params.delete('filter');
    } else {
      params.set('filter', next);
    }
    setParams(params);
  };

  return (
    <div className="space-y-6">
      <section className="glass-card rounded-3xl p-6 sm:p-8 space-y-4 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-pink-600/20 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <h1 className="text-3xl sm:text-4xl font-bold">{t.events.title}</h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-1">
            {t.events.subtitle}
          </p>
        </div>

        <div className="relative z-10">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="relative z-10 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'tonight', label: t.common.tonight },
            { id: 'weekend', label: t.common.weekend },
            { id: 'free', label: t.events.freeOnly },
            { id: 'featured', label: `🔥 ${t.events.hot}` },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border transition-all ${
                filter === chip.id
                  ? 'club-gradient text-white border-transparent shadow-lg shadow-violet-500/25'
                  : 'border-black/10 dark:border-white/10 bg-white/60 dark:bg-white/5'
              }`}
            >
              {chip.label}
            </button>
          ))}
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="shrink-0 px-3.5 py-2 rounded-full text-xs font-bold border border-black/10 dark:border-white/10 bg-white dark:bg-[#141422]"
          >
            <option value="">Genre: {t.common.all}</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-80 rounded-3xl glass-card animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center text-zinc-500">
          {t.common.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5">
          {events.map((ev) => {
            const dt = new Date(ev.startTime);
            const pct = ev.totalCapacity > 0 ? Math.min(100, Math.round((ev.totalSold / ev.totalCapacity) * 100)) : 0;

            return (
              <Link
                key={ev.id}
                to={`/venues/${ev.venueSlug}/events/${ev.slug}`}
                className="group rounded-3xl overflow-hidden glass-card hover:border-violet-500/40 transition-all shadow-lg flex flex-col"
              >
                <div className="relative h-52 overflow-hidden bg-zinc-900">
                  {ev.coverImageUrl ? (
                    <img
                      src={ev.coverImageUrl}
                      alt={ev.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full club-gradient opacity-50" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                  {ev.isSoldOut && (
                    <div className="absolute inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center">
                      <span className="px-4 py-1.5 rounded-xl bg-rose-600 text-white font-black tracking-widest -rotate-6 shadow-xl">
                        {t.common.soldOut}
                      </span>
                    </div>
                  )}

                  {/* Date Pill */}
                  <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 text-center text-white">
                    <div className="text-[10px] font-bold uppercase text-violet-400">
                      {dt.toLocaleDateString(locale, { month: 'short' })}
                    </div>
                    <div className="text-xl font-black leading-none">{dt.getDate()}</div>
                  </div>

                  {ev.featured && (
                    <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-amber-400 text-black text-[11px] font-black inline-flex items-center gap-1 shadow">
                      <Flame className="w-3 h-3" />
                      {t.events.hot}
                    </div>
                  )}

                  <div className="absolute bottom-3.5 left-3.5 right-3.5">
                    <h2 className="text-xl font-bold text-white leading-tight group-hover:text-violet-300 transition-colors">
                      {ev.title}
                    </h2>
                    <div className="text-xs text-zinc-200 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-violet-400" />
                      {ev.venueName} · {ev.venueCity}
                    </div>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-zinc-500">ab</div>
                      <div className="text-lg font-black">
                        {ev.minPriceCents === 0 ? (
                          <span className="text-emerald-500">{t.common.guestlist}</span>
                        ) : (
                          formatEur(ev.minPriceCents, locale)
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {ev.genre && (
                        <span className="px-2.5 py-1 rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-300 text-xs font-bold">
                          {ev.genre}
                        </span>
                      )}
                      {ev.dresscode && (
                        <span className="px-2 py-1 rounded-lg bg-black/5 dark:bg-white/5 text-xs font-semibold hidden sm:inline-flex items-center gap-1">
                          <Shirt className="w-3 h-3" />
                          {ev.dresscode}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/5 dark:border-white/8 flex items-center justify-between text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      {dt.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${pct >= 85 ? 'text-rose-500' : ''}`}>
                        {ev.totalSold}/{ev.totalCapacity}
                      </span>
                      <div className="w-16 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 85 ? 'bg-rose-500' : 'club-gradient'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
