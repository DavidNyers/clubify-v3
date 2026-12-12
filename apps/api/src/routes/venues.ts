import { Hono } from 'hono';
import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import {
  commentCreateSchema,
  crowdUpdateSchema,
  isVenueOpenAt,
  reportCreateSchema,
  reviewCreateSchema,
  staffAssignSchema,
  venueUpsertSchema,
  type HappyHour,
  type OpeningHours,
  type SubscriptionPlan,
  type VenueKind,
  type VenueListItemDTO,
} from '@clubify/shared';
import { db } from '../db/index.js';
import {
  allianceBenefitTypes,
  allianceVenueBenefits,
  bottlePackages,
  events,
  promotions,
  reports,
  reviewComments,
  reviewLikes,
  reviews,
  ticketCategories,
  userFavorites,
  users,
  venues,
  venueStaff,
  venueSubscriptions,
  venueTables,
  venueZones,
  waitlistEntries,
} from '../db/schema.js';
import {
  canManageVenue,
  canScanVenue,
  getClientIp,
  requireAuth,
  requireRole,
  type AppVariables,
} from '../middleware/auth.js';
import { uniqueSlug } from '../lib/slug.js';
import { logAudit } from '../lib/audit.js';

export const venueRoutes = new Hono<{ Variables: AppVariables }>();

function safeJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isPromoActive(promo: typeof promotions.$inferSelect, nowMs: number): boolean {
  if (!promo.active) return false;
  const start = new Date(promo.startsAt).getTime();
  const end = promo.endsAt ? new Date(promo.endsAt).getTime() : Infinity;
  return start <= nowMs && end > nowMs;
}

venueRoutes.get('/', async (c) => {
  const user = c.get('user');
  const kind = (c.req.query('kind') || '').trim().toLowerCase(); // club | bar | ''
  const search = (c.req.query('search') || '').trim().toLowerCase();
  const city = (c.req.query('city') || '').trim().toLowerCase();
  const priceLevelParam = c.req.query('priceLevel');
  const openNowParam = c.req.query('openNow') === 'true';
  const happyHourOnly = c.req.query('happyHour') === 'true';
  const allianceOnly = c.req.query('allianceOnly') === 'true';
  const favoritesOnly = c.req.query('favoritesOnly') === 'true';
  const includeAll = c.req.query('includeAll') === 'true' && user?.role === 'admin';

  const allVenues = await db
    .select()
    .from(venues)
    .where(isNull(venues.deletedAt))
    .orderBy(desc(venues.createdAt));

  const [allPromos, allReviews, allSubs, allEvents, favRows] = await Promise.all([
    db.select().from(promotions),
    db.select().from(reviews).where(eq(reviews.approved, true)),
    db.select().from(venueSubscriptions).where(eq(venueSubscriptions.status, 'active')),
    db.select().from(events).where(eq(events.status, 'published')),
    user ? db.select().from(userFavorites).where(eq(userFavorites.userId, user.id)) : Promise.resolve([]),
  ]);

  const favSet = new Set(favRows.map((f) => f.venueId));
  const now = new Date();
  const nowMs = now.getTime();

  let list: VenueListItemDTO[] = allVenues
    .filter((v) => {
      if (includeAll) return true;
      if (v.status === 'active') return true;
      if (user && v.ownerId === user.id) return true;
      return false;
    })
    .map((v) => {
      const openingHours = safeJson<OpeningHours>(v.openingHours, {});
      const happyHour = safeJson<HappyHour | null>(v.happyHour, null);
      const gallery = safeJson<string[]>(v.gallery, []);
      const musicGenres = safeJson<string[]>(v.musicGenres, []);
      const drinkTypes = safeJson<string[]>(v.drinkTypes, []);
      const vReviews = allReviews.filter((r) => r.venueId === v.id);
      const avgRating = vReviews.length
        ? Math.round((vReviews.reduce((s, r) => s + r.rating, 0) / vReviews.length) * 10) / 10
        : 0;
      const vPromos = allPromos.filter((p) => p.venueId === v.id && isPromoActive(p, nowMs));
      const activeSub = allSubs.find((s) => s.venueId === v.id);
      const upcomingEventsCount = allEvents.filter(
        (e) => e.venueId === v.id && new Date(e.startTime).getTime() > nowMs
      ).length;

      return {
        id: v.id,
        ownerId: v.ownerId,
        kind: (v.kind as VenueKind) || 'club',
        name: v.name,
        slug: v.slug,
        description: v.description,
        address: v.address,
        city: v.city,
        country: v.country,
        lat: v.lat,
        lng: v.lng,
        capacity: v.capacity,
        priceLevel: v.priceLevel,
        minAge: v.minAge,
        dresscode: v.dresscode,
        musicGenres,
        drinkTypes,
        phone: v.phone,
        website: v.website,
        instagram: v.instagram,
        status: v.status as VenueListItemDTO['status'],
        crowdLevel: (v.crowdLevel as VenueListItemDTO['crowdLevel']) || 'busy',
        waitMinutes: v.waitMinutes,
        showZones: v.showZones,
        allianceActive: v.allianceActive,
        openingHours,
        happyHour,
        logoUrl: v.logoUrl,
        coverImageUrl: v.coverImageUrl,
        gallery,
        viewCount: v.viewCount,
        averageRating: avgRating,
        reviewCount: vReviews.length,
        isOpenNow: isVenueOpenAt(openingHours, now),
        isPromoted: vPromos.some((p) => p.type === 'top_list' || p.type === 'featured' || p.type === 'spotlight'),
        hasMapHighlight: vPromos.some((p) => p.type === 'map_highlight' || p.type === 'spotlight'),
        isFavorite: favSet.has(v.id),
        upcomingEventsCount,
        translations: safeJson(v.translations, {}),
        currentPlan: (activeSub?.planName as SubscriptionPlan) || 'basic',
      };
    });

  if (kind === 'club' || kind === 'bar') {
    list = list.filter((v) => v.kind === kind);
  }
  if (search) {
    list = list.filter(
      (v) =>
        v.name.toLowerCase().includes(search) ||
        v.city.toLowerCase().includes(search) ||
        (v.description || '').toLowerCase().includes(search) ||
        v.musicGenres.some((g) => g.toLowerCase().includes(search)) ||
        v.drinkTypes.some((d) => d.toLowerCase().includes(search))
    );
  }
  if (city) {
    list = list.filter((v) => v.city.toLowerCase().includes(city));
  }
  if (priceLevelParam) {
    const pl = Number(priceLevelParam);
    if (pl >= 1 && pl <= 4) list = list.filter((v) => v.priceLevel === pl);
  }
  if (openNowParam) list = list.filter((v) => v.isOpenNow);
  if (happyHourOnly) list = list.filter((v) => Boolean(v.happyHour?.enabled));
  if (allianceOnly) list = list.filter((v) => v.allianceActive);
  if (favoritesOnly) list = list.filter((v) => v.isFavorite);

  const planRank: Record<SubscriptionPlan, number> = { elite: 2, premium: 1, basic: 0 };
  list.sort((a, b) => {
    if (a.isPromoted !== b.isPromoted) return a.isPromoted ? -1 : 1;
    if (planRank[a.currentPlan] !== planRank[b.currentPlan]) {
      return planRank[b.currentPlan] - planRank[a.currentPlan];
    }
    return b.averageRating - a.averageRating;
  });

  const cities = Array.from(new Set(allVenues.filter((v) => v.status === 'active').map((v) => v.city))).sort();
  return c.json({ venues: list, cities });
});

venueRoutes.get('/:slug', async (c) => {
  const slug = c.req.param('slug');
  const user = c.get('user');

  const [v] = await db
    .select()
    .from(venues)
    .where(and(eq(venues.slug, slug), isNull(venues.deletedAt)))
    .limit(1);

  if (!v) return c.json({ error: 'Location nicht gefunden.' }, 404);

  // Increment page view counter
  await db
    .update(venues)
    .set({ viewCount: sql`${venues.viewCount} + 1` })
    .where(eq(venues.id, v.id));

  const [
    packages,
    reviewRows,
    allLikes,
    allComments,
    vEvents,
    vPromos,
    activeSub,
    favRow,
    vZones,
    vTables,
    vAllianceBenefits,
    allBenefitTypes,
    allCats,
    allWaitlist,
  ] = await Promise.all([
    db.select().from(bottlePackages).where(and(eq(bottlePackages.venueId, v.id), eq(bottlePackages.active, true))),
    db
      .select({
        id: reviews.id,
        userId: reviews.userId,
        userName: users.name,
        venueId: reviews.venueId,
        rating: reviews.rating,
        body: reviews.body,
        editHistory: reviews.editHistory,
        approved: reviews.approved,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(and(eq(reviews.venueId, v.id), eq(reviews.approved, true)))
      .orderBy(desc(reviews.createdAt)),
    db.select().from(reviewLikes),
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
      .where(eq(reviewComments.status, 'visible')),
    db.select().from(events).where(and(eq(events.venueId, v.id), eq(events.status, 'published'))),
    db.select().from(promotions).where(eq(promotions.venueId, v.id)),
    db.select().from(venueSubscriptions).where(and(eq(venueSubscriptions.venueId, v.id), eq(venueSubscriptions.status, 'active'))).limit(1),
    user
      ? db.select().from(userFavorites).where(and(eq(userFavorites.userId, user.id), eq(userFavorites.venueId, v.id))).limit(1)
      : Promise.resolve([]),
    db.select().from(venueZones).where(eq(venueZones.venueId, v.id)),
    db.select().from(venueTables).where(and(eq(venueTables.venueId, v.id), eq(venueTables.isActive, true))),
    db.select().from(allianceVenueBenefits).where(and(eq(allianceVenueBenefits.venueId, v.id), eq(allianceVenueBenefits.isActive, true))),
    db.select().from(allianceBenefitTypes),
    db.select().from(ticketCategories),
    db.select().from(waitlistEntries),
  ]);

  const now = new Date();
  const nowMs = now.getTime();
  const openingHours = safeJson<OpeningHours>(v.openingHours, {});
  const happyHour = safeJson<HappyHour | null>(v.happyHour, null);
  const gallery = safeJson<string[]>(v.gallery, []);
  const musicGenres = safeJson<string[]>(v.musicGenres, []);
  const drinkTypes = safeJson<string[]>(v.drinkTypes, []);
  const avgRating = reviewRows.length
    ? Math.round((reviewRows.reduce((s, r) => s + r.rating, 0) / reviewRows.length) * 10) / 10
    : 0;

  const btMap = new Map(allBenefitTypes.map((b) => [b.id, b]));
  const zMap = new Map(vZones.map((z) => [z.id, z]));

  const upcomingEvents = vEvents
    .filter((e) => new Date(e.startTime).getTime() > nowMs - 3600_000 * 6)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .map((e) => {
      const cats = allCats.filter((cat) => cat.eventId === e.id);
      const minPriceCents = cats.length ? Math.min(...cats.map((cat) => cat.priceCents)) : 0;
      const totalCapacity = cats.reduce((s, cat) => s + cat.quantity, 0);
      const totalSold = cats.reduce((s, cat) => s + cat.soldCount, 0);
      return {
        id: e.id,
        venueId: v.id,
        venueName: v.name,
        venueSlug: v.slug,
        venueKind: v.kind,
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
        status: e.status,
        verificationStatus: e.verificationStatus,
        minAge: e.minAge,
        genre: e.genre,
        lineup: safeJson<string[]>(e.lineup, []),
        dresscode: e.dresscode,
        featured: e.featured,
        waitlistEnabled: e.waitlistEnabled,
        waitlistCount: allWaitlist.filter((w) => w.eventId === e.id).length,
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
    });

  return c.json({
    venue: {
      id: v.id,
      ownerId: v.ownerId,
      kind: v.kind,
      name: v.name,
      slug: v.slug,
      description: v.description,
      address: v.address,
      city: v.city,
      country: v.country,
      lat: v.lat,
      lng: v.lng,
      capacity: v.capacity,
      priceLevel: v.priceLevel,
      minAge: v.minAge,
      dresscode: v.dresscode,
      musicGenres,
      drinkTypes,
      phone: v.phone,
      website: v.website,
      instagram: v.instagram,
      status: v.status,
      crowdLevel: v.crowdLevel,
      waitMinutes: v.waitMinutes,
      showZones: v.showZones,
      allianceActive: v.allianceActive,
      openingHours,
      happyHour,
      logoUrl: v.logoUrl,
      coverImageUrl: v.coverImageUrl,
      gallery,
      translations: safeJson(v.translations, {}),
      viewCount: v.viewCount + 1,
      averageRating: avgRating,
      reviewCount: reviewRows.length,
      isOpenNow: isVenueOpenAt(openingHours, now),
      isPromoted: vPromos.some((p) => p.type === 'top_list' && isPromoActive(p, nowMs)),
      hasMapHighlight: vPromos.some((p) => p.type === 'map_highlight' && isPromoActive(p, nowMs)),
      isFavorite: favRow.length > 0,
      upcomingEventsCount: upcomingEvents.length,
      currentPlan: activeSub[0]?.planName || 'basic',
    },
    bottlePackages: packages.map((p) => ({
      id: p.id,
      venueId: p.venueId,
      name: p.name,
      description: p.description,
      priceCents: p.priceCents,
      minSpendCents: p.minSpendCents || p.priceCents,
      maxGuests: p.maxGuests,
      includes: safeJson<string[]>(p.includes, []),
      active: p.active,
    })),
    zones: vZones,
    tables: vTables.map((t) => ({
      ...t,
      zoneName: t.zoneId ? zMap.get(t.zoneId)?.name || 'Main' : 'Main',
      zoneColor: t.zoneId ? zMap.get(t.zoneId)?.color || '#8b5cf6' : '#8b5cf6',
    })),
    allianceBenefits: v.allianceActive
      ? vAllianceBenefits.map((vb) => {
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
        })
      : [],
    reviews: reviewRows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userName: r.userName,
      venueId: r.venueId,
      rating: r.rating,
      body: r.body,
      approved: r.approved,
      editHistory: safeJson(r.editHistory, []),
      likesCount: allLikes.filter((l) => l.reviewId === r.id).length,
      likedByMe: user ? allLikes.some((l) => l.reviewId === r.id && l.userId === user.id) : false,
      comments: allComments.filter((cm) => cm.reviewId === r.id),
      createdAt: r.createdAt,
    })),
    upcomingEvents,
  });
});

venueRoutes.post('/', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const parsed = venueUpsertSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const data = parsed.data;
  const existingSlugs = new Set((await db.select({ slug: venues.slug }).from(venues)).map((r) => r.slug));
  const slug = uniqueSlug(data.name, existingSlugs);

  const [created] = await db
    .insert(venues)
    .values({
      ownerId: user.id,
      kind: user.role === 'bar_owner' ? 'bar' : data.kind,
      name: data.name,
      slug,
      description: data.description ?? null,
      address: data.address,
      city: data.city,
      country: data.country,
      lat: data.lat ?? 48.2082,
      lng: data.lng ?? 16.3738,
      capacity: data.capacity ?? 400,
      priceLevel: data.priceLevel,
      minAge: data.minAge,
      dresscode: data.dresscode ?? 'Smart Casual',
      musicGenres: JSON.stringify(data.musicGenres || []),
      drinkTypes: JSON.stringify(data.drinkTypes || []),
      phone: data.phone ?? null,
      website: data.website ?? null,
      instagram: data.instagram ?? null,
      status: user.role === 'admin' ? 'active' : 'pending',
      openingHours: JSON.stringify(data.openingHours || {}),
      happyHour: data.happyHour ? JSON.stringify(data.happyHour) : null,
      logoUrl: data.logoUrl ?? null,
      coverImageUrl: data.coverImageUrl ?? null,
      gallery: JSON.stringify(data.gallery || []),
      translations: JSON.stringify(data.translations || {}),
    })
    .returning();

  await db.insert(venueSubscriptions).values({ venueId: created.id, planName: 'basic', status: 'active' });

  if (data.bottlePackages && data.bottlePackages.length > 0) {
    for (const pkg of data.bottlePackages) {
      await db.insert(bottlePackages).values({
        venueId: created.id,
        name: pkg.name,
        description: pkg.description ?? null,
        priceCents: pkg.priceCents,
        minSpendCents: pkg.minSpendCents ?? pkg.priceCents,
        maxGuests: pkg.maxGuests,
        includes: JSON.stringify(pkg.includes || []),
        active: pkg.active,
      });
    }
  }

  await logAudit({
    userId: user.id,
    action: 'VENUE_CREATED',
    entityType: 'Venue',
    entityId: created.id,
    changes: { name: created.name, kind: created.kind, status: created.status },
    ipAddress: getClientIp(c),
  });

  return c.json({ venue: created }, 201);
});

venueRoutes.patch('/:id', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const [existing] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  if (!existing) return c.json({ error: 'Venue nicht gefunden.' }, 404);

  const rawBody = await c.req.json().catch(() => null);
  const parsed = venueUpsertSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const has = (k: string) => rawBody && typeof rawBody === 'object' && Object.prototype.hasOwnProperty.call(rawBody, k);
  const data = parsed.data;

  // Deep-merge translations per language so partial saves (e.g. description vs happyHourDesc) never overwrite each other
  let nextTranslations = existing.translations;
  if (has('translations') && data.translations) {
    const prev = safeJson<Record<string, Record<string, string>>>(existing.translations, {});
    const merged: Record<string, Record<string, string>> = { ...prev };
    for (const [lng, fields] of Object.entries(data.translations)) {
      if (fields && typeof fields === 'object') {
        merged[lng] = { ...(merged[lng] || {}), ...fields };
      }
    }
    nextTranslations = JSON.stringify(merged);
  }

  const [updated] = await db
    .update(venues)
    .set({
      kind: has('kind') ? data.kind : existing.kind,
      name: has('name') ? data.name : existing.name,
      description: has('description') ? (data.description ?? null) : existing.description,
      address: has('address') ? data.address : existing.address,
      city: has('city') ? data.city : existing.city,
      country: has('country') ? data.country : existing.country,
      lat: has('lat') ? (data.lat ?? null) : existing.lat,
      lng: has('lng') ? (data.lng ?? null) : existing.lng,
      capacity: has('capacity') ? (data.capacity ?? existing.capacity) : existing.capacity,
      priceLevel: has('priceLevel') ? data.priceLevel : existing.priceLevel,
      minAge: has('minAge') ? data.minAge : existing.minAge,
      dresscode: has('dresscode') ? (data.dresscode ?? null) : existing.dresscode,
      musicGenres: has('musicGenres') ? JSON.stringify(data.musicGenres || []) : existing.musicGenres,
      drinkTypes: has('drinkTypes') ? JSON.stringify(data.drinkTypes || []) : existing.drinkTypes,
      phone: has('phone') ? (data.phone ?? null) : existing.phone,
      website: has('website') ? (data.website ?? null) : existing.website,
      instagram: has('instagram') ? (data.instagram ?? null) : existing.instagram,
      openingHours: has('openingHours') ? JSON.stringify(data.openingHours || {}) : existing.openingHours,
      happyHour: has('happyHour') ? (data.happyHour ? JSON.stringify(data.happyHour) : null) : existing.happyHour,
      logoUrl: has('logoUrl') ? (data.logoUrl ?? null) : existing.logoUrl,
      coverImageUrl: has('coverImageUrl') ? (data.coverImageUrl ?? null) : existing.coverImageUrl,
      gallery: has('gallery') ? JSON.stringify(data.gallery || []) : existing.gallery,
      translations: nextTranslations,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(venues.id, venueId))
    .returning();

  if (has('bottlePackages') && data.bottlePackages) {
    await db.delete(bottlePackages).where(eq(bottlePackages.venueId, venueId));
    for (const pkg of data.bottlePackages) {
      await db.insert(bottlePackages).values({
        venueId,
        name: pkg.name,
        description: pkg.description ?? null,
        priceCents: pkg.priceCents,
        minSpendCents: pkg.minSpendCents ?? pkg.priceCents,
        maxGuests: pkg.maxGuests,
        includes: JSON.stringify(pkg.includes || []),
        active: pkg.active,
      });
    }
  }

  return c.json({ venue: updated });
});

// Live Door Crowd Ampel & Wait Time
venueRoutes.patch('/:id/crowd', requireRole('admin', 'club_owner', 'bar_owner', 'bouncer'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canScanVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = crowdUpdateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Auslastung.' }, 400);

  const [updated] = await db
    .update(venues)
    .set({
      crowdLevel: parsed.data.crowdLevel,
      waitMinutes: parsed.data.waitMinutes,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(venues.id, venueId))
    .returning();

  return c.json({ venue: updated });
});

venueRoutes.post('/:id/favorite', requireAuth, async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  const [existing] = await db
    .select()
    .from(userFavorites)
    .where(and(eq(userFavorites.userId, user.id), eq(userFavorites.venueId, venueId)))
    .limit(1);

  if (existing) {
    await db.delete(userFavorites).where(eq(userFavorites.id, existing.id));
    return c.json({ status: 'removed', isFavorite: false });
  }
  await db.insert(userFavorites).values({ userId: user.id, venueId });
  return c.json({ status: 'added', isFavorite: true });
});

// Reviews + Edit History
venueRoutes.post('/:id/reviews', requireAuth, async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  const parsed = reviewCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Bitte Bewertung (1-5 Sterne) und Text angeben.' }, 400);

  const [existing] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.userId, user.id), eq(reviews.venueId, venueId)))
    .limit(1);

  if (existing) {
    const history = safeJson<Array<{ oldBody: string; editedAt: string }>>(existing.editHistory, []);
    history.push({ oldBody: existing.body, editedAt: new Date().toISOString() });
    const [updated] = await db
      .update(reviews)
      .set({
        rating: parsed.data.rating,
        body: parsed.data.body,
        editHistory: JSON.stringify(history),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(reviews.id, existing.id))
      .returning();
    return c.json({ review: { ...updated, userName: user.name } });
  }

  const [created] = await db
    .insert(reviews)
    .values({ userId: user.id, venueId, rating: parsed.data.rating, body: parsed.data.body, approved: true })
    .returning();
  return c.json({ review: { ...created, userName: user.name } }, 201);
});

venueRoutes.post('/reviews/:reviewId/like', requireAuth, async (c) => {
  const user = c.get('user')!;
  const reviewId = Number(c.req.param('reviewId'));
  const [existing] = await db
    .select()
    .from(reviewLikes)
    .where(and(eq(reviewLikes.userId, user.id), eq(reviewLikes.reviewId, reviewId)))
    .limit(1);
  if (existing) {
    await db.delete(reviewLikes).where(eq(reviewLikes.id, existing.id));
    return c.json({ liked: false });
  }
  await db.insert(reviewLikes).values({ userId: user.id, reviewId });
  return c.json({ liked: true });
});

venueRoutes.post('/reviews/:reviewId/comments', requireAuth, async (c) => {
  const user = c.get('user')!;
  const reviewId = Number(c.req.param('reviewId'));
  const parsed = commentCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Kommentar darf nicht leer sein.' }, 400);
  const [created] = await db
    .insert(reviewComments)
    .values({ reviewId, userId: user.id, body: parsed.data.body, status: 'visible' })
    .returning();
  return c.json({ comment: { ...created, userName: user.name } }, 201);
});

venueRoutes.post('/report', requireAuth, async (c) => {
  const user = c.get('user')!;
  const parsed = reportCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Meldung.' }, 400);
  const [created] = await db
    .insert(reports)
    .values({ reporterId: user.id, ...parsed.data, status: 'open' })
    .returning();
  return c.json({ report: created }, 201);
});

// Staff / Bouncer management per venue
venueRoutes.get('/:id/staff', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canManageVenue(user, venueId)) && user.role !== 'event_manager') {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const staffRows = await db
    .select({
      id: venueStaff.id,
      venueId: venueStaff.venueId,
      userId: venueStaff.userId,
      staffRole: venueStaff.staffRole,
      userName: users.name,
      userEmail: users.email,
      userAccountRole: users.role,
      createdAt: venueStaff.createdAt,
    })
    .from(venueStaff)
    .innerJoin(users, eq(venueStaff.userId, users.id))
    .where(eq(venueStaff.venueId, venueId));
  return c.json({ staff: staffRows });
});

venueRoutes.post('/:id/staff', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  if (!(await canManageVenue(user, venueId)) && user.role !== 'event_manager') {
    return c.json({ error: 'Forbidden' }, 403);
  }
  const parsed = staffAssignSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige E-Mail oder Rolle.' }, 400);

  const [target] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  if (!target) return c.json({ error: 'Kein Benutzer mit dieser E-Mail gefunden.' }, 404);

  const [existing] = await db
    .select()
    .from(venueStaff)
    .where(and(eq(venueStaff.venueId, venueId), eq(venueStaff.userId, target.id)))
    .limit(1);
  if (existing) return c.json({ error: 'Mitarbeiter ist dieser Location bereits zugewiesen.' }, 409);

  const [created] = await db
    .insert(venueStaff)
    .values({ venueId, userId: target.id, staffRole: parsed.data.staffRole })
    .returning();

  if (target.role === 'user') {
    await db.update(users).set({ role: 'bouncer' }).where(eq(users.id, target.id));
  }

  await logAudit({
    userId: user.id,
    action: 'STAFF_ASSIGNED',
    entityType: 'VenueStaff',
    entityId: created.id,
    changes: { venueId, staffUserId: target.id, staffRole: parsed.data.staffRole },
    ipAddress: getClientIp(c),
  });

  return c.json({ staff: { ...created, userName: target.name, userEmail: target.email } }, 201);
});

venueRoutes.delete('/:id/staff/:staffId', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('id'));
  const staffId = Number(c.req.param('staffId'));
  if (!(await canManageVenue(user, venueId)) && user.role !== 'event_manager') {
    return c.json({ error: 'Forbidden' }, 403);
  }
  await db.delete(venueStaff).where(and(eq(venueStaff.id, staffId), eq(venueStaff.venueId, venueId)));
  return c.json({ ok: true });
});
