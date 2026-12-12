import { Hono } from 'hono';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  bookings,
  crewCheckins,
  events,
  flashDeals,
  notifications,
  tableSplits,
  tableSplitShares,
  users,
  venues,
} from '../db/schema.js';
import { canManageVenue, getClientIp, requireAuth, requireRole, type AppVariables } from '../middleware/auth.js';
import { randomToken } from '../lib/slug.js';
import { logAudit } from '../lib/audit.js';

export const socialRoutes = new Hono<{ Variables: AppVariables }>();

// =========================================================================
// #1 VIP-TISCH COST-SPLITTING ("Split the Table")
// =========================================================================
socialRoutes.post('/splits', requireAuth, async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const venueId = Number(body.venueId);
  const splitCount = Math.min(16, Math.max(2, Number(body.splitCount) || 4));
  const totalCents = Math.max(2000, Number(body.totalCents) || 40000);
  const perPersonCents = Math.ceil(totalCents / splitCount);
  const title = String(body.title || 'VIP Bottle Table').trim();
  const bookingDate = String(body.bookingDate || new Date().toISOString());

  const [v] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  if (!v) return c.json({ error: 'Location nicht gefunden.' }, 404);

  const token = `SPLIT-${randomToken().slice(0, 10).toUpperCase()}`;
  const [split] = await db
    .insert(tableSplits)
    .values({
      token,
      hostUserId: user.id,
      venueId,
      bookingId: body.bookingId ? Number(body.bookingId) : null,
      title,
      totalCents,
      splitCount,
      perPersonCents,
      bookingDate,
      status: 'open',
    })
    .returning();

  // Host automatically claims share #1
  const [hostShare] = await db
    .insert(tableSplitShares)
    .values({
      splitId: split.id,
      userId: user.id,
      guestName: user.name,
      guestEmail: user.email,
      amountCents: perPersonCents,
      status: 'paid',
      qrCodeToken: `VIP-SPLIT-${randomToken().slice(0, 12).toUpperCase()}`,
    })
    .returning();

  await logAudit({
    userId: user.id,
    action: 'TABLE_SPLIT_CREATED',
    entityType: 'TableSplit',
    entityId: split.id,
    changes: { token, totalCents, splitCount },
    ipAddress: getClientIp(c),
  });

  return c.json({ split, hostShare }, 201);
});

socialRoutes.get('/splits/:token', async (c) => {
  const token = c.req.param('token');
  const [split] = await db.select().from(tableSplits).where(eq(tableSplits.token, token)).limit(1);
  if (!split) return c.json({ error: 'Split-Link nicht gefunden.' }, 404);

  const [venueRow] = await db.select().from(venues).where(eq(venues.id, split.venueId)).limit(1);
  const [host] = await db.select().from(users).where(eq(users.id, split.hostUserId)).limit(1);
  const shares = await db.select().from(tableSplitShares).where(eq(tableSplitShares.splitId, split.id));

  return c.json({
    split: {
      ...split,
      venueName: venueRow?.name || '',
      venueSlug: venueRow?.slug || '',
      venueCity: venueRow?.city || '',
      venueAddress: venueRow?.address || '',
      venueCover: venueRow?.coverImageUrl || null,
      hostName: host?.name || 'Gastgeber',
      paidCount: shares.length,
      remainingSpots: Math.max(0, split.splitCount - shares.length),
      paidTotalCents: shares.reduce((s, sh) => s + sh.amountCents, 0),
    },
    shares,
  });
});

socialRoutes.post('/splits/:token/pay', async (c) => {
  const user = c.get('user');
  const token = c.req.param('token');
  const body = await c.req.json().catch(() => ({}));
  const guestName = String(body.guestName || user?.name || '').trim();
  const guestEmail = String(body.guestEmail || user?.email || '').trim() || null;

  if (guestName.length < 2) return c.json({ error: 'Bitte gib deinen Namen ein.' }, 400);

  const [split] = await db.select().from(tableSplits).where(eq(tableSplits.token, token)).limit(1);
  if (!split) return c.json({ error: 'Split-Link nicht gefunden.' }, 404);

  const existingShares = await db.select().from(tableSplitShares).where(eq(tableSplitShares.splitId, split.id));
  if (existingShares.length >= split.splitCount) {
    return c.json({ error: 'Dieser VIP-Tisch ist bereits vollständig aufgeteilt.' }, 409);
  }

  const qrCodeToken = `VIP-SPLIT-${randomToken().slice(0, 12).toUpperCase()}`;
  const [share] = await db
    .insert(tableSplitShares)
    .values({
      splitId: split.id,
      userId: user?.id ?? null,
      guestName,
      guestEmail,
      amountCents: split.perPersonCents,
      status: 'paid',
      qrCodeToken,
    })
    .returning();

  // Create a scannable VIP booking if logged in so bouncer can scan it too!
  if (user) {
    await db.insert(bookings).values({
      userId: user.id,
      venueId: split.venueId,
      type: 'table',
      status: 'paid',
      quantity: 1,
      guestCount: 1,
      bookingDate: split.bookingDate,
      totalAmountCents: split.perPersonCents,
      platformFeeCents: Math.round(split.perPersonCents * 0.2),
      organizerAmountCents: split.perPersonCents - Math.round(split.perPersonCents * 0.2),
      qrCodeToken,
      paidAt: new Date().toISOString(),
      notes: `Split-Anteil: ${split.title} (${split.token})`,
    });
  }

  if (existingShares.length + 1 >= split.splitCount) {
    await db.update(tableSplits).set({ status: 'completed' }).where(eq(tableSplits.id, split.id));
  }

  await db.insert(notifications).values({
    userId: split.hostUserId,
    type: 'split',
    title: `${guestName} hat den VIP-Anteil bezahlt`,
    message: `${existingShares.length + 1}/${split.splitCount} Plätze für "${split.title}" bezahlt.`,
  });

  return c.json({ share }, 201);
});

socialRoutes.get('/my-splits', requireAuth, async (c) => {
  const user = c.get('user')!;
  const [allSplits, allShares, allVenues] = await Promise.all([
    db.select().from(tableSplits).orderBy(desc(tableSplits.createdAt)),
    db.select().from(tableSplitShares),
    db.select().from(venues),
  ]);
  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const mine = allSplits.filter(
    (s) => s.hostUserId === user.id || allShares.some((sh) => sh.splitId === s.id && sh.userId === user.id)
  );
  return c.json({
    splits: mine.map((s) => {
      const sh = allShares.filter((x) => x.splitId === s.id);
      return {
        ...s,
        venueName: vMap.get(s.venueId)?.name || '',
        paidCount: sh.length,
        myShare: sh.find((x) => x.userId === user.id) || null,
      };
    }),
  });
});

// =========================================================================
// #4 OFFICIAL CLUB & DJ LIVE UPDATES (Privacy-first: zero guest location tracking!)
// =========================================================================
const OFFICIAL_UPDATE_ROLES = new Set([
  'admin',
  'club_owner',
  'bar_owner',
  'event_manager',
  'promoter',
  'bouncer',
]);

socialRoutes.get('/crew', async (c) => {
  const venueId = c.req.query('venueId') ? Number(c.req.query('venueId')) : null;
  const eventId = c.req.query('eventId') ? Number(c.req.query('eventId')) : null;
  const user = c.get('user');

  const [rows, allUsers, allVenues, allEvents] = await Promise.all([
    db.select().from(crewCheckins).orderBy(desc(crewCheckins.createdAt)).limit(80),
    db.select().from(users),
    db.select().from(venues),
    db.select().from(events),
  ]);

  const uMap = new Map(allUsers.map((u) => [u.id, u]));
  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const eMap = new Map(allEvents.map((e) => [e.id, e]));

  let filtered = rows;
  if (venueId) filtered = filtered.filter((r) => r.venueId === venueId);
  if (eventId) filtered = filtered.filter((r) => r.eventId === eventId);

  // Privacy-first: ONLY expose official club / DJ / organizer live updates — NEVER expose personal guest check-ins!
  const officialUpdates = filtered
    .filter((r) => {
      const u = uMap.get(r.userId);
      const isOfficial = Boolean(u && OFFICIAL_UPDATE_ROLES.has(u.role));
      return isOfficial && Boolean(r.vibeNote || r.currentTrack);
    })
    .map((r) => {
      const v = vMap.get(r.venueId);
      const ev = r.eventId ? eMap.get(r.eventId) : undefined;
      return {
        id: r.id,
        venueId: r.venueId,
        eventId: r.eventId,
        vibeNote: r.vibeNote,
        currentTrack: r.currentTrack,
        goingDate: r.goingDate,
        createdAt: r.createdAt,
        authorLabel: v?.name ? `${v.name} · Official` : 'Club & DJ Update',
        venueName: v?.name || '',
        venueSlug: v?.slug || '',
        eventTitle: ev?.title || null,
      };
    });

  return c.json({
    updates: officialUpdates,
    checkins: officialUpdates,
    canPostUpdate: Boolean(user && OFFICIAL_UPDATE_ROLES.has(user.role)),
  });
});

socialRoutes.post('/crew/toggle', requireAuth, async (c) => {
  const user = c.get('user')!;
  if (!OFFICIAL_UPDATE_ROLES.has(user.role)) {
    return c.json({ error: 'Nur Club-Betreiber, DJs & Veranstalter können Live-Updates posten.' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const venueId = Number(body.venueId);
  const eventId = body.eventId ? Number(body.eventId) : null;
  const today = new Date().toISOString().slice(0, 10);
  const vibeNote = body.vibeNote ? String(body.vibeNote).trim().slice(0, 140) : null;
  const currentTrack = body.currentTrack ? String(body.currentTrack).trim().slice(0, 100) : null;

  if (!venueId) return c.json({ error: 'venueId fehlt.' }, 400);
  if (!vibeNote && !currentTrack) {
    return c.json({ error: 'Bitte gib ein Live-Update oder einen aktuellen DJ-Track an.' }, 400);
  }

  const [created] = await db
    .insert(crewCheckins)
    .values({
      userId: user.id,
      venueId,
      eventId,
      crewCode: 'OFFICIAL',
      vibeNote,
      currentTrack,
      goingDate: today,
    })
    .returning();

  return c.json({ posted: true, update: created }, 201);
});

// =========================================================================
// #5 DYNAMIC LAST-MINUTE FLASH-DEALS & GEO-ALERTS
// =========================================================================
socialRoutes.get('/flash-deals', async (c) => {
  const nowMs = Date.now();
  const [deals, allVenues] = await Promise.all([
    db.select().from(flashDeals).where(eq(flashDeals.active, true)).orderBy(desc(flashDeals.createdAt)),
    db.select().from(venues).where(isNull(venues.deletedAt)),
  ]);
  const vMap = new Map(allVenues.map((v) => [v.id, v]));

  const liveDeals = deals
    .filter((d) => new Date(d.expiresAt).getTime() > nowMs && d.claimedCount < d.maxClaims)
    .map((d) => {
      const v = vMap.get(d.venueId);
      let translations: Record<string, Record<string, string>> = {};
      try {
        translations = JSON.parse(d.translations || '{}');
      } catch {
        translations = {};
      }
      return {
        ...d,
        translations,
        venueName: v?.name || '',
        venueSlug: v?.slug || '',
        venueCity: v?.city || '',
        venueKind: v?.kind || 'club',
        venueCover: v?.coverImageUrl || null,
        remainingClaims: Math.max(0, d.maxClaims - d.claimedCount),
      };
    });

  return c.json({ deals: liveDeals });
});

socialRoutes.post('/flash-deals', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const venueId = Number(body.venueId);
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const durationMinutes = Math.min(240, Math.max(15, Number(body.durationMinutes) || 60));
  const expiresAt = new Date(Date.now() + durationMinutes * 60_000).toISOString();
  const title = String(body.title || '').trim();
  const discountLabel = String(body.discountLabel || 'FREE ENTRY').trim();
  if (title.length < 3) return c.json({ error: 'Bitte gib einen Deal-Titel ein.' }, 400);

  const [v] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);

  const [created] = await db
    .insert(flashDeals)
    .values({
      venueId,
      createdBy: user.id,
      title,
      description: body.description ? String(body.description) : null,
      discountLabel,
      maxClaims: Math.min(500, Math.max(5, Number(body.maxClaims) || 30)),
      claimedCount: 0,
      expiresAt,
      translations: JSON.stringify(body.translations || {}),
      active: true,
    })
    .returning();

  // Geo-Push notification to registered guests
  const guests = await db.select().from(users).where(eq(users.role, 'user'));
  for (const g of guests.slice(0, 20)) {
    await db.insert(notifications).values({
      userId: g.id,
      type: 'flash_deal',
      title: `⚡ Flash-Deal: ${v?.name || 'Clubify'}`,
      message: `${title} — nur für ${durationMinutes} Min. (${created.maxClaims} Plätze)!`,
    });
  }

  await logAudit({
    userId: user.id,
    action: 'FLASH_DEAL_LAUNCHED',
    entityType: 'FlashDeal',
    entityId: created.id,
    changes: { venueId, title, durationMinutes },
    ipAddress: getClientIp(c),
  });

  return c.json({ deal: created }, 201);
});

socialRoutes.post('/flash-deals/:id/claim', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const [deal] = await db.select().from(flashDeals).where(eq(flashDeals.id, id)).limit(1);
  if (!deal || !deal.active || new Date(deal.expiresAt).getTime() <= Date.now()) {
    return c.json({ error: 'Flash-Deal ist leider abgelaufen.' }, 410);
  }
  if (deal.claimedCount >= deal.maxClaims) {
    return c.json({ error: 'Alle Plätze wurden bereits vergeben.' }, 409);
  }

  await db
    .update(flashDeals)
    .set({ claimedCount: deal.claimedCount + 1 })
    .where(eq(flashDeals.id, id));

  const qrCodeToken = `FLASH-${deal.id}-${randomToken().slice(0, 10).toUpperCase()}`;
  const [booking] = await db
    .insert(bookings)
    .values({
      userId: user.id,
      venueId: deal.venueId,
      type: 'guestlist',
      status: 'paid',
      quantity: 1,
      bookingDate: new Date().toISOString(),
      totalAmountCents: 0,
      platformFeeCents: 0,
      organizerAmountCents: 0,
      qrCodeToken,
      paidAt: new Date().toISOString(),
      notes: `⚡ Flash-Deal: ${deal.title} (${deal.discountLabel})`,
    })
    .returning();

  return c.json({ booking, qrCodeToken }, 201);
});

socialRoutes.delete('/flash-deals/:id', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const [deal] = await db.select().from(flashDeals).where(eq(flashDeals.id, id)).limit(1);
  if (!deal) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, deal.venueId))) return c.json({ error: 'Forbidden' }, 403);
  await db.update(flashDeals).set({ active: false }).where(eq(flashDeals.id, id));
  return c.json({ ok: true });
});
