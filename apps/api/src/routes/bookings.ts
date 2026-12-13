import { Hono } from 'hono';
import { desc, eq, sql } from 'drizzle-orm';
import {
  bottleCheckoutSchema,
  calculateRevenueSplit,
  eventCheckoutSchema,
  scanBookingSchema,
  type BookingDTO,
} from '@clubify/shared';
import { db } from '../db/index.js';
import {
  bookings,
  bottlePackages,
  events,
  fraudLogs,
  notifications,
  settings,
  ticketCategories,
  users,
  venues,
} from '../db/schema.js';
import {
  canManageVenue,
  canScanVenue,
  getClientIp,
  requireAuth,
  requireRole,
  type AppVariables,
} from '../middleware/auth.js';
import { randomToken } from '../lib/slug.js';
import { getStripe } from '../lib/stripe.js';
import { logAudit } from '../lib/audit.js';

export const bookingRoutes = new Hono<{ Variables: AppVariables }>();

async function getRevenueSplitPercent(): Promise<number> {
  const [row] = await db.select().from(settings).where(eq(settings.key, 'revenue_split')).limit(1);
  return row ? Number(row.value) || 80 : 80;
}

async function resolvePromoterId(referralCode?: string | null, buyerId?: number): Promise<number | null> {
  if (!referralCode) return null;
  const [p] = await db
    .select()
    .from(users)
    .where(eq(users.referralCode, referralCode.trim().toUpperCase()))
    .limit(1);
  if (!p || p.id === buyerId || p.bannedAt) return null;
  return p.id;
}

export async function hydrateBookings(rows: (typeof bookings.$inferSelect)[]): Promise<BookingDTO[]> {
  if (rows.length === 0) return [];
  const [allVenues, allEvents, allCats, allPkgs, allUsers] = await Promise.all([
    db.select().from(venues),
    db.select().from(events),
    db.select().from(ticketCategories),
    db.select().from(bottlePackages),
    db.select().from(users),
  ]);

  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const eMap = new Map(allEvents.map((e) => [e.id, e]));
  const cMap = new Map(allCats.map((c) => [c.id, c]));
  const pMap = new Map(allPkgs.map((p) => [p.id, p]));
  const uMap = new Map(allUsers.map((u) => [u.id, u]));

  return rows.map((b) => {
    const v = vMap.get(b.venueId);
    const e = b.eventId ? eMap.get(b.eventId) : undefined;
    const cat = b.ticketCategoryId ? cMap.get(b.ticketCategoryId) : undefined;
    const pkg = b.bottlePackageId ? pMap.get(b.bottlePackageId) : undefined;
    const u = uMap.get(b.userId);
    return {
      id: b.id,
      userId: b.userId,
      userName: u?.name,
      userEmail: u?.email,
      venueId: b.venueId,
      venueName: v?.name || 'Unknown Venue',
      venueSlug: v?.slug || '',
      venueAddress: v?.address || '',
      venueCity: v?.city || '',
      eventId: b.eventId,
      eventTitle: e?.title ?? null,
      eventSlug: e?.slug ?? null,
      eventStartTime: e?.startTime ?? null,
      eventCoverImageUrl: e?.coverImageUrl ?? v?.coverImageUrl ?? null,
      ticketCategoryName: cat?.name ?? null,
      bottlePackageName: pkg?.name ?? null,
      type: b.type as BookingDTO['type'],
      status: b.status as BookingDTO['status'],
      quantity: b.quantity,
      guestCount: b.guestCount,
      bookingDate: b.bookingDate,
      totalAmountCents: b.totalAmountCents,
      platformFeeCents: b.platformFeeCents,
      organizerAmountCents: b.organizerAmountCents,
      promoterId: b.promoterId,
      promoterCommissionCents: b.promoterCommissionCents,
      qrCodeToken: b.qrCodeToken,
      paidAt: b.paidAt,
      scannedAt: b.scannedAt,
      refundedAt: b.refundedAt,
      paidOutAt: b.paidOutAt,
      payoutReference: b.payoutReference,
      notes: b.notes,
      createdAt: b.createdAt,
    };
  });
}

bookingRoutes.get('/', requireAuth, async (c) => {
  const user = c.get('user')!;
  const rows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.userId, user.id))
    .orderBy(desc(bookings.createdAt));
  return c.json({ bookings: await hydrateBookings(rows) });
});

bookingRoutes.get(
  '/recent-scans',
  requireRole('admin', 'club_owner', 'bar_owner', 'event_manager', 'bouncer'),
  async (c) => {
    const user = c.get('user')!;
    const allScanned = await db
      .select()
      .from(bookings)
      .where(eq(bookings.status, 'scanned'))
      .orderBy(desc(bookings.scannedAt))
      .limit(50);

    const allowed: (typeof bookings.$inferSelect)[] = [];
    for (const b of allScanned) {
      if (await canScanVenue(user, b.venueId)) allowed.push(b);
    }
    return c.json({ scans: await hydrateBookings(allowed.slice(0, 25)) });
  }
);

bookingRoutes.get('/:id', requireAuth, async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const [b] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!b) return c.json({ error: 'Buchung nicht gefunden.' }, 404);
  if (b.userId !== user.id && user.role !== 'admin' && !(await canManageVenue(user, b.venueId))) {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const [hydrated] = await hydrateBookings([b]);
  return c.json({ booking: hydrated });
});

bookingRoutes.post('/checkout/event/:eventId', requireAuth, async (c) => {
  const user = c.get('user')!;
  const eventId = Number(c.req.param('eventId'));
  const parsed = eventCheckoutSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Bestelldaten.' }, 400);

  const [evt] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!evt || evt.status !== 'published') return c.json({ error: 'Event ist nicht buchbar.' }, 404);

  const [tier] = await db
    .select()
    .from(ticketCategories)
    .where(eq(ticketCategories.id, parsed.data.ticketCategoryId))
    .limit(1);

  if (!tier || tier.eventId !== evt.id || !tier.available) {
    return c.json({ error: 'Ticket-Kategorie nicht verfügbar.' }, 400);
  }

  const remaining = tier.quantity - tier.soldCount;
  if (parsed.data.quantity > remaining) {
    return c.json({ error: `Nur noch ${remaining} Tickets verfügbar.` }, 409);
  }

  const totalAmountCents = tier.priceCents * parsed.data.quantity;
  const splitPercent = await getRevenueSplitPercent();
  const promoterId = await resolvePromoterId(parsed.data.referralCode, user.id);
  const fees = calculateRevenueSplit(totalAmountCents, splitPercent, Boolean(promoterId));

  const [created] = await db
    .insert(bookings)
    .values({
      userId: user.id,
      venueId: evt.venueId,
      eventId: evt.id,
      ticketCategoryId: tier.id,
      promoterId,
      type: 'ticket',
      status: 'pending',
      quantity: parsed.data.quantity,
      totalAmountCents,
      platformFeeCents: fees.platformFeeCents,
      organizerAmountCents: fees.organizerAmountCents,
      promoterCommissionCents: fees.promoterCommissionCents,
      qrCodeToken: randomToken(),
      notes: parsed.data.notes ?? null,
    })
    .returning();

  const stripe = getStripe();
  const appUrl = process.env.APP_URL || 'http://localhost:5173';

  if (totalAmountCents === 0 || !stripe) {
    const now = new Date().toISOString();
    const [paid] = await db
      .update(bookings)
      .set({ status: 'paid', paidAt: now, updatedAt: now })
      .where(eq(bookings.id, created.id))
      .returning();

    await db
      .update(ticketCategories)
      .set({ soldCount: sql`${ticketCategories.soldCount} + ${parsed.data.quantity}` })
      .where(eq(ticketCategories.id, tier.id));

    await db.insert(notifications).values({
      userId: user.id,
      type: 'ticket',
      title: `Ticket bestätigt: ${evt.title}`,
      message: `${parsed.data.quantity}× ${tier.name} — Dein QR-Code liegt bereit.`,
    });

    const [hydrated] = await hydrateBookings([paid]);
    return c.json({ booking: hydrated, checkoutUrl: null }, 201);
  }

  const [venueRow] = await db.select().from(venues).where(eq(venues.id, evt.venueId)).limit(1);
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card', 'eps', 'klarna', 'paypal'],
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: 'eur',
          product_data: { name: `${evt.title} — ${tier.name} (${venueRow?.name || 'Clubify'})` },
          unit_amount: tier.priceCents,
        },
        quantity: parsed.data.quantity,
      },
    ],
    success_url: `${appUrl}/checkout/success/${created.id}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/venues/${venueRow?.slug || ''}/events/${evt.slug}`,
    client_reference_id: String(created.id),
    metadata: { bookingId: String(created.id) },
  });

  await db
    .update(bookings)
    .set({ stripeCheckoutSessionId: session.id })
    .where(eq(bookings.id, created.id));

  const [hydrated] = await hydrateBookings([created]);
  return c.json({ booking: hydrated, checkoutUrl: session.url }, 201);
});

bookingRoutes.post('/checkout/bottle/:packageId', requireAuth, async (c) => {
  const user = c.get('user')!;
  const packageId = Number(c.req.param('packageId'));
  const parsed = bottleCheckoutSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Bitte Wunschdatum und Gästeanzahl angeben.' }, 400);

  const [pkg] = await db.select().from(bottlePackages).where(eq(bottlePackages.id, packageId)).limit(1);
  if (!pkg || !pkg.active) return c.json({ error: 'Package nicht verfügbar.' }, 404);

  const splitPercent = await getRevenueSplitPercent();
  const promoterId = await resolvePromoterId(parsed.data.referralCode, user.id);
  const fees = calculateRevenueSplit(pkg.priceCents, splitPercent, Boolean(promoterId));
  const now = new Date().toISOString();

  const [created] = await db
    .insert(bookings)
    .values({
      userId: user.id,
      venueId: pkg.venueId,
      bottlePackageId: pkg.id,
      promoterId,
      type: parsed.data.type,
      status: 'paid',
      quantity: 1,
      guestCount: Math.min(parsed.data.guestCount, pkg.maxGuests),
      bookingDate: new Date(parsed.data.bookingDate).toISOString(),
      totalAmountCents: pkg.priceCents,
      platformFeeCents: fees.platformFeeCents,
      organizerAmountCents: fees.organizerAmountCents,
      promoterCommissionCents: fees.promoterCommissionCents,
      qrCodeToken: randomToken(),
      paidAt: now,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  const [hydrated] = await hydrateBookings([created]);
  return c.json({ booking: hydrated, checkoutUrl: null }, 201);
});

// Door QR Scanner with Fraud Logging!
bookingRoutes.post(
  '/scan',
  requireRole('admin', 'club_owner', 'bar_owner', 'event_manager', 'bouncer'),
  async (c) => {
    const user = c.get('user')!;
    const ip = getClientIp(c);
    const parsed = scanBookingSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ success: false, message: 'Kein QR-Code übermittelt.' }, 400);

    const [booking] = await db
      .select()
      .from(bookings)
      .where(eq(bookings.qrCodeToken, parsed.data.qrToken))
      .limit(1);

    if (!booking) {
      await db.insert(fraudLogs).values({
        attemptedBy: user.id,
        qrToken: parsed.data.qrToken,
        reason: 'Ungültiger / gefälschter QR-Code',
        ipAddress: ip,
      });
      return c.json({ success: false, message: 'Ungültiger QR-Code – im Fraud-Log vermerkt.' }, 404);
    }

    const allowed = await canScanVenue(user, booking.venueId);
    if (!allowed) {
      return c.json({ success: false, message: 'Keine Einlass-Berechtigung für diese Location.' }, 403);
    }

    if (booking.status === 'scanned') {
      await db.insert(fraudLogs).values({
        bookingId: booking.id,
        attemptedBy: user.id,
        qrToken: booking.qrCodeToken,
        reason: `Doppel-Scan Versuch (bereits eingelöst am ${booking.scannedAt})`,
        ipAddress: ip,
      });
      const [hydrated] = await hydrateBookings([booking]);
      return c.json(
        {
          success: false,
          message: `Ticket wurde bereits eingelöst (${booking.scannedAt ? new Date(booking.scannedAt).toLocaleString('de-AT') : ''}).`,
          booking: hydrated,
        },
        400
      );
    }

    if (booking.status !== 'paid') {
      const [hydrated] = await hydrateBookings([booking]);
      return c.json(
        { success: false, message: `Ticket nicht bezahlt (Status: ${booking.status}).`, booking: hydrated },
        400
      );
    }

    const now = new Date().toISOString();
    const [updated] = await db
      .update(bookings)
      .set({ status: 'scanned', scannedAt: now, scannedByUserId: user.id, updatedAt: now })
      .where(eq(bookings.id, booking.id))
      .returning();

    await logAudit({
      userId: user.id,
      action: 'BOOKING_SCANNED',
      entityType: 'Booking',
      entityId: updated.id,
      changes: { venueId: updated.venueId },
      ipAddress: ip,
    });

    const [hydrated] = await hydrateBookings([updated]);
    return c.json({ success: true, message: 'Einlass gültig! Ticket erfolgreich entwertet.', booking: hydrated });
  }
);

bookingRoutes.post('/:id/refund', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, booking.venueId))) return c.json({ error: 'Forbidden' }, 403);

  const now = new Date().toISOString();
  const [updated] = await db
    .update(bookings)
    .set({ status: 'refunded', refundedAt: now, updatedAt: now })
    .where(eq(bookings.id, id))
    .returning();

  await logAudit({ userId: user.id, action: 'BOOKING_REFUNDED', entityType: 'Booking', entityId: id, ipAddress: getClientIp(c) });
  const [hydrated] = await hydrateBookings([updated]);
  return c.json({ booking: hydrated });
});
