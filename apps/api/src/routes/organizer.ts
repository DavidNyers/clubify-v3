import { Hono } from 'hono';
import { and, desc, eq, inArray, isNull } from 'drizzle-orm';
import {
  PROMOTION_PRICES_CENTS,
  SUBSCRIPTION_PRICES_CENTS,
  promotionPurchaseSchema,
  subscriptionPurchaseSchema,
} from '@clubify/shared';
import { db } from '../db/index.js';
import {
  bookings,
  events,
  flashDeals,
  promotions,
  reservations,
  reviews,
  ticketCategories,
  users,
  venues,
  venueStaff,
  venueSubscriptions,
  waitlistEntries,
} from '../db/schema.js';
import { canManageVenue, getClientIp, requireRole, type AppVariables } from '../middleware/auth.js';
import { logAudit } from '../lib/audit.js';
import { hydrateBookings } from './bookings.js';

export const organizerRoutes = new Hono<{ Variables: AppVariables }>();

organizerRoutes.use('*', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'));

organizerRoutes.get('/dashboard', async (c) => {
  const user = c.get('user')!;
  const kindFilter = c.req.query('kind'); // 'club' | 'bar' when Admin previews club_owner or bar_owner
  const myVenuesRaw =
    user.role === 'admin'
      ? await db.select().from(venues).where(isNull(venues.deletedAt))
      : user.role === 'event_manager'
        ? await db.select().from(venues).where(and(eq(venues.status, 'active'), isNull(venues.deletedAt)))
        : await db
            .select()
            .from(venues)
            .where(and(eq(venues.ownerId, user.id), isNull(venues.deletedAt)));
  const myVenues =
    kindFilter === 'club' || kindFilter === 'bar'
      ? myVenuesRaw.filter((v) => v.kind === kindFilter)
      : myVenuesRaw;

  const venueIds = myVenues.map((v) => v.id);
  if (venueIds.length === 0) {
    return c.json({
      stats: {
        grossRevenueCents: 0,
        netPayoutCents: 0,
        ticketsSold: 0,
        upcomingEvents: 0,
        scannedCount: 0,
        checkinRate: 0,
        reservationsCount: 0,
        pendingRequestsCount: 0,
      },
      chart: [],
      venues: [],
      events: [],
      eventRequests: [],
      bookings: [],
      reviews: [],
      waitlist: [],
    });
  }

  const [vEvents, vBookings, vSubs, vPromos, vStaff, allCats, vReservations, vReviews, vWaitlist, allUsers, vFlashDeals] =
    await Promise.all([
      user.role === 'event_manager'
        ? db.select().from(events).where(eq(events.organizerId, user.id)).orderBy(desc(events.startTime))
        : db.select().from(events).where(inArray(events.venueId, venueIds)).orderBy(desc(events.startTime)),
      db.select().from(bookings).where(inArray(bookings.venueId, venueIds)).orderBy(desc(bookings.createdAt)),
      db.select().from(venueSubscriptions).where(and(inArray(venueSubscriptions.venueId, venueIds), eq(venueSubscriptions.status, 'active'))),
      db.select().from(promotions).where(inArray(promotions.venueId, venueIds)),
      db.select().from(venueStaff).where(inArray(venueStaff.venueId, venueIds)),
      db.select().from(ticketCategories),
      db.select().from(reservations).where(inArray(reservations.venueId, venueIds)).orderBy(desc(reservations.createdAt)),
      db.select().from(reviews).where(inArray(reviews.venueId, venueIds)).orderBy(desc(reviews.createdAt)),
      db.select().from(waitlistEntries),
      db.select().from(users),
      db.select().from(flashDeals).where(inArray(flashDeals.venueId, venueIds)).orderBy(desc(flashDeals.createdAt)),
    ]);

  const uMap = new Map(allUsers.map((u) => [u.id, u]));
  const paidBookings = vBookings.filter(
    (b) => b.status === 'paid' || b.status === 'scanned' || b.status === 'payout_completed'
  );
  const scannedCount = paidBookings.filter((b) => b.status === 'scanned').length;
  const grossRevenueCents = paidBookings.reduce((s, b) => s + b.totalAmountCents, 0);
  const netPayoutCents = paidBookings.reduce((s, b) => s + b.organizerAmountCents, 0);
  const ticketsSold = paidBookings.reduce((s, b) => s + b.quantity, 0);
  const nowMs = Date.now();
  const upcomingEvents = vEvents.filter(
    (e) => e.status === 'published' && new Date(e.startTime).getTime() > nowMs
  ).length;
  const checkinRate = paidBookings.length ? Math.round((scannedCount / paidBookings.length) * 100) : 0;

  const chart = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = d.toISOString().slice(0, 10);
    const dayBookings = paidBookings.filter((b) => (b.createdAt || '').slice(0, 10) === key);
    return {
      date: d.toLocaleDateString('de-AT', { day: '2-digit', month: 'short' }),
      grossEur: Math.round(dayBookings.reduce((s, b) => s + b.totalAmountCents, 0)) / 100,
      netEur: Math.round(dayBookings.reduce((s, b) => s + b.organizerAmountCents, 0)) / 100,
      tickets: dayBookings.reduce((s, b) => s + b.quantity, 0),
    };
  });

  const venuesWithMeta = myVenues.map((v) => {
    const sub = vSubs.find((s) => s.venueId === v.id);
    const activePromos = vPromos.filter(
      (p) => p.venueId === v.id && p.active && (!p.endsAt || new Date(p.endsAt).getTime() > nowMs)
    );
    const venueEvs = vEvents.filter((e) => e.venueId === v.id);
    const venueRevenueCents = paidBookings
      .filter((b) => b.venueId === v.id)
      .reduce((s, b) => s + b.organizerAmountCents, 0);

    return {
      ...v,
      happyHourParsed: v.happyHour ? JSON.parse(v.happyHour) : null,
      translationsParsed: (() => {
        try {
          return JSON.parse(v.translations || '{}');
        } catch {
          return {};
        }
      })(),
      currentPlan: sub?.planName || 'basic',
      planEndsAt: sub?.endsAt || null,
      activePromotions: activePromos,
      eventsCount: venueEvs.length,
      staffCount: vStaff.filter((st) => st.venueId === v.id).length,
      reservationsCount: vReservations.filter((r) => r.venueId === v.id).length,
      venueRevenueCents,
    };
  });

  const eventsWithMeta = vEvents.map((e) => {
    const v = myVenues.find((x) => x.id === e.venueId);
    const cats = allCats.filter((c) => c.eventId === e.id);
    const org = e.organizerId ? uMap.get(e.organizerId) : undefined;
    return {
      ...e,
      venueName: v?.name || '',
      venueSlug: v?.slug || '',
      organizerName: org?.name || '',
      totalCapacity: cats.reduce((s, c) => s + c.quantity, 0),
      totalSold: cats.reduce((s, c) => s + c.soldCount, 0),
      waitlistCount: vWaitlist.filter((w) => w.eventId === e.id).length,
    };
  });

  const eventRequests = eventsWithMeta.filter((e) => e.verificationStatus === 'pending');

  return c.json({
    stats: {
      grossRevenueCents,
      netPayoutCents,
      ticketsSold,
      upcomingEvents,
      scannedCount,
      checkinRate,
      reservationsCount: vReservations.length,
      pendingRequestsCount: eventRequests.length,
    },
    chart,
    venues: venuesWithMeta,
    events: eventsWithMeta,
    eventRequests,
    bookings: await hydrateBookings(vBookings.slice(0, 40)),
    reviews: vReviews.slice(0, 30).map((r) => ({
      ...r,
      userName: uMap.get(r.userId)?.name || 'Gast',
      venueName: myVenues.find((v) => v.id === r.venueId)?.name || '',
    })),
    waitlist: vWaitlist
      .filter((w) => vEvents.some((e) => e.id === w.eventId))
      .map((w) => ({
        ...w,
        userName: uMap.get(w.userId)?.name || 'Gast',
        userEmail: uMap.get(w.userId)?.email || '',
        eventTitle: vEvents.find((e) => e.id === w.eventId)?.title || '',
      })),
    flashDeals: vFlashDeals.map((d) => ({
      ...d,
      venueName: myVenues.find((v) => v.id === d.venueId)?.name || '',
    })),
  });
});

organizerRoutes.post('/venues/:id/subscribe', async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = subscriptionPurchaseSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültiger Abo-Plan.' }, 400);

  await db
    .update(venueSubscriptions)
    .set({ status: 'canceled' })
    .where(and(eq(venueSubscriptions.venueId, venueId), eq(venueSubscriptions.status, 'active')));

  const now = new Date();
  const endsAt = new Date(now.getTime() + 30 * 86400_000).toISOString();
  const [created] = await db
    .insert(venueSubscriptions)
    .values({ venueId, planName: parsed.data.planName, status: 'active', startsAt: now.toISOString(), endsAt })
    .returning();

  await logAudit({
    userId: user.id,
    action: 'VENUE_SUBSCRIPTION_UPDATED',
    entityType: 'VenueSubscription',
    entityId: created.id,
    changes: { venueId, planName: parsed.data.planName, priceCents: SUBSCRIPTION_PRICES_CENTS[parsed.data.planName] },
    ipAddress: getClientIp(c),
  });

  return c.json({ subscription: created }, 201);
});

organizerRoutes.post('/venues/:id/promote', async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = promotionPurchaseSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültiger Promotion-Typ.' }, 400);

  const now = new Date();
  const endsAt = new Date(now.getTime() + 7 * 86400_000).toISOString();
  const priceCents = PROMOTION_PRICES_CENTS[parsed.data.type];

  const [created] = await db
    .insert(promotions)
    .values({ venueId, type: parsed.data.type, priceCents, startsAt: now.toISOString(), endsAt, active: true })
    .returning();

  await logAudit({
    userId: user.id,
    action: 'VENUE_PROMOTION_PURCHASED',
    entityType: 'Promotion',
    entityId: created.id,
    changes: { venueId, type: parsed.data.type, priceCents },
    ipAddress: getClientIp(c),
  });

  return c.json({ promotion: created }, 201);
});
