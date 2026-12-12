import { Hono } from 'hono';
import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { bookings, ticketCategories } from '../db/schema.js';
import { getStripe } from '../lib/stripe.js';
import { logAudit } from '../lib/audit.js';
import { getClientIp } from '../middleware/auth.js';

export const webhookRoutes = new Hono();

// Public Stripe Webhook — deliberately NO auth middleware
webhookRoutes.post('/stripe', async (c) => {
  const rawBody = await c.req.text();
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: any;
  if (stripe && webhookSecret) {
    const sig = c.req.header('stripe-signature');
    if (!sig) return c.json({ error: 'Missing stripe-signature' }, 400);
    try {
      event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch (err: any) {
      return c.json({ error: `Webhook signature verification failed: ${err.message}` }, 400);
    }
  } else {
    try {
      event = JSON.parse(rawBody);
    } catch {
      return c.json({ error: 'Invalid JSON payload' }, 400);
    }
  }

  const ip = getClientIp(c);

  if (event?.type === 'checkout.session.completed') {
    const session = event.data?.object || {};
    const bookingId = Number(session.client_reference_id || session.metadata?.bookingId);
    if (bookingId) {
      const [booking] = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      if (booking && booking.status !== 'paid' && booking.status !== 'scanned') {
        const now = new Date().toISOString();
        await db
          .update(bookings)
          .set({
            status: 'paid',
            paidAt: now,
            stripePaymentIntentId: session.payment_intent || null,
            updatedAt: now,
          })
          .where(eq(bookings.id, booking.id));

        if (booking.ticketCategoryId) {
          await db
            .update(ticketCategories)
            .set({ soldCount: sql`${ticketCategories.soldCount} + ${booking.quantity}` })
            .where(eq(ticketCategories.id, booking.ticketCategoryId));
        }

        await logAudit({
          userId: null,
          action: 'STRIPE_CHECKOUT_COMPLETED',
          entityType: 'Booking',
          entityId: booking.id,
          changes: { stripeSessionId: session.id, status: 'paid' },
          ipAddress: ip,
        });
      }
    }
    return c.json({ received: true });
  }

  await logAudit({
    userId: null,
    action: 'STRIPE_WEBHOOK_UNHANDLED',
    entityType: 'StripeWebhook',
    entityId: null,
    changes: { eventType: event?.type || 'unknown' },
    ipAddress: ip,
  });

  return c.json({ received: true });
});
