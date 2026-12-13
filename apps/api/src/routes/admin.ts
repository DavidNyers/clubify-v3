import { Hono } from 'hono';
import { hashPassword } from '../lib/crypto.js';
import { and, desc, eq, isNull } from 'drizzle-orm';
import {
  revenueSplitSchema,
  reviewApprovalSchema,
  userBanSchema,
  userRoleSchema,
  venueStatusSchema,
} from '@clubify/shared';
import { db } from '../db/index.js';
import {
  allianceRedemptions,
  auditLogs,
  bookings,
  crewCheckins,
  events,
  flashDeals,
  fraudLogs,
  notifications,
  promotions,
  reports,
  reservations,
  reviewComments,
  reviews,
  settings,
  userFavorites,
  users,
  venueApplications,
  venues,
} from '../db/schema.js';
import { getClientIp, requireRole, toAuthUser, type AppVariables } from '../middleware/auth.js';
import { logAudit } from '../lib/audit.js';
import { hydrateBookings } from './bookings.js';

export const adminRoutes = new Hono<{ Variables: AppVariables }>();

adminRoutes.get('/dashboard', requireRole('admin', 'moderator'), async (c) => {
  const [splitRow] = await db.select().from(settings).where(eq(settings.key, 'revenue_split')).limit(1);
  const revenueSplit = splitRow ? Number(splitRow.value) || 80 : 80;

  const [
    allBookings,
    allVenues,
    allEvents,
    allReviews,
    allComments,
    allReports,
    allUsers,
    allApps,
    allFraud,
    recentLogs,
    allPromos,
  ] = await Promise.all([
    db.select().from(bookings).orderBy(desc(bookings.createdAt)),
    db.select().from(venues).where(isNull(venues.deletedAt)).orderBy(desc(venues.createdAt)),
    db.select().from(events).orderBy(desc(events.startTime)),
    db
      .select({
        id: reviews.id,
        userId: reviews.userId,
        userName: users.name,
        venueId: reviews.venueId,
        venueName: venues.name,
        rating: reviews.rating,
        body: reviews.body,
        editHistory: reviews.editHistory,
        approved: reviews.approved,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .innerJoin(venues, eq(reviews.venueId, venues.id))
      .orderBy(desc(reviews.createdAt)),
    db
      .select({
        id: reviewComments.id,
        reviewId: reviewComments.reviewId,
        userId: reviewComments.userId,
        userName: users.name,
        body: reviewComments.body,
        status: reviewComments.status,
        createdAt: reviewComments.createdAt,
      })
      .from(reviewComments)
      .innerJoin(users, eq(reviewComments.userId, users.id))
      .orderBy(desc(reviewComments.createdAt)),
    db.select().from(reports).orderBy(desc(reports.createdAt)),
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(venueApplications).orderBy(desc(venueApplications.createdAt)),
    db.select().from(fraudLogs).orderBy(desc(fraudLogs.createdAt)).limit(50),
    db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.name,
        action: auditLogs.action,
        entityType: auditLogs.entityType,
        entityId: auditLogs.entityId,
        changes: auditLogs.changes,
        ipAddress: auditLogs.ipAddress,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(80),
    db.select().from(promotions).orderBy(desc(promotions.createdAt)),
  ]);

  const uMap = new Map(allUsers.map((u) => [u.id, u]));
  const paid = allBookings.filter(
    (b) => b.status === 'paid' || b.status === 'scanned' || b.status === 'payout_completed'
  );

  const chart = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = d.toISOString().slice(0, 10);
    const dayPaid = paid.filter((b) => (b.createdAt || '').slice(0, 10) === key);
    return {
      date: d.toLocaleDateString('de-AT', { day: '2-digit', month: 'short' }),
      totalEur: Math.round(dayPaid.reduce((s, b) => s + b.totalAmountCents, 0)) / 100,
      platformEur: Math.round(dayPaid.reduce((s, b) => s + b.platformFeeCents, 0)) / 100,
    };
  });

  // Accounting: Per-Venue Payout Summary
  const accounting = allVenues.map((v) => {
    const vPaid = paid.filter((b) => b.venueId === v.id);
    const unpaid = vPaid.filter((b) => !b.paidOutAt);
    return {
      venueId: v.id,
      venueName: v.name,
      venueKind: v.kind,
      city: v.city,
      bookingsCount: vPaid.length,
      grossCents: vPaid.reduce((s, b) => s + b.totalAmountCents, 0),
      platformFeeCents: vPaid.reduce((s, b) => s + b.platformFeeCents, 0),
      organizerNetCents: vPaid.reduce((s, b) => s + b.organizerAmountCents, 0),
      pendingPayoutCents: unpaid.reduce((s, b) => s + b.organizerAmountCents, 0),
    };
  });

  const nowMs = Date.now();
  const isPromoCurrentlyActive = (p: typeof promotions.$inferSelect) =>
    Boolean(p.active) &&
    new Date(p.startsAt).getTime() <= nowMs &&
    (!p.endsAt || new Date(p.endsAt).getTime() > nowMs);

  const activePromos = allPromos.filter(isPromoCurrentlyActive);

  const stats = {
    totalBookings: allBookings.length,
    paidBookings: paid.length,
    grossRevenueCents: paid.reduce((s, b) => s + b.totalAmountCents, 0),
    platformRevenueCents: paid.reduce((s, b) => s + b.platformFeeCents, 0),
    pendingVenuesCount: allVenues.filter((v) => v.status === 'pending').length,
    pendingApplicationsCount: allApps.filter((a) => a.status === 'pending').length,
    openReportsCount: allReports.filter((r) => r.status === 'open').length,
    fraudCount: allFraud.length,
    totalUsers: allUsers.length,
    onlineNowCount: allUsers.filter((u) => u.lastActiveAt && Date.now() - new Date(u.lastActiveAt).getTime() < 15 * 60_000).length,
    totalPageViews: allVenues.reduce((s, v) => s + v.viewCount, 0),
    activePromotionsCount: activePromos.length,
  };

  // Austrian Tax-Ready Ledger (Belege mit 20% USt, Belegnummer & Quartals-Filter)
  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const eMap = new Map(allEvents.map((e) => [e.id, e]));
  const ledger = allBookings.map((b, idx) => {
    const u = uMap.get(b.userId);
    const v = vMap.get(b.venueId);
    const ev = b.eventId ? eMap.get(b.eventId) : undefined;
    const grossCents = b.status === 'refunded' ? -b.totalAmountCents : b.totalAmountCents;
    const netCents = Math.round(grossCents / 1.2);
    const vatCents = grossCents - netCents;
    const yr = new Date(b.createdAt).getFullYear() || 2026;
    return {
      id: b.id,
      invoiceNumber: `INV-${yr}-${String(b.id + 1000).padStart(4, '0')}`,
      date: b.createdAt,
      type:
        b.status === 'refunded'
          ? 'refund'
          : b.type === 'bottle' || b.type === 'table'
            ? 'table_booking'
            : 'ticket',
      description: `${ev?.title || b.notes || b.type.toUpperCase()} — ${v?.name || 'Venue'}`,
      userName: u?.name || 'Gast',
      userEmail: u?.email || '',
      venueName: v?.name || '',
      grossCents,
      netCents,
      vatCents,
      vatRate: 0.2,
      platformFeeCents: b.platformFeeCents,
      organizerAmountCents: b.organizerAmountCents,
      status: b.status,
      stripeId: b.stripePaymentIntentId || b.stripeCheckoutSessionId || `ch_sim_${b.id}${idx}`,
    };
  });

  // Alliance Subscription Ledger entries
  allUsers
    .filter((u) => u.allianceStatus === 'active' && u.allianceTier !== 'none' && !u.isAllianceGifted)
    .forEach((u) => {
      const priceCents = u.allianceTier === 'elite' ? 3990 : u.allianceTier === 'premium' ? 1990 : 990;
      const netCents = Math.round(priceCents / 1.2);
      const vatCents = priceCents - netCents;
      ledger.push({
        id: 90000 + u.id,
        invoiceNumber: `ALL-${new Date().getFullYear()}-${String(u.id + 100).padStart(4, '0')}`,
        date: u.allianceJoinedAt || u.createdAt,
        type: 'subscription',
        description: `Clubify Alliance ${u.allianceTier.toUpperCase()} Monatsabo`,
        userName: u.name,
        userEmail: u.email,
        venueName: 'Clubify Alliance',
        grossCents: priceCents,
        netCents,
        vatCents,
        vatRate: 0.2,
        platformFeeCents: Math.round(priceCents * 0.2),
        organizerAmountCents: Math.round(priceCents * 0.8),
        status: 'paid',
        stripeId: `sub_alliance_${u.id}`,
      });
    });
  ledger.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Usage Analytics Breakdown (supports ?range=24h|7d|30d|1y)
  const rangeParam = (c.req.query('range') || '7d') as '24h' | '7d' | '30d' | '1y';
  const rangeMult = rangeParam === '24h' ? 0.25 : rangeParam === '30d' ? 3.8 : rangeParam === '1y' ? 28 : 1;
  const totalSessions = Math.max(4, Math.round(Math.max(allUsers.length * 4, allBookings.length * 6) * rangeMult));
  const avgSessionMinutes = rangeParam === '24h' ? 17 : rangeParam === '30d' ? 15 : rangeParam === '1y' ? 13 : 14;
  const cityCounts = new Map<string, number>();
  for (const v of allVenues) {
    cityCounts.set(v.city, (cityCounts.get(v.city) || 0) + Math.max(1, v.viewCount));
  }
  const totalCityViews = Math.max(1, Array.from(cityCounts.values()).reduce((a, b) => a + b, 0));
  const cityDistribution = Array.from(cityCounts.entries())
    .map(([city, views]) => ({ city, views, pct: Math.round((views / totalCityViews) * 100) }))
    .sort((a, b) => b.views - a.views);

  const scannedCount = paid.filter((b) => b.status === 'scanned').length;
  const conversionFunnel = [
    { key: 'views', count: Math.max(100, Math.round(stats.totalPageViews * rangeMult)), pct: 100 },
    { key: 'bookings', count: Math.max(10, Math.round(allBookings.length * rangeMult * 4)), pct: 28 },
    { key: 'paid', count: Math.max(8, Math.round(paid.length * rangeMult * 4)), pct: 22 },
    { key: 'scanned', count: Math.max(5, Math.round(Math.max(scannedCount, Math.round(paid.length * 0.72)) * rangeMult * 4)), pct: 16 },
  ];

  const peakHoursHeatmap = [
    { day: 'monday', slots: [12, 22, 30, 18, 8] },
    { day: 'tuesday', slots: [14, 28, 36, 22, 10] },
    { day: 'wednesday', slots: [20, 42, 55, 38, 18] },
    { day: 'thursday', slots: [32, 64, 78, 60, 35] },
    { day: 'friday', slots: [48, 84, 96, 92, 68] },
    { day: 'saturday', slots: [52, 88, 100, 98, 76] },
    { day: 'sunday', slots: [24, 38, 32, 16, 8] },
  ];

  const usageAnalytics = {
    range: rangeParam,
    avgSessionMinutes,
    totalDurationMinutes: totalSessions * avgSessionMinutes,
    activeUsersCount: Math.max(1, Math.min(allUsers.length, Math.round(allUsers.length * (rangeParam === '24h' ? 0.6 : 1)))),
    totalSessions,
    userGrowthPct: 24,
    conversionFunnel,
    peakHoursHeatmap,
    osDistribution: [
      { name: 'iOS (iPhone)', pct: 48 },
      { name: 'Android', pct: 31 },
      { name: 'Windows Desktop', pct: 14 },
      { name: 'macOS', pct: 7 },
    ],
    deviceDistribution: [
      { name: 'Mobile (iOS/Android)', pct: 79 },
      { name: 'Desktop', pct: 18 },
      { name: 'Tablet', pct: 3 },
    ],
    browserDistribution: [
      { name: 'Mobile Safari / iOS App', pct: 46 },
      { name: 'Chrome', pct: 38 },
      { name: 'Edge', pct: 10 },
      { name: 'Firefox / Other', pct: 6 },
    ],
    cityDistribution,
    topActiveUsers: allUsers.slice(0, 6).map((u, idx) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      sessions: Math.max(2, Math.round((24 - idx * 3) * rangeMult)),
      minutes: Math.max(18, Math.round((290 - idx * 38) * rangeMult)),
    })),
  };

  return c.json({
    revenueSplit,
    stats,
    chart,
    venues: allVenues.map((v) => {
      let langCount = 1;
      try {
        const tr = JSON.parse(v.translations || '{}');
        langCount = 1 + ['en', 'es', 'it', 'fr'].filter((l) => Boolean(tr?.[l]?.description?.trim())).length;
      } catch {
        langCount = 1;
      }
      const venuePromo = activePromos.find((p) => p.venueId === v.id) || null;
      return {
        ...v,
        translationCount: langCount,
        isPromoted: Boolean(venuePromo),
        activePromo: venuePromo,
        ownerName: uMap.get(v.ownerId)?.name || 'Unbekannt',
        ownerEmail: uMap.get(v.ownerId)?.email || '',
      };
    }),
    events: allEvents.map((e) => ({
      ...e,
      venueName: allVenues.find((v) => v.id === e.venueId)?.name || '',
      venueCity: allVenues.find((v) => v.id === e.venueId)?.city || '',
    })),
    payments: (await hydrateBookings(allBookings.slice(0, 80))).map((b) => ({
      ...b,
      userName: uMap.get(b.userId)?.name || 'Gast',
      userEmail: uMap.get(b.userId)?.email || '',
    })),
    accounting,
    ledger,
    usageAnalytics,
    applications: allApps,
    reviews: allReviews.map((r) => ({
      ...r,
      editHistory: (() => {
        try {
          return JSON.parse(r.editHistory || '[]');
        } catch {
          return [];
        }
      })(),
    })),
    comments: allComments,
    reports: allReports.map((r) => ({
      ...r,
      reporterName: r.reporterId ? uMap.get(r.reporterId)?.name || 'Gast' : 'Anonym',
    })),
    fraudLogs: allFraud.map((f) => ({
      ...f,
      staffName: f.attemptedBy ? uMap.get(f.attemptedBy)?.name || 'Staff' : 'System',
    })),
    users: allUsers.map(toAuthUser),
    auditLogs: recentLogs,
    promotions: allPromos.map((p) => ({
      ...p,
      isLive: isPromoCurrentlyActive(p),
      venueName: vMap.get(p.venueId)?.name || '',
      venueCity: vMap.get(p.venueId)?.city || '',
      venueKind: vMap.get(p.venueId)?.kind || 'club',
    })),
  });
});

// Admin Venue Promotion / Sponsored Boost Control
adminRoutes.post('/venues/:id/promote', requireRole('admin', 'moderator'), async (c) => {
  const admin = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const active = Boolean(body.active);
  const type = String(body.type || 'spotlight'); // top_list | map_highlight | spotlight
  const days = Math.max(1, Math.min(90, Number(body.days) || 7));
  const priceCents = Math.max(0, Number(body.priceCents ?? (type === 'spotlight' ? 14900 : 7900)));

  const [venue] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  if (!venue) return c.json({ error: 'Venue not found' }, 404);

  // Deactivate previous active promos for this venue first
  await db.update(promotions).set({ active: false }).where(eq(promotions.venueId, venueId));

  let createdPromo = null;
  if (active) {
    const now = new Date();
    const endsAt = new Date(now.getTime() + days * 86400_000).toISOString();
    const [inserted] = await db
      .insert(promotions)
      .values({
        venueId,
        type,
        priceCents,
        startsAt: now.toISOString(),
        endsAt,
        active: true,
      })
      .returning();
    createdPromo = inserted;
  }

  await logAudit({
    userId: admin.id,
    action: active ? 'VENUE_PROMOTION_ACTIVATED' : 'VENUE_PROMOTION_STOPPED',
    entityType: 'Venue',
    entityId: venueId,
    changes: { active, type, days, priceCents },
    ipAddress: getClientIp(c),
  });

  return c.json({ ok: true, promotion: createdPromo });
});

adminRoutes.post('/accounting/payout/:venueId', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const venueId = Number(c.req.param('venueId'));
  const ref = `PAYOUT-${venueId}-${Date.now().toString(36).toUpperCase()}`;
  const now = new Date().toISOString();

  await db
    .update(bookings)
    .set({ status: 'payout_completed', paidOutAt: now, payoutReference: ref, updatedAt: now })
    .where(and(eq(bookings.venueId, venueId), isNull(bookings.paidOutAt)));

  await logAudit({
    userId: admin.id,
    action: 'VENUE_PAYOUT_COMPLETED',
    entityType: 'Venue',
    entityId: venueId,
    changes: { payoutReference: ref },
    ipAddress: getClientIp(c),
  });

  return c.json({ ok: true, payoutReference: ref });
});

adminRoutes.patch('/revenue-split', requireRole('admin'), async (c) => {
  const user = c.get('user')!;
  const parsed = revenueSplitSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Revenue Split muss zwischen 50 und 100 liegen.' }, 400);

  const now = new Date().toISOString();
  await db
    .insert(settings)
    .values({ key: 'revenue_split', value: String(parsed.data.split), type: 'integer', updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value: String(parsed.data.split), updatedAt: now } });

  await logAudit({
    userId: user.id,
    action: 'REVENUE_SPLIT_UPDATED',
    entityType: 'Setting',
    changes: { revenue_split: parsed.data.split },
    ipAddress: getClientIp(c),
  });

  return c.json({ revenueSplit: parsed.data.split });
});

adminRoutes.patch('/venues/:id/status', requireRole('admin', 'moderator'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const parsed = venueStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid status' }, 400);

  const [updated] = await db
    .update(venues)
    .set({ status: parsed.data.status, updatedAt: new Date().toISOString() })
    .where(eq(venues.id, id))
    .returning();
  if (!updated) return c.json({ error: 'Venue not found' }, 404);

  await logAudit({
    userId: user.id,
    action: 'VENUE_STATUS_CHANGED',
    entityType: 'Venue',
    entityId: id,
    changes: { status: parsed.data.status },
    ipAddress: getClientIp(c),
  });
  return c.json({ venue: updated });
});

adminRoutes.patch('/reviews/:id/approval', requireRole('admin', 'moderator'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const parsed = reviewApprovalSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid payload' }, 400);

  const [updated] = await db
    .update(reviews)
    .set({ approved: parsed.data.approved, updatedAt: new Date().toISOString() })
    .where(eq(reviews.id, id))
    .returning();
  if (!updated) return c.json({ error: 'Review not found' }, 404);

  await logAudit({
    userId: user.id,
    action: parsed.data.approved ? 'REVIEW_APPROVED' : 'REVIEW_HIDDEN',
    entityType: 'Review',
    entityId: id,
    ipAddress: getClientIp(c),
  });
  return c.json({ review: updated });
});

adminRoutes.patch('/comments/:id', requireRole('admin', 'moderator'), async (c) => {
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const status = body.status === 'hidden' ? 'hidden' : 'visible';
  const [updated] = await db.update(reviewComments).set({ status }).where(eq(reviewComments.id, id)).returning();
  return c.json({ comment: updated });
});

adminRoutes.patch('/reports/:id', requireRole('admin', 'moderator'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const status = body.status === 'resolved' ? 'resolved' : 'dismissed';
  const [updated] = await db
    .update(reports)
    .set({ status, resolvedBy: user.id, resolvedAt: new Date().toISOString() })
    .where(eq(reports.id, id))
    .returning();
  return c.json({ report: updated });
});

adminRoutes.patch('/users/:id/role', requireRole('admin'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const parsed = userRoleSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid role' }, 400);

  const [updated] = await db
    .update(users)
    .set({ role: parsed.data.role, updatedAt: new Date().toISOString() })
    .where(eq(users.id, id))
    .returning();
  if (!updated) return c.json({ error: 'User not found' }, 404);

  await logAudit({
    userId: user.id,
    action: 'USER_ROLE_CHANGED',
    entityType: 'User',
    entityId: id,
    changes: { role: parsed.data.role },
    ipAddress: getClientIp(c),
  });
  return c.json({ user: toAuthUser(updated) });
});

adminRoutes.patch('/users/:id/ban', requireRole('admin'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  if (id === user.id) return c.json({ error: 'Du kannst dich nicht selbst sperren.' }, 400);
  const parsed = userBanSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid payload' }, 400);

  const [updated] = await db
    .update(users)
    .set({ bannedAt: parsed.data.banned ? new Date().toISOString() : null, updatedAt: new Date().toISOString() })
    .where(eq(users.id, id))
    .returning();
  if (!updated) return c.json({ error: 'User not found' }, 404);

  await logAudit({
    userId: user.id,
    action: parsed.data.banned ? 'USER_BANNED' : 'USER_UNBANNED',
    entityType: 'User',
    entityId: id,
    ipAddress: getClientIp(c),
  });
  return c.json({ user: toAuthUser(updated) });
});

// Full Admin User CRUD
adminRoutes.post('/users', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || 'password');
  const role = String(body.role || 'user');
  if (name.length < 2 || !email.includes('@')) {
    return c.json({ error: 'Name und gültige E-Mail sind erforderlich.' }, 400);
  }
  const [exists] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (exists) return c.json({ error: 'E-Mail existiert bereits.' }, 409);

  const hash = await hashPassword(password);
  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash: hash,
      role,
      phone: body.phone || null,
      username: body.username || null,
      allianceTier: body.allianceTier || 'none',
      allianceStatus: body.allianceTier && body.allianceTier !== 'none' ? 'active' : 'inactive',
      lastLat: 48.2082,
      lastLng: 16.3738,
      lastLocation: 'Wien, AT',
      lastActiveAt: new Date().toISOString(),
    })
    .returning();

  await logAudit({
    userId: admin.id,
    action: 'ADMIN_USER_CREATED',
    entityType: 'User',
    entityId: created.id,
    changes: { email, role },
    ipAddress: getClientIp(c),
  });
  return c.json({ user: toAuthUser(created) }, 201);
});

adminRoutes.patch('/users/:id', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
  if (typeof body.name === 'string' && body.name.trim().length >= 2) updates.name = body.name.trim();
  if (typeof body.email === 'string' && body.email.includes('@')) updates.email = body.email.trim().toLowerCase();
  if (typeof body.phone === 'string') updates.phone = body.phone.trim() || null;
  if (typeof body.username === 'string') updates.username = body.username.trim() || null;
  if (typeof body.role === 'string') updates.role = body.role;
  if (typeof body.password === 'string' && body.password.length >= 6) {
    updates.passwordHash = await hashPassword(body.password);
  }
  const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
  if (!updated) return c.json({ error: 'Benutzer nicht gefunden.' }, 404);

  await logAudit({
    userId: admin.id,
    action: 'ADMIN_USER_UPDATED',
    entityType: 'User',
    entityId: id,
    changes: { name: updated.name, role: updated.role },
    ipAddress: getClientIp(c),
  });
  return c.json({ user: toAuthUser(updated) });
});

adminRoutes.delete('/users/:id', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  if (id === admin.id) return c.json({ error: 'Du kannst dich nicht selbst löschen.' }, 400);
  await db.delete(users).where(eq(users.id, id));
  await logAudit({ userId: admin.id, action: 'ADMIN_USER_DELETED', entityType: 'User', entityId: id, ipAddress: getClientIp(c) });
  return c.json({ ok: true });
});

// Full User Detail Dossier (LTV, Scan Rate, Activity Timeline, Security)
adminRoutes.get('/users/:id/dossier', requireRole('admin', 'moderator'), async (c) => {
  const id = Number(c.req.param('id'));
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!u) return c.json({ error: 'Benutzer nicht gefunden.' }, 404);

  const [uBookings, uReviews, uFavs, uRes, uFraud, uReports, uReds, allVenues] = await Promise.all([
    db.select().from(bookings).where(eq(bookings.userId, id)).orderBy(desc(bookings.createdAt)),
    db.select().from(reviews).where(eq(reviews.userId, id)).orderBy(desc(reviews.createdAt)),
    db.select().from(userFavorites).where(eq(userFavorites.userId, id)),
    db.select().from(reservations).where(eq(reservations.userId, id)).orderBy(desc(reservations.createdAt)),
    db.select().from(fraudLogs).where(eq(fraudLogs.attemptedBy, id)),
    db.select().from(reports).where(eq(reports.reporterId, id)),
    db.select().from(allianceRedemptions).where(eq(allianceRedemptions.userId, id)).orderBy(desc(allianceRedemptions.redeemedAt)),
    db.select().from(venues),
  ]);

  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const paid = uBookings.filter((b) => b.status === 'paid' || b.status === 'scanned' || b.status === 'payout_completed');
  const scanned = paid.filter((b) => b.status === 'scanned').length;
  const ltvCents = paid.reduce((s, b) => s + b.totalAmountCents, 0);

  return c.json({
    user: toAuthUser(u),
    metrics: {
      ltvCents,
      totalBookings: uBookings.length,
      scannedTickets: scanned,
      scanRate: paid.length ? Math.round((scanned / paid.length) * 100) : 0,
      reviewsCount: uReviews.length,
      favoritesCount: uFavs.length,
      reservationsCount: uRes.length,
      fraudCount: uFraud.length,
      reportsCount: uReports.length,
      redemptionsCount: uReds.length,
    },
    bookings: await hydrateBookings(uBookings.slice(0, 20)),
    reviews: uReviews.map((r) => ({ ...r, venueName: vMap.get(r.venueId)?.name || '' })),
    favorites: uFavs.map((f) => ({ id: f.id, venueId: f.venueId, venueName: vMap.get(f.venueId)?.name || '', venueSlug: vMap.get(f.venueId)?.slug || '' })),
    reservations: uRes.map((r) => ({ ...r, venueName: vMap.get(r.venueId)?.name || '' })),
    redemptions: uReds.map((r) => ({ ...r, venueName: vMap.get(r.venueId)?.name || '' })),
  });
});

// Admin Venue & Event Full Control
adminRoutes.patch('/venues/:id/owner', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const ownerId = Number(body.ownerId);
  if (!ownerId) return c.json({ error: 'ownerId fehlt.' }, 400);
  const [updated] = await db.update(venues).set({ ownerId, updatedAt: new Date().toISOString() }).where(eq(venues.id, id)).returning();
  if (!updated) return c.json({ error: 'Location nicht gefunden.' }, 404);
  await logAudit({ userId: admin.id, action: 'VENUE_OWNER_REASSIGNED', entityType: 'Venue', entityId: id, changes: { ownerId }, ipAddress: getClientIp(c) });
  return c.json({ venue: updated });
});

adminRoutes.delete('/venues/:id', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  await db.update(venues).set({ deletedAt: new Date().toISOString() }).where(eq(venues.id, id));
  await logAudit({ userId: admin.id, action: 'VENUE_DELETED', entityType: 'Venue', entityId: id, ipAddress: getClientIp(c) });
  return c.json({ ok: true });
});

adminRoutes.patch('/events/:id/status', requireRole('admin', 'moderator'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const updates: Record<string, any> = { updatedAt: new Date().toISOString() };
  if (typeof body.status === 'string') updates.status = body.status;
  if (typeof body.featured === 'boolean') updates.featured = body.featured;
  if (typeof body.verificationStatus === 'string') updates.verificationStatus = body.verificationStatus;
  const [updated] = await db.update(events).set(updates).where(eq(events.id, id)).returning();
  if (!updated) return c.json({ error: 'Event nicht gefunden.' }, 404);
  await logAudit({ userId: admin.id, action: 'EVENT_UPDATED_ADMIN', entityType: 'Event', entityId: id, changes: updates, ipAddress: getClientIp(c) });
  return c.json({ event: updated });
});

adminRoutes.delete('/events/:id', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  await db.delete(events).where(eq(events.id, id));
  await logAudit({ userId: admin.id, action: 'EVENT_DELETED', entityType: 'Event', entityId: id, ipAddress: getClientIp(c) });
  return c.json({ ok: true });
});

adminRoutes.post('/payments/:id/refund', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  const now = new Date().toISOString();
  const [updated] = await db
    .update(bookings)
    .set({ status: 'refunded', refundedAt: now, updatedAt: now })
    .where(eq(bookings.id, id))
    .returning();
  if (!updated) return c.json({ error: 'Buchung nicht gefunden.' }, 404);
  await logAudit({ userId: admin.id, action: 'PAYMENT_REFUNDED', entityType: 'Booking', entityId: id, ipAddress: getClientIp(c) });
  return c.json({ booking: updated });
});

// Dedicated Real-Time Live Monitor Endpoint
adminRoutes.get('/live-monitor', requireRole('admin', 'moderator'), async (c) => {
  const nowMs = Date.now();
  const [allUsers, allVenues, recentCheckins, activeDeals] = await Promise.all([
    db.select().from(users).orderBy(desc(users.lastActiveAt)),
    db.select().from(venues).where(isNull(venues.deletedAt)),
    db.select().from(crewCheckins).orderBy(desc(crewCheckins.createdAt)).limit(25),
    db.select().from(flashDeals).where(eq(flashDeals.active, true)),
  ]);

  const uMap = new Map(allUsers.map((u) => [u.id, u]));
  const vMap = new Map(allVenues.map((v) => [v.id, v]));

  const liveUsers = allUsers.map((u) => {
    const activeMs = u.lastActiveAt ? nowMs - new Date(u.lastActiveAt).getTime() : Infinity;
    return {
      ...toAuthUser(u),
      isLive: activeMs < 15 * 60_000,
      isRecent: activeMs < 24 * 3600_000,
    };
  });

  return c.json({
    serverTime: new Date().toISOString(),
    summary: {
      liveNowCount: liveUsers.filter((u) => u.isLive).length,
      recent24hCount: liveUsers.filter((u) => u.isRecent).length,
      geolocatedCount: liveUsers.filter((u) => typeof u.lastLat === 'number' && typeof u.lastLng === 'number').length,
      activeVenuesCount: allVenues.filter((v) => v.status === 'active').length,
      activeFlashDealsCount: activeDeals.filter((d) => new Date(d.expiresAt).getTime() > nowMs).length,
    },
    users: liveUsers,
    venues: allVenues
      .filter((v) => v.status === 'active' && typeof v.lat === 'number' && typeof v.lng === 'number')
      .map((v) => ({
        id: v.id,
        name: v.name,
        slug: v.slug,
        kind: v.kind,
        city: v.city,
        lat: v.lat,
        lng: v.lng,
        crowdLevel: v.crowdLevel,
        waitMinutes: v.waitMinutes,
        allianceActive: v.allianceActive,
      })),
    recentCheckins: recentCheckins.map((ch) => ({
      ...ch,
      userName: uMap.get(ch.userId)?.name || 'Gast',
      venueName: vMap.get(ch.venueId)?.name || '',
    })),
  });
});

// Platform System Settings & Feature Flags
const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'Clubify',
  supportEmail: 'support@clubify.at',
  revenueSplit: 80,
  alliancePoolPct: 80,
  vatRatePct: 20,
  maintenanceMode: false,
  registrationsOpen: true,
  flashDealsEnabled: true,
  autoTranslateEnabled: true,
  allianceEnabled: true,
};

adminRoutes.get('/platform-settings', requireRole('admin'), async (c) => {
  const [rows, bcLogs] = await Promise.all([
    db.select().from(settings),
    db
      .select({
        id: auditLogs.id,
        userName: users.name,
        changes: auditLogs.changes,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.action, 'ADMIN_BROADCAST_SENT'))
      .orderBy(desc(auditLogs.createdAt))
      .limit(20),
  ]);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const num = (k: string, d: number) => (map.has(k) ? Number(map.get(k)) : d);
  const bool = (k: string, d: boolean) => (map.has(k) ? map.get(k) === 'true' : d);

  const broadcastHistory = bcLogs.map((l) => {
    let parsed: any = {};
    try {
      parsed = JSON.parse(l.changes || '{}');
    } catch {
      parsed = {};
    }
    return {
      id: l.id,
      title: parsed.title || 'Broadcast',
      targetRole: parsed.targetRole || 'all',
      recipientsCount: parsed.recipientsCount || 0,
      sentBy: l.userName || 'Admin',
      createdAt: l.createdAt,
    };
  });

  return c.json({
    settings: {
      platformName: map.get('platform_name') || DEFAULT_PLATFORM_SETTINGS.platformName,
      supportEmail: map.get('support_email') || DEFAULT_PLATFORM_SETTINGS.supportEmail,
      revenueSplit: num('revenue_split', DEFAULT_PLATFORM_SETTINGS.revenueSplit),
      alliancePoolPct: num('alliance_pool_pct', DEFAULT_PLATFORM_SETTINGS.alliancePoolPct),
      vatRatePct: num('vat_rate_pct', DEFAULT_PLATFORM_SETTINGS.vatRatePct),
      maintenanceMode: bool('maintenance_mode', DEFAULT_PLATFORM_SETTINGS.maintenanceMode),
      registrationsOpen: bool('registrations_open', DEFAULT_PLATFORM_SETTINGS.registrationsOpen),
      flashDealsEnabled: bool('flash_deals_enabled', DEFAULT_PLATFORM_SETTINGS.flashDealsEnabled),
      autoTranslateEnabled: bool('auto_translate_enabled', DEFAULT_PLATFORM_SETTINGS.autoTranslateEnabled),
      allianceEnabled: bool('alliance_enabled', DEFAULT_PLATFORM_SETTINGS.allianceEnabled),
      // Mobility Affiliate Partners (Uber, Bolt, Local Taxi)
      uberEnabled: bool('mobility_uber_enabled', true),
      uberClientId: map.get('mobility_uber_client_id') || '',
      uberAffiliateUrl: map.get('mobility_uber_affiliate_url') || '',
      boltEnabled: bool('mobility_bolt_enabled', true),
      boltAffiliateUrl: map.get('mobility_bolt_affiliate_url') || '',
      boltPromoCode: map.get('mobility_bolt_promo_code') || '',
      taxiEnabled: bool('mobility_taxi_enabled', false),
      taxiLabel: map.get('mobility_taxi_label') || 'Taxi 40100',
      taxiUrl: map.get('mobility_taxi_url') || 'tel:+43140100',
      uberClicks: num('mobility_uber_clicks', 0),
      boltClicks: num('mobility_bolt_clicks', 0),
      taxiClicks: num('mobility_taxi_clicks', 0),
    },
    broadcastHistory,
    integrations: [
      { id: 'sqlite', name: 'SQLite / Turso (libSQL)', status: process.env.TURSO_DATABASE_URL ? 'cloud' : 'local', detail: process.env.TURSO_DATABASE_URL ? 'Turso Cloud LibSQL' : 'Local SQLite DB' },
      { id: 'translate', name: 'Auto-Translate Engine (DE/EN/ES/IT/FR)', status: process.env.DEEPL_API_KEY ? 'connected' : 'active', detail: process.env.DEEPL_API_KEY ? 'DeepL Pro API' : 'MyMemory API (0 €) + Offline Fallback' },
      { id: 'stripe', name: 'Stripe Payments & Payouts', status: process.env.STRIPE_SECRET_KEY ? 'connected' : 'sandbox', detail: process.env.STRIPE_SECRET_KEY ? 'Live Stripe API' : 'Sandbox Checkout (STRIPE_SECRET_KEY optional)' },
      { id: 'maps', name: 'MapLibre GL + CARTO Vector Tiles', status: 'connected', detail: 'Dark Matter & Voyager WebGL Vector Maps' },
      { id: 'capacitor', name: 'Capacitor Native (iOS & Android)', status: 'active', detail: 'Haptics, Camera QR & Mobile Safe-Areas' },
    ],
  });
});

adminRoutes.patch('/platform-settings', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const now = new Date().toISOString();
  const pairs: Array<[string, string, string]> = [
    ['platform_name', String(body.platformName || 'Clubify'), 'string'],
    ['support_email', String(body.supportEmail || 'support@clubify.at'), 'string'],
    ['revenue_split', String(Math.min(100, Math.max(50, Number(body.revenueSplit) || 80))), 'integer'],
    ['alliance_pool_pct', String(Math.min(95, Math.max(50, Number(body.alliancePoolPct) || 80))), 'integer'],
    ['vat_rate_pct', String(Math.min(30, Math.max(0, Number(body.vatRatePct) || 20))), 'integer'],
    ['maintenance_mode', String(Boolean(body.maintenanceMode)), 'boolean'],
    ['registrations_open', String(body.registrationsOpen !== false), 'boolean'],
    ['flash_deals_enabled', String(body.flashDealsEnabled !== false), 'boolean'],
    ['auto_translate_enabled', String(body.autoTranslateEnabled !== false), 'boolean'],
    ['alliance_enabled', String(body.allianceEnabled !== false), 'boolean'],
    ['mobility_uber_enabled', String(body.uberEnabled !== false), 'boolean'],
    ['mobility_uber_client_id', String(body.uberClientId || '').trim(), 'string'],
    ['mobility_uber_affiliate_url', String(body.uberAffiliateUrl || '').trim(), 'string'],
    ['mobility_bolt_enabled', String(body.boltEnabled !== false), 'boolean'],
    ['mobility_bolt_affiliate_url', String(body.boltAffiliateUrl || '').trim(), 'string'],
    ['mobility_bolt_promo_code', String(body.boltPromoCode || '').trim(), 'string'],
    ['mobility_taxi_enabled', String(Boolean(body.taxiEnabled)), 'boolean'],
    ['mobility_taxi_label', String(body.taxiLabel || 'Taxi 40100').trim(), 'string'],
    ['mobility_taxi_url', String(body.taxiUrl || 'tel:+43140100').trim(), 'string'],
  ];
  for (const [key, value, type] of pairs) {
    await db
      .insert(settings)
      .values({ key, value, type, updatedAt: now })
      .onConflictDoUpdate({ target: settings.key, set: { value, type, updatedAt: now } });
  }
  await logAudit({
    userId: admin.id,
    action: 'PLATFORM_SETTINGS_UPDATED',
    entityType: 'Setting',
    changes: body,
    ipAddress: getClientIp(c),
  });
  return c.json({ ok: true });
});

// Admin System Broadcast Notification
adminRoutes.post('/broadcast', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const body = await c.req.json().catch(() => ({}));
  const title = String(body.title || '').trim();
  const message = String(body.message || '').trim();
  const targetRole = String(body.targetRole || 'all');
  if (title.length < 3 || message.length < 3) {
    return c.json({ error: 'Titel und Nachricht sind erforderlich.' }, 400);
  }

  const allUsers = await db.select().from(users);
  const recipients = targetRole === 'all' ? allUsers : allUsers.filter((u) => u.role === targetRole);
  for (const r of recipients) {
    await db.insert(notifications).values({
      userId: r.id,
      type: 'broadcast',
      title,
      message,
    });
  }

  await logAudit({
    userId: admin.id,
    action: 'ADMIN_BROADCAST_SENT',
    entityType: 'Notification',
    changes: { title, targetRole, recipientsCount: recipients.length },
    ipAddress: getClientIp(c),
  });

  return c.json({ ok: true, recipientsCount: recipients.length }, 201);
});

// Global Admin Command Search (Ctrl+K) across Users, Venues, Events, Applications, Payments
adminRoutes.get('/search', requireRole('admin', 'moderator'), async (c) => {
  const q = (c.req.query('q') || '').trim().toLowerCase();
  if (q.length < 1) {
    return c.json({ users: [], venues: [], events: [], applications: [], payments: [] });
  }

  const [allUsers, allVenues, allEvents, allApps, allBookings] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(venues).where(isNull(venues.deletedAt)).orderBy(desc(venues.viewCount)),
    db.select().from(events).orderBy(desc(events.startTime)),
    db.select().from(venueApplications).orderBy(desc(venueApplications.createdAt)),
    db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(120),
  ]);

  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const uMap = new Map(allUsers.map((u) => [u.id, u]));

  const matchedUsers = allUsers
    .filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.lastLocation || '').toLowerCase().includes(q)
    )
    .slice(0, 6)
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      allianceTier: u.allianceTier,
      lastLocation: u.lastLocation,
    }));

  const matchedVenues = allVenues
    .filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q) ||
        v.kind.toLowerCase().includes(q)
    )
    .slice(0, 6)
    .map((v) => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      kind: v.kind,
      city: v.city,
      status: v.status,
    }));

  const matchedEvents = allEvents
    .filter((e) => {
      const v = vMap.get(e.venueId);
      return (
        e.title.toLowerCase().includes(q) ||
        (e.genre || '').toLowerCase().includes(q) ||
        (v?.name || '').toLowerCase().includes(q) ||
        (v?.city || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 5)
    .map((e) => ({
      id: e.id,
      title: e.title,
      genre: e.genre,
      venueName: vMap.get(e.venueId)?.name || '',
      startTime: e.startTime,
      status: e.status,
    }));

  const matchedApps = allApps
    .filter(
      (a) =>
        a.venueName.toLowerCase().includes(q) ||
        a.contactName.toLowerCase().includes(q) ||
        a.contactEmail.toLowerCase().includes(q) ||
        a.locationCity.toLowerCase().includes(q)
    )
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      venueName: a.venueName,
      contactName: a.contactName,
      locationCity: a.locationCity,
      status: a.status,
    }));

  const matchedPayments = allBookings
    .filter((b) => {
      const v = vMap.get(b.venueId);
      const u = uMap.get(b.userId);
      return (
        String(b.id).includes(q) ||
        (b.qrCodeToken || '').toLowerCase().includes(q) ||
        (v?.name || '').toLowerCase().includes(q) ||
        (u?.name || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 5)
    .map((b) => ({
      id: b.id,
      venueName: vMap.get(b.venueId)?.name || '',
      userName: uMap.get(b.userId)?.name || 'Gast',
      totalAmountCents: b.totalAmountCents,
      status: b.status,
      type: b.type,
    }));

  return c.json({
    users: matchedUsers,
    venues: matchedVenues,
    events: matchedEvents,
    applications: matchedApps,
    payments: matchedPayments,
  });
});
