import { Hono } from 'hono';
import { desc, eq } from 'drizzle-orm';
import { venueApplicationSchema } from '@clubify/shared';
import { db } from '../db/index.js';
import { notifications, users, venueApplications, venues } from '../db/schema.js';
import { getClientIp, requireRole, type AppVariables } from '../middleware/auth.js';
import { uniqueSlug } from '../lib/slug.js';
import { logAudit } from '../lib/audit.js';

export const applicationRoutes = new Hono<{ Variables: AppVariables }>();

applicationRoutes.post('/', async (c) => {
  const user = c.get('user');
  const parsed = venueApplicationSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Bitte alle Pflichtfelder korrekt ausfüllen.', details: parsed.error.flatten() }, 400);
  }

  const [created] = await db
    .insert(venueApplications)
    .values({
      userId: user?.id ?? null,
      ...parsed.data,
      status: 'pending',
    })
    .returning();

  await logAudit({
    userId: user?.id ?? null,
    action: 'VENUE_APPLICATION_SUBMITTED',
    entityType: 'VenueApplication',
    entityId: created.id,
    changes: { venueName: created.venueName, venueType: created.venueType },
    ipAddress: getClientIp(c),
  });

  return c.json({ application: created }, 201);
});

applicationRoutes.get('/', requireRole('admin'), async (c) => {
  const rows = await db.select().from(venueApplications).orderBy(desc(venueApplications.createdAt));
  return c.json({ applications: rows });
});

applicationRoutes.patch('/:id/review', requireRole('admin'), async (c) => {
  const admin = c.get('user')!;
  const id = Number(c.req.param('id'));
  const body = await c.req.json().catch(() => ({}));
  const status = body.status === 'approved' ? 'approved' : body.status === 'rejected' ? 'rejected' : null;
  if (!status) return c.json({ error: 'Invalid status' }, 400);

  const [appRow] = await db.select().from(venueApplications).where(eq(venueApplications.id, id)).limit(1);
  if (!appRow) return c.json({ error: 'Bewerbung nicht gefunden.' }, 404);

  const checklist = body.checklist && typeof body.checklist === 'object' ? body.checklist : null;
  const noteText = typeof body.adminNotes === 'string' ? body.adminNotes.trim() : '';
  const storedPayload = JSON.stringify({
    notes: noteText,
    checklist,
    reviewedBy: admin.name,
    reviewedAt: new Date().toISOString(),
  });

  const [updated] = await db
    .update(venueApplications)
    .set({ status, adminNotes: storedPayload })
    .where(eq(venueApplications.id, id))
    .returning();

  // If approved, auto-upgrade user role and create venue if club/bar
  if (status === 'approved') {
    const ownerId = appRow.userId || admin.id;
    if (appRow.userId) {
      const targetRole =
        appRow.venueType === 'bar'
          ? 'bar_owner'
          : appRow.venueType === 'organizer'
            ? 'event_manager'
            : 'club_owner';
      await db.update(users).set({ role: targetRole }).where(eq(users.id, appRow.userId));
      await db.insert(notifications).values({
        userId: appRow.userId,
        type: 'application',
        title: `Bewerbung angenommen: ${appRow.venueName}`,
        message: 'Dein Partner-Account wurde freigeschaltet. Du kannst jetzt dein Dashboard nutzen!',
      });
    }

    if (appRow.venueType === 'club' || appRow.venueType === 'bar') {
      const existingSlugs = new Set((await db.select({ slug: venues.slug }).from(venues)).map((r) => r.slug));
      await db.insert(venues).values({
        ownerId,
        kind: appRow.venueType,
        name: appRow.venueName,
        slug: uniqueSlug(appRow.venueName, existingSlugs),
        address: appRow.locationAddress,
        city: appRow.locationCity,
        lat: 48.2082,
        lng: 16.3738,
        status: 'active',
        website: appRow.websiteUrl,
        phone: appRow.contactPhone,
      });
    }
  } else if (appRow.userId) {
    await db.insert(notifications).values({
      userId: appRow.userId,
      type: 'application',
      title: `Bewerbung aktualisiert: ${appRow.venueName}`,
      message: noteText || 'Deine Partner-Bewerbung wurde geprüft und derzeit abgelehnt.',
    });
  }

  await logAudit({
    userId: admin.id,
    action: `APPLICATION_${status.toUpperCase()}`,
    entityType: 'VenueApplication',
    entityId: id,
    changes: { venueName: appRow.venueName, notes: noteText, checklist },
    ipAddress: getClientIp(c),
  });

  return c.json({ application: updated });
});
