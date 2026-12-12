import { Hono } from 'hono';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { bookings, events, users, venues } from '../db/schema.js';
import { requireRole, type AppVariables } from '../middleware/auth.js';

export const promoterRoutes = new Hono<{ Variables: AppVariables }>();

promoterRoutes.use('*', requireRole('admin', 'promoter', 'club_owner', 'bar_owner', 'event_manager'));

promoterRoutes.get('/dashboard', async (c) => {
  const user = c.get('user')!;
  const referred = await db
    .select({
      booking: bookings,
      venueName: venues.name,
      eventTitle: events.title,
      guestName: users.name,
    })
    .from(bookings)
    .innerJoin(venues, eq(bookings.venueId, venues.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .leftJoin(events, eq(bookings.eventId, events.id))
    .where(eq(bookings.promoterId, user.id))
    .orderBy(desc(bookings.createdAt));

  const valid = referred.filter(
    (r) => r.booking.status === 'paid' || r.booking.status === 'scanned' || r.booking.status === 'payout_completed'
  );

  return c.json({
    referralCode: user.referralCode,
    stats: {
      referredBookings: valid.length,
      referredGuests: valid.reduce((s, r) => s + (r.booking.guestCount || r.booking.quantity), 0),
      commissionEarnedCents: valid.reduce((s, r) => s + r.booking.promoterCommissionCents, 0),
      generatedRevenueCents: valid.reduce((s, r) => s + r.booking.totalAmountCents, 0),
    },
    referrals: referred.slice(0, 30).map((r) => ({
      id: r.booking.id,
      venueName: r.venueName,
      eventTitle: r.eventTitle,
      guestName: r.guestName,
      type: r.booking.type,
      status: r.booking.status,
      quantity: r.booking.quantity,
      totalAmountCents: r.booking.totalAmountCents,
      commissionCents: r.booking.promoterCommissionCents,
      createdAt: r.booking.createdAt,
    })),
  });
});
