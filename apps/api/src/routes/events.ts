import { Hono } from 'hono';
import { and, asc, eq } from 'drizzle-orm';
import { eventUpsertSchema, type EventDTO, type VenueKind } from '@clubify/shared';
import { db } from '../db/index.js';
import { events, notifications, ticketCategories, users, venues, waitlistEntries } from '../db/schema.js';
import {
  canManageVenue,
  getClientIp,
  requireAuth,
  requireRole,
  type AppVariables,
} from '../middleware/auth.js';
import { uniqueSlug } from '../lib/slug.js';
import { getStripe } from '../lib/stripe.js';
import { logAudit } from '../lib/audit.js';

export const eventRoutes = new Hono<{ Variables: AppVariables }>();

function safeArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function mapEvent(
  e: typeof events.$inferSelect,
  v: typeof venues.$inferSelect,
  cats: (typeof ticketCategories.$inferSelect)[],
  waitlistCount: number
): EventDTO {
  const minPriceCents = cats.length ? Math.min(...cats.map((c) => c.priceCents)) : 0;
  const totalCapacity = cats.reduce((s, c) => s + c.quantity, 0);
  const totalSold = cats.reduce((s, c) => s + c.soldCount, 0);
  return {
    id: e.id,
    venueId: v.id,
    venueName: v.name,
    venueSlug: v.slug,
    venueKind: (v.kind as VenueKind) || 'club',
    venueCity: v.city,
    venueAddress: v.address,
    venueLat: v.lat,
    venueLng: v.lng,
    organizerId: e.organizerId,
    title: e.title,
    slug: e.slug,
    description: e.description,
    startTime: e.startTime,
    endTime: e.endTime,
    coverImageUrl: e.coverImageUrl || v.coverImageUrl,
    status: e.status as EventDTO['status'],
    verificationStatus: (e.verificationStatus as EventDTO['verificationStatus']) || 'approved',
    minAge: e.minAge ?? v.minAge,
    genre: e.genre,
    lineup: safeArray(e.lineup),
    dresscode: e.dresscode ?? v.dresscode,
    featured: e.featured,
    waitlistEnabled: e.waitlistEnabled,
    waitlistCount,
    translations: (() => {
      try {
        return JSON.parse(e.translations || '{}');
      } catch {
        return {};
      }
    })(),
    minPriceCents,
    totalCapacity,
    totalSold,
    isSoldOut: totalCapacity > 0 && totalSold >= totalCapacity,
    ticketCategories: cats.map((cat) => ({
      id: cat.id,
      eventId: cat.eventId,
      name: cat.name,
      description: cat.description,
      priceCents: cat.priceCents,
      quantity: cat.quantity,
      soldCount: cat.soldCount,
      remaining: Math.max(0, cat.quantity - cat.soldCount),
      available: cat.available && cat.soldCount < cat.quantity,
    })),
  };
}

eventRoutes.get('/', async (c) => {
  const search = (c.req.query('search') || '').trim().toLowerCase();
  const genre = (c.req.query('genre') || '').trim().toLowerCase();
  const city = (c.req.query('city') || '').trim().toLowerCase();
  const filter = (c.req.query('filter') || '').trim().toLowerCase();

  const [rows, allCats, allWaitlist] = await Promise.all([
    db
      .select({ event: events, venue: venues })
      .from(events)
      .innerJoin(venues, eq(events.venueId, venues.id))
      .where(and(eq(events.status, 'published'), eq(events.verificationStatus, 'approved')))
      .orderBy(asc(events.startTime)),
    db.select().from(ticketCategories),
    db.select().from(waitlistEntries),
  ]);

  const now = new Date();
  const nowMs = now.getTime();

  let list = rows
    .filter((r) => new Date(r.event.startTime).getTime() > nowMs - 8 * 3600_000)
    .map((r) =>
      mapEvent(
        r.event,
        r.venue,
        allCats.filter((cat) => cat.eventId === r.event.id),
        allWaitlist.filter((w) => w.eventId === r.event.id).length
      )
    );

  if (search) {
    list = list.filter(
      (e) =>
        e.title.toLowerCase().includes(search) ||
        e.venueName.toLowerCase().includes(search) ||
        e.venueCity.toLowerCase().includes(search) ||
        (e.genre || '').toLowerCase().includes(search) ||
        e.lineup.some((dj) => dj.toLowerCase().includes(search))
    );
  }
  if (genre) list = list.filter((e) => (e.genre || '').toLowerCase().includes(genre));
  if (city) list = list.filter((e) => e.venueCity.toLowerCase().includes(city));
  if (filter === 'free') list = list.filter((e) => e.ticketCategories.some((t) => t.priceCents === 0));
  else if (filter === 'featured') list = list.filter((e) => e.featured);
  else if (filter === 'tonight') {
    const endOfTonight = new Date(now);
    endOfTonight.setHours(29, 59, 59, 999);
    list = list.filter((e) => new Date(e.startTime).getTime() <= endOfTonight.getTime());
  } else if (filter === 'weekend') {
    const in7Days = nowMs + 7 * 86400_000;
    list = list.filter((e) => {
      const d = new Date(e.startTime);
      const day = d.getDay();
      return d.getTime() <= in7Days && (day === 5 || day === 6 || day === 0);
    });
  }

  return c.json({ events: list });
});

eventRoutes.get('/:venueSlug/:eventSlug', async (c) => {
  const venueSlug = c.req.param('venueSlug');
  const eventSlug = c.req.param('eventSlug');

  const [v] = await db.select().from(venues).where(eq(venues.slug, venueSlug)).limit(1);
  if (!v) return c.json({ error: 'Venue nicht gefunden.' }, 404);

  const [e] = await db
    .select()
    .from(events)
    .where(and(eq(events.venueId, v.id), eq(events.slug, eventSlug)))
    .limit(1);
  if (!e) return c.json({ error: 'Event nicht gefunden.' }, 404);

  const [cats, wl] = await Promise.all([
    db.select().from(ticketCategories).where(eq(ticketCategories.eventId, e.id)),
    db.select().from(waitlistEntries).where(eq(waitlistEntries.eventId, e.id)),
  ]);
  return c.json({ event: mapEvent(e, v, cats, wl.length) });
});

eventRoutes.post('/venue/:venueId', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('venueId'));
  const isOwner = await canManageVenue(user, venueId);
  if (!isOwner && user.role !== 'event_manager') {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const parsed = eventUpsertSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const data = parsed.data;
  const existingSlugs = new Set((await db.select({ slug: events.slug }).from(events)).map((r) => r.slug));
  const slug = uniqueSlug(data.title, existingSlugs);

  // External event_manager requests require venue owner verification!
  const needsVerification = user.role === 'event_manager' && !isOwner;

  const [created] = await db
    .insert(events)
    .values({
      venueId,
      organizerId: user.id,
      title: data.title,
      slug,
      description: data.description,
      startTime: new Date(data.startTime).toISOString(),
      endTime: data.endTime ? new Date(data.endTime).toISOString() : null,
      coverImageUrl: data.coverImageUrl ?? null,
      status: needsVerification ? 'draft' : data.status,
      verificationStatus: needsVerification ? 'pending' : 'approved',
      minAge: data.minAge ?? null,
      genre: data.genre ?? null,
      lineup: JSON.stringify(data.lineup || []),
      dresscode: data.dresscode ?? null,
      featured: data.featured,
      waitlistEnabled: data.waitlistEnabled,
      translations: JSON.stringify(data.translations || {}),
    })
    .returning();

  const stripe = getStripe();
  const createdCats = [];
  for (const cat of data.ticketCategories) {
    let stripePriceId: string | null = null;
    if (stripe && cat.priceCents > 0) {
      try {
        const price = await stripe.prices.create({
          unit_amount: cat.priceCents,
          currency: 'eur',
          product_data: { name: `${data.title} — ${cat.name}` },
        });
        stripePriceId = price.id;
      } catch (err) {
        console.error('Stripe price creation failed:', err);
      }
    }
    const [tc] = await db
      .insert(ticketCategories)
      .values({
        eventId: created.id,
        name: cat.name,
        description: cat.description ?? null,
        priceCents: cat.priceCents,
        quantity: cat.quantity,
        soldCount: 0,
        stripePriceId,
        available: cat.available,
      })
      .returning();
    createdCats.push(tc);
  }

  await logAudit({
    userId: user.id,
    action: needsVerification ? 'EVENT_REQUEST_SUBMITTED' : 'EVENT_CREATED',
    entityType: 'Event',
    entityId: created.id,
    changes: { title: created.title, verificationStatus: created.verificationStatus },
    ipAddress: getClientIp(c),
  });

  const [v] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  return c.json({ event: mapEvent(created, v, createdCats, 0) }, 201);
});

eventRoutes.patch('/:id/verify', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const eventId = Number(c.req.param('id'));
  const [e] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!e) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, e.venueId))) return c.json({ error: 'Forbidden' }, 403);

  const body = await c.req.json().catch(() => ({}));
  const decision = body.status === 'approved' ? 'approved' : 'rejected';

  const [updated] = await db
    .update(events)
    .set({
      verificationStatus: decision,
      status: decision === 'approved' ? 'published' : 'cancelled',
      updatedAt: new Date().toISOString(),
    })
    .where(eq(events.id, eventId))
    .returning();

  if (e.organizerId) {
    await db.insert(notifications).values({
      userId: e.organizerId,
      type: 'event',
      title: decision === 'approved' ? `Event freigegeben: ${e.title}` : `Event abgelehnt: ${e.title}`,
      message: decision === 'approved' ? 'Dein Event ist jetzt öffentlich sichtbar.' : 'Die Location hat die Anfrage abgelehnt.',
    });
  }

  return c.json({ event: updated });
});

eventRoutes.post('/:id/waitlist', requireAuth, async (c) => {
  const user = c.get('user')!;
  const eventId = Number(c.req.param('id'));
  const [existing] = await db
    .select()
    .from(waitlistEntries)
    .where(and(eq(waitlistEntries.eventId, eventId), eq(waitlistEntries.userId, user.id)))
    .limit(1);
  if (existing) return c.json({ joined: true, message: 'Du stehst bereits auf der Warteliste.' });

  await db.insert(waitlistEntries).values({ eventId, userId: user.id, notified: false });
  return c.json({ joined: true, message: 'Du bist auf der Warteliste!' }, 201);
});

eventRoutes.get('/:id/waitlist', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const eventId = Number(c.req.param('id'));
  const rows = await db
    .select({
      id: waitlistEntries.id,
      eventId: waitlistEntries.eventId,
      userId: waitlistEntries.userId,
      userName: users.name,
      userEmail: users.email,
      notified: waitlistEntries.notified,
      createdAt: waitlistEntries.createdAt,
    })
    .from(waitlistEntries)
    .innerJoin(users, eq(waitlistEntries.userId, users.id))
    .where(eq(waitlistEntries.eventId, eventId));
  return c.json({ waitlist: rows });
});

eventRoutes.post('/:id/publish', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const eventId = Number(c.req.param('id'));
  const [e] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!e) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, e.venueId)) && e.organizerId !== user.id) return c.json({ error: 'Forbidden' }, 403);

  const [updated] = await db
    .update(events)
    .set({ status: 'published', updatedAt: new Date().toISOString() })
    .where(eq(events.id, eventId))
    .returning();
  return c.json({ event: updated });
});

eventRoutes.post('/:id/cancel', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const eventId = Number(c.req.param('id'));
  const [e] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!e) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, e.venueId)) && e.organizerId !== user.id) return c.json({ error: 'Forbidden' }, 403);

  const [updated] = await db
    .update(events)
    .set({ status: 'cancelled', updatedAt: new Date().toISOString() })
    .where(eq(events.id, eventId))
    .returning();
  return c.json({ event: updated });
});
