import { Hono } from 'hono';
import { asc, desc, eq, isNull } from 'drizzle-orm';
import { isVenueOpenAt, type OpeningHours } from '@clubify/shared';
import { db } from '../db/index.js';
import {
  events,
  notifications,
  reviews,
  ticketCategories,
  userFavorites,
  users,
  venues,
} from '../db/schema.js';
import { requireAuth, type AppVariables } from '../middleware/auth.js';

export const publicRoutes = new Hono<{ Variables: AppVariables }>();

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

publicRoutes.get('/home', async (c) => {
  const user = c.get('user');
  const now = new Date();
  const nowMs = now.getTime();
  const weekEndMs = nowMs + 7 * 86400_000;

  const [allVenues, allEvents, allReviews, allCats, favRows] = await Promise.all([
    db.select().from(venues).where(isNull(venues.deletedAt)),
    db.select().from(events).where(eq(events.status, 'published')).orderBy(asc(events.startTime)),
    db.select().from(reviews).where(eq(reviews.approved, true)),
    db.select().from(ticketCategories),
    user ? db.select().from(userFavorites).where(eq(userFavorites.userId, user.id)) : Promise.resolve([]),
  ]);

  const activeVenues = allVenues.filter((v) => v.status === 'active');
  const enrichVenue = (v: typeof venues.$inferSelect) => {
    const vRevs = allReviews.filter((r) => r.venueId === v.id);
    const avgRating = vRevs.length
      ? Math.round((vRevs.reduce((s, r) => s + r.rating, 0) / vRevs.length) * 10) / 10
      : 0;
    const hours = safeJson<OpeningHours>(v.openingHours, {});
    return {
      id: v.id,
      kind: v.kind,
      name: v.name,
      slug: v.slug,
      city: v.city,
      address: v.address,
      coverImageUrl: v.coverImageUrl,
      lat: v.lat,
      lng: v.lng,
      priceLevel: v.priceLevel,
      crowdLevel: v.crowdLevel,
      waitMinutes: v.waitMinutes,
      allianceActive: v.allianceActive,
      musicGenres: safeJson<string[]>(v.musicGenres, []),
      drinkTypes: safeJson<string[]>(v.drinkTypes, []),
      averageRating: avgRating,
      reviewCount: vRevs.length,
      translations: safeJson(v.translations, {}),
      isOpenNow: isVenueOpenAt(hours, now),
    };
  };

  const clubs = activeVenues.filter((v) => v.kind === 'club').map(enrichVenue);
  const bars = activeVenues.filter((v) => v.kind === 'bar').map(enrichVenue);

  // Interleave showcase
  const showcase = [];
  const max = Math.max(clubs.length, bars.length);
  for (let i = 0; i < max; i++) {
    if (clubs[i]) showcase.push(clubs[i]);
    if (bars[i]) showcase.push(bars[i]);
  }

  const upcomingEvents = allEvents
    .filter((e) => new Date(e.startTime).getTime() > nowMs - 6 * 3600_000)
    .slice(0, 30)
    .map((e) => {
      const v = activeVenues.find((x) => x.id === e.venueId);
      const cats = allCats.filter((cat) => cat.eventId === e.id);
      return {
        id: e.id,
        title: e.title,
        slug: e.slug,
        startTime: e.startTime,
        coverImageUrl: e.coverImageUrl || v?.coverImageUrl || null,
        venueName: v?.name || '',
        venueSlug: v?.slug || '',
        venueCity: v?.city || '',
        genre: e.genre,
        lineup: safeJson<string[]>(e.lineup, []),
        translations: safeJson(e.translations, {}),
        minPriceCents: cats.length ? Math.min(...cats.map((cat) => cat.priceCents)) : 0,
      };
    });

  const weekEventsCount = allEvents.filter((e) => {
    const t = new Date(e.startTime).getTime();
    return t >= nowMs - 6 * 3600_000 && t <= weekEndMs;
  }).length;

  const cities = Array.from(new Set(activeVenues.map((v) => v.city)));
  const cityStats = cities
    .map((city) => {
      const cv = activeVenues.filter((v) => v.city === city);
      return {
        city,
        count: cv.length,
        clubs: cv.filter((v) => v.kind === 'club').length,
        bars: cv.filter((v) => v.kind === 'bar').length,
      };
    })
    .sort((a, b) => b.count - a.count);

  const mapVenues = [...clubs, ...bars]
    .filter((v) => typeof v.lat === 'number' && typeof v.lng === 'number')
    .map((v) => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      kind: v.kind,
      city: v.city,
      lat: v.lat as number,
      lng: v.lng as number,
      crowdLevel: v.crowdLevel,
      waitMinutes: v.waitMinutes,
      averageRating: v.averageRating,
      isOpenNow: v.isOpenNow,
      allianceActive: v.allianceActive,
      coverImageUrl: v.coverImageUrl,
    }));

  return c.json({
    stats: {
      totalVenues: activeVenues.length,
      totalClubs: clubs.length,
      totalBars: bars.length,
      weekEventsCount,
      favCount: favRows.length,
      allianceVenuesCount: activeVenues.filter((v) => v.allianceActive).length,
    },
    cities,
    cityStats,
    showcase,
    topClubs: clubs.slice(0, 12),
    topBars: bars.slice(0, 12),
    mapVenues,
    upcomingEvents,
  });
});

publicRoutes.get('/search', async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  if (!q) return c.json({ clubs: [], bars: [], events: [] });

  const [allVenues, allEvents] = await Promise.all([
    db.select().from(venues).where(isNull(venues.deletedAt)),
    db.select().from(events).where(eq(events.status, 'published')),
  ]);

  const active = allVenues.filter((v) => v.status === 'active');
  const matchVenue = (v: typeof venues.$inferSelect) =>
    v.name.toLowerCase().includes(q) ||
    v.city.toLowerCase().includes(q) ||
    v.address.toLowerCase().includes(q) ||
    v.musicGenres.toLowerCase().includes(q) ||
    v.drinkTypes.toLowerCase().includes(q);

  return c.json({
    clubs: active
      .filter((v) => v.kind === 'club' && matchVenue(v))
      .slice(0, 5)
      .map((v) => ({ id: v.id, name: v.name, slug: v.slug, city: v.city, coverImageUrl: v.coverImageUrl })),
    bars: active
      .filter((v) => v.kind === 'bar' && matchVenue(v))
      .slice(0, 5)
      .map((v) => ({ id: v.id, name: v.name, slug: v.slug, city: v.city, coverImageUrl: v.coverImageUrl })),
    events: allEvents
      .filter((e) => e.title.toLowerCase().includes(q) || (e.genre || '').toLowerCase().includes(q))
      .slice(0, 5)
      .map((e) => {
        const v = active.find((x) => x.id === e.venueId);
        return {
          id: e.id,
          title: e.title,
          slug: e.slug,
          venueSlug: v?.slug || '',
          venueName: v?.name || '',
          startTime: e.startTime,
        };
      }),
  });
});

publicRoutes.get('/notifications', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(30);
  return c.json({
    notifications: rows,
    unreadCount: rows.filter((n) => !n.read).length,
  });
});

publicRoutes.patch('/notifications/read-all', requireAuth, async (c) => {
  const user = c.get('user')!;
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, user.id));
  return c.json({ ok: true });
});

publicRoutes.post('/ping-location', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const now = new Date().toISOString();
  await db
    .update(users)
    .set({
      lastActiveAt: now,
      lastLat: typeof body.lat === 'number' ? body.lat : user.lastLat,
      lastLng: typeof body.lng === 'number' ? body.lng : user.lastLng,
      lastLocation: typeof body.city === 'string' ? body.city : user.lastLocation,
    })
    .where(eq(users.id, user.id));
  return c.json({ ok: true });
});
