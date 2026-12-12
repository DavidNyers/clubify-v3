import { Hono } from 'hono';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { allianceGiftSchema, allianceJoinSchema, allianceRedeemSchema } from '@clubify/shared';
import { db } from '../db/index.js';
import {
  allianceBenefitTypes,
  allianceRedemptions,
  allianceVenueBenefits,
  notifications,
  settings,
  users,
  venues,
} from '../db/schema.js';
import {
  canScanVenue,
  getClientIp,
  requireAuth,
  requireRole,
  toAuthUser,
  type AppVariables,
} from '../middleware/auth.js';
import { logAudit } from '../lib/audit.js';

export const allianceRoutes = new Hono<{ Variables: AppVariables }>();

const TIER_PRICES_CENTS: Record<string, number> = {
  explorer: 990,
  premium: 1990,
  elite: 3990,
};

const TIER_LEVEL: Record<string, number> = {
  none: 0,
  explorer: 1,
  premium: 2,
  elite: 3,
};

allianceRoutes.get('/overview', async (c) => {
  const user = c.get('user');
  const [benefitTypes, venueBenefits, allVenues, myRedemptions] = await Promise.all([
    db.select().from(allianceBenefitTypes),
    db.select().from(allianceVenueBenefits).where(eq(allianceVenueBenefits.isActive, true)),
    db.select().from(venues).where(and(eq(venues.allianceActive, true), isNull(venues.deletedAt))),
    user
      ? db
          .select()
          .from(allianceRedemptions)
          .where(eq(allianceRedemptions.userId, user.id))
          .orderBy(desc(allianceRedemptions.redeemedAt))
      : Promise.resolve([]),
  ]);

  const btMap = new Map(benefitTypes.map((b) => [b.id, b]));
  const vMap = new Map(allVenues.map((v) => [v.id, v]));

  const partners = allVenues
    .filter((v) => v.status === 'active')
    .map((v) => ({
      id: v.id,
      kind: v.kind,
      name: v.name,
      slug: v.slug,
      city: v.city,
      coverImageUrl: v.coverImageUrl,
      benefits: venueBenefits
        .filter((vb) => vb.venueId === v.id)
        .map((vb) => {
          const bt = btMap.get(vb.benefitTypeId);
          return {
            id: vb.id,
            venueId: vb.venueId,
            benefitTypeId: vb.benefitTypeId,
            name: bt?.name || 'Benefit',
            description: vb.customDescription || bt?.description || '',
            category: bt?.category || 'other',
            basePoints: bt?.basePoints || 10,
            requiredTier: vb.requiredTier,
            isActive: vb.isActive,
          };
        }),
    }));

  return c.json({
    tiers: [
      {
        id: 'explorer',
        name: 'Alliance Explorer',
        priceCents: 990,
        perks: ['Gratis Shots & 10 % Bar-Rabatt', 'Bei allen Partner-Bars & Clubs', 'Jederzeit kündbar'],
      },
      {
        id: 'premium',
        name: 'Alliance Premium',
        priceCents: 1990,
        badge: 'Beliebt',
        perks: ['Freier Club-Eintritt bei Partnern', 'Fast Lane ohne Anstehen', 'Gratis Welcome Drinks & Shots'],
      },
      {
        id: 'elite',
        name: 'Alliance Elite VIP',
        priceCents: 3990,
        badge: 'VIP',
        perks: ['Alle Premium-Vorteile + 1 Begleitperson', 'Gratis Longdrinks & VIP-Lounge Zugang', 'Priorisierte Tisch-Reservierungen'],
      },
    ],
    benefitTypes,
    partners,
    redemptions: myRedemptions.map((r) => ({
      ...r,
      venueName: vMap.get(r.venueId)?.name || 'Partner',
    })),
  });
});

allianceRoutes.post('/join', requireAuth, async (c) => {
  const user = c.get('user')!;
  const parsed = allianceJoinSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültiges Alliance-Tier.' }, 400);

  const now = new Date();
  const expiration = new Date(now.getTime() + 30 * 86400_000).toISOString();

  const [updated] = await db
    .update(users)
    .set({
      allianceTier: parsed.data.tier,
      allianceStatus: 'active',
      allianceJoinedAt: now.toISOString(),
      allianceExpiration: expiration,
      isAllianceGifted: false,
      updatedAt: now.toISOString(),
    })
    .where(eq(users.id, user.id))
    .returning();

  await db.insert(notifications).values({
    userId: user.id,
    type: 'alliance',
    title: `Clubify Alliance ${parsed.data.tier.toUpperCase()} aktiviert`,
    message: 'Zeige deinen Member-QR-Code bei allen teilnehmenden Partner-Clubs & Bars.',
  });

  await logAudit({
    userId: user.id,
    action: 'ALLIANCE_JOINED',
    entityType: 'User',
    entityId: user.id,
    changes: { tier: parsed.data.tier, priceCents: TIER_PRICES_CENTS[parsed.data.tier] },
    ipAddress: getClientIp(c),
  });

  return c.json({ user: toAuthUser(updated) });
});

// Venue / Bouncer Alliance Scanner Redemption
allianceRoutes.post('/redeem', requireRole('admin', 'club_owner', 'bar_owner', 'bouncer'), async (c) => {
  const staff = c.get('user')!;
  const parsed = allianceRedeemSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Eingabe.' }, 400);

  if (!(await canScanVenue(staff, parsed.data.venueId))) {
    return c.json({ error: 'Keine Berechtigung für diese Location.' }, 403);
  }

  // Match member by referralCode or email or `ALLIANCE:<id>`
  const token = parsed.data.memberToken.trim();
  const allUsers = await db.select().from(users);
  const member = allUsers.find(
    (u) =>
      u.email.toLowerCase() === token.toLowerCase() ||
      (u.referralCode && u.referralCode.toUpperCase() === token.toUpperCase()) ||
      `ALLIANCE:${u.id}` === token.toUpperCase()
  );

  if (!member || member.allianceStatus !== 'active' || member.allianceTier === 'none') {
    return c.json({ error: 'Kein aktives Clubify-Alliance-Mitglied gefunden.' }, 404);
  }

  const [vb] = await db
    .select()
    .from(allianceVenueBenefits)
    .where(eq(allianceVenueBenefits.id, parsed.data.benefitId))
    .limit(1);
  if (!vb || !vb.isActive) return c.json({ error: 'Benefit nicht aktiv.' }, 400);

  if (TIER_LEVEL[member.allianceTier] < vb.requiredTier) {
    return c.json({ error: `Mitglieds-Tier (${member.allianceTier}) reicht für diesen Benefit nicht aus.` }, 403);
  }

  const [bt] = await db
    .select()
    .from(allianceBenefitTypes)
    .where(eq(allianceBenefitTypes.id, vb.benefitTypeId))
    .limit(1);

  const points = bt?.basePoints || 10;
  const [redemption] = await db
    .insert(allianceRedemptions)
    .values({
      userId: member.id,
      venueId: parsed.data.venueId,
      benefitId: vb.id,
      pointsAwarded: points,
    })
    .returning();

  await logAudit({
    userId: staff.id,
    action: 'ALLIANCE_BENEFIT_REDEEMED',
    entityType: 'AllianceRedemption',
    entityId: redemption.id,
    changes: { memberId: member.id, benefit: bt?.name, points },
    ipAddress: getClientIp(c),
  });

  return c.json({
    success: true,
    message: `${bt?.name || 'Benefit'} für ${member.name} eingelöst (+${points} Punkte für Auszahlung-Pool)!`,
    redemption,
  });
});

// Admin 80/20 Monthly Alliance Settlement Calculator
allianceRoutes.get('/admin/settlements', requireRole('admin'), async (c) => {
  const [allUsers, allRedemptions, allVenues, allBenefits, benefitTypes, cfgRows] = await Promise.all([
    db.select().from(users),
    db.select().from(allianceRedemptions).orderBy(desc(allianceRedemptions.redeemedAt)),
    db.select().from(venues).where(isNull(venues.deletedAt)),
    db.select().from(allianceVenueBenefits),
    db.select().from(allianceBenefitTypes),
    db.select().from(settings),
  ]);

  const cfgMap = new Map(cfgRows.map((r) => [r.key, r.value]));
  const multipliers: Record<string, number> = (() => {
    try {
      return JSON.parse(cfgMap.get('alliance_multipliers') || '{}');
    } catch {
      return {};
    }
  })();
  const settlementHistory: any[] = (() => {
    try {
      return JSON.parse(cfgMap.get('alliance_settlement_history') || '[]');
    } catch {
      return [];
    }
  })();
  const poolPct = Math.min(95, Math.max(50, Number(cfgMap.get('alliance_pool_pct') || 80)));

  const activeMembers = allUsers.filter((u) => u.allianceStatus === 'active' && u.allianceTier !== 'none');
  const totalRevenueCents = activeMembers.reduce(
    (sum, u) => sum + (u.isAllianceGifted ? 0 : TIER_PRICES_CENTS[u.allianceTier] || 0),
    0
  );
  const alliancePoolCents = Math.round(totalRevenueCents * (poolPct / 100));
  const clubifyShareCents = totalRevenueCents - alliancePoolCents;

  const btMap = new Map(benefitTypes.map((b) => [b.id, b]));
  const venueWeighted = allVenues
    .filter((v) => v.allianceActive)
    .map((v) => {
      const mult = Number(multipliers[String(v.id)] || 1.0);
      const vReds = allRedemptions.filter((r) => r.venueId === v.id);
      const rawPts = vReds.reduce((s, r) => s + r.pointsAwarded, 0);
      const weightedPts = Math.round(rawPts * mult);
      return { v, mult, vReds, rawPts, weightedPts };
    });

  const totalPoints = venueWeighted.reduce((s, x) => s + x.weightedPts, 0);
  const centsPerPoint = totalPoints > 0 ? alliancePoolCents / totalPoints : 0;

  const venuePayouts = venueWeighted
    .map(({ v, mult, vReds, rawPts, weightedPts }) => ({
      venueId: v.id,
      venueName: v.name,
      venueKind: v.kind,
      city: v.city,
      multiplier: mult,
      redemptionCount: vReds.length,
      rawPoints: rawPts,
      pointsRedeemed: weightedPts,
      payoutCents: Math.round(weightedPts * centsPerPoint),
      benefitsCount: allBenefits.filter((b) => b.venueId === v.id && b.isActive).length,
    }))
    .sort((a, b) => b.payoutCents - a.payoutCents);

  return c.json({
    summary: {
      activeMembersCount: activeMembers.length,
      explorerCount: activeMembers.filter((u) => u.allianceTier === 'explorer').length,
      premiumCount: activeMembers.filter((u) => u.allianceTier === 'premium').length,
      eliteCount: activeMembers.filter((u) => u.allianceTier === 'elite').length,
      poolPct,
      totalRevenueCents,
      alliancePoolCents,
      clubifyShareCents,
      totalPoints,
      eurPerPoint: Math.round(centsPerPoint) / 100,
    },
    benefitTypes,
    venuePayouts,
    settlementHistory,
    allVenues: allVenues.map((v) => ({
      id: v.id,
      name: v.name,
      kind: v.kind,
      city: v.city,
      allianceActive: v.allianceActive,
      multiplier: Number(multipliers[String(v.id)] || 1.0),
      benefits: allBenefits
        .filter((b) => b.venueId === v.id && b.isActive)
        .map((b) => ({
          id: b.id,
          benefitTypeId: b.benefitTypeId,
          name: btMap.get(b.benefitTypeId)?.name || 'Benefit',
          basePoints: btMap.get(b.benefitTypeId)?.basePoints || 10,
          requiredTier: b.requiredTier,
        })),
    })),
  });
});

allianceRoutes.patch('/admin/venues/:venueId/multiplier', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const venueId = String(Number(c.req.param('venueId')));
  const body = await c.req.json().catch(() => ({}));
  const multiplier = Math.round(Math.min(2.5, Math.max(0.5, Number(body.multiplier) || 1)) * 10) / 10;

  const [row] = await db.select().from(settings).where(eq(settings.key, 'alliance_multipliers')).limit(1);
  let map: Record<string, number> = {};
  try {
    map = JSON.parse(row?.value || '{}');
  } catch {
    map = {};
  }
  map[venueId] = multiplier;
  const now = new Date().toISOString();
  await db
    .insert(settings)
    .values({ key: 'alliance_multipliers', value: JSON.stringify(map), type: 'json', updatedAt: now })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(map), updatedAt: now } });

  await logAudit({
    userId: admin.id,
    action: 'ALLIANCE_MULTIPLIER_UPDATED',
    entityType: 'Venue',
    entityId: Number(venueId),
    changes: { multiplier },
    ipAddress: getClientIp(c),
  });

  return c.json({ venueId: Number(venueId), multiplier });
});

allianceRoutes.post('/admin/settle', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const [allUsers, allRedemptions, allVenues, cfgRows] = await Promise.all([
    db.select().from(users),
    db.select().from(allianceRedemptions),
    db.select().from(venues).where(isNull(venues.deletedAt)),
    db.select().from(settings),
  ]);
  const cfgMap = new Map(cfgRows.map((r) => [r.key, r.value]));
  const poolPct = Math.min(95, Math.max(50, Number(cfgMap.get('alliance_pool_pct') || 80)));
  const activeMembers = allUsers.filter((u) => u.allianceStatus === 'active' && u.allianceTier !== 'none');
  const totalRevenueCents = activeMembers.reduce(
    (sum, u) => sum + (u.isAllianceGifted ? 0 : TIER_PRICES_CENTS[u.allianceTier] || 0),
    0
  );
  const alliancePoolCents = Math.round(totalRevenueCents * (poolPct / 100));
  const totalPoints = allRedemptions.reduce((s, r) => s + r.pointsAwarded, 0);
  const now = new Date();
  const entry = {
    id: `SET-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${Date.now().toString(36).slice(-4).toUpperCase()}`,
    periodLabel: now.toLocaleDateString('de-AT', { month: 'long', year: 'numeric' }),
    settledAt: now.toISOString(),
    settledBy: admin.name,
    activeMembersCount: activeMembers.length,
    partnerCount: allVenues.filter((v) => v.allianceActive).length,
    totalRevenueCents,
    alliancePoolCents,
    totalPoints,
    status: 'finalized',
  };
  let history: any[] = [];
  try {
    history = JSON.parse(cfgMap.get('alliance_settlement_history') || '[]');
  } catch {
    history = [];
  }
  history.unshift(entry);
  const nowIso = now.toISOString();
  await db
    .insert(settings)
    .values({ key: 'alliance_settlement_history', value: JSON.stringify(history.slice(0, 24)), type: 'json', updatedAt: nowIso })
    .onConflictDoUpdate({ target: settings.key, set: { value: JSON.stringify(history.slice(0, 24)), updatedAt: nowIso } });

  await logAudit({
    userId: admin.id,
    action: 'ALLIANCE_MONTH_SETTLED',
    entityType: 'AllianceSettlement',
    changes: entry,
    ipAddress: getClientIp(c),
  });

  return c.json({ settlement: entry, settlementHistory: history.slice(0, 24) }, 201);
});

allianceRoutes.delete('/venue/:venueId/benefits/:benefitId', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const venueId = Number(c.req.param('venueId'));
  const benefitId = Number(c.req.param('benefitId'));
  await db
    .delete(allianceVenueBenefits)
    .where(and(eq(allianceVenueBenefits.id, benefitId), eq(allianceVenueBenefits.venueId, venueId)));
  return c.json({ ok: true });
});

allianceRoutes.post('/admin/venues/:venueId/toggle', requireRole('admin'), async (c) => {
  const venueId = Number(c.req.param('venueId'));
  const [v] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  if (!v) return c.json({ error: 'Not found' }, 404);
  const nextActive = !v.allianceActive;
  await db.update(venues).set({ allianceActive: nextActive }).where(eq(venues.id, venueId));
  return c.json({ venueId, allianceActive: nextActive });
});

allianceRoutes.post('/admin/gift/:userId', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const userId = Number(c.req.param('userId'));
  const parsed = allianceGiftSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Daten.' }, 400);

  const now = new Date();
  const expiration =
    parsed.data.tier === 'none'
      ? null
      : new Date(now.getTime() + parsed.data.months * 30 * 86400_000).toISOString();

  const [updated] = await db
    .update(users)
    .set({
      allianceTier: parsed.data.tier,
      allianceStatus: parsed.data.tier === 'none' ? 'canceled' : 'active',
      allianceExpiration: expiration,
      allianceJoinedAt: now.toISOString(),
      isAllianceGifted: parsed.data.tier !== 'none',
    })
    .where(eq(users.id, userId))
    .returning();

  if (!updated) return c.json({ error: 'User not found' }, 404);

  await logAudit({
    userId: admin.id,
    action: 'ALLIANCE_GIFTED',
    entityType: 'User',
    entityId: userId,
    changes: parsed.data,
    ipAddress: getClientIp(c),
  });

  return c.json({ user: toAuthUser(updated) });
});

// Admin Global Benefit Types CRUD
allianceRoutes.post('/admin/benefit-types', requireRole('admin'), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  if (name.length < 2) return c.json({ error: 'Name erforderlich.' }, 400);
  const payload = {
    name,
    description: body.description ? String(body.description) : '',
    category: String(body.category || 'other'),
    basePoints: Math.max(1, Number(body.basePoints) || 10),
  };
  if (body.id) {
    const [updated] = await db
      .update(allianceBenefitTypes)
      .set(payload)
      .where(eq(allianceBenefitTypes.id, Number(body.id)))
      .returning();
    return c.json({ benefitType: updated });
  }
  const [created] = await db.insert(allianceBenefitTypes).values(payload).returning();
  return c.json({ benefitType: created }, 201);
});

allianceRoutes.delete('/admin/benefit-types/:id', requireRole('admin'), async (c) => {
  const id = Number(c.req.param('id'));
  await db.delete(allianceBenefitTypes).where(eq(allianceBenefitTypes.id, id));
  return c.json({ ok: true });
});

// Owner/Admin configure venue's active Alliance Benefits
allianceRoutes.post('/venue/:venueId/benefits', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const venueId = Number(c.req.param('venueId'));
  const body = await c.req.json().catch(() => ({}));
  const benefitTypeId = Number(body.benefitTypeId);
  const requiredTier = Math.min(3, Math.max(1, Number(body.requiredTier) || 1));
  const isActive = body.isActive !== false;
  if (!benefitTypeId) return c.json({ error: 'benefitTypeId fehlt.' }, 400);

  const [existing] = await db
    .select()
    .from(allianceVenueBenefits)
    .where(and(eq(allianceVenueBenefits.venueId, venueId), eq(allianceVenueBenefits.benefitTypeId, benefitTypeId)))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(allianceVenueBenefits)
      .set({ requiredTier, isActive, customDescription: body.customDescription || null })
      .where(eq(allianceVenueBenefits.id, existing.id))
      .returning();
    return c.json({ venueBenefit: updated });
  }
  const [created] = await db
    .insert(allianceVenueBenefits)
    .values({ venueId, benefitTypeId, requiredTier, isActive, customDescription: body.customDescription || null })
    .returning();
  await db.update(venues).set({ allianceActive: true }).where(eq(venues.id, venueId));
  return c.json({ venueBenefit: created }, 201);
});
