import { Hono } from 'hono';
import { desc, eq } from 'drizzle-orm';
import {
  reservationCreateSchema,
  reservationStatusSchema,
  venueTableCreateSchema,
  venueZoneCreateSchema,
} from '@clubify/shared';
import { db } from '../db/index.js';
import { notifications, reservations, venues, venueTables, venueZones } from '../db/schema.js';
import { canManageVenue, getClientIp, requireAuth, requireRole, type AppVariables } from '../middleware/auth.js';
import { randomToken } from '../lib/slug.js';
import { logAudit } from '../lib/audit.js';

export const tableRoutes = new Hono<{ Variables: AppVariables }>();

tableRoutes.get('/my-reservations', requireAuth, async (c) => {
  const user = c.get('user')!;
  const [rows, allVenues, allTables] = await Promise.all([
    db.select().from(reservations).where(eq(reservations.userId, user.id)).orderBy(desc(reservations.createdAt)),
    db.select().from(venues),
    db.select().from(venueTables),
  ]);
  const vMap = new Map(allVenues.map((v) => [v.id, v]));
  const tMap = new Map(allTables.map((t) => [t.id, t]));

  return c.json({
    reservations: rows.map((r) => ({
      ...r,
      venueName: vMap.get(r.venueId)?.name || '',
      venueSlug: vMap.get(r.venueId)?.slug || '',
      venueKind: vMap.get(r.venueId)?.kind || 'club',
      tableLabel: r.tableId ? tMap.get(r.tableId)?.label || null : null,
    })),
  });
});

tableRoutes.get('/venue/:venueId', async (c) => {
  const venueId = Number(c.req.param('venueId'));
  const dateFilter = c.req.query('date');
  const user = c.get('user');

  const [zones, tables, resRows] = await Promise.all([
    db.select().from(venueZones).where(eq(venueZones.venueId, venueId)),
    db.select().from(venueTables).where(eq(venueTables.venueId, venueId)),
    db.select().from(reservations).where(eq(reservations.venueId, venueId)).orderBy(desc(reservations.createdAt)),
  ]);

  const zMap = new Map(zones.map((z) => [z.id, z]));
  const tMap = new Map(tables.map((t) => [t.id, t]));
  const isOwner = user ? await canManageVenue(user, venueId) : false;

  const filteredRes = dateFilter ? resRows.filter((r) => r.reservedDate === dateFilter) : resRows;

  return c.json({
    zones,
    tables: tables.map((t) => ({
      ...t,
      zoneName: t.zoneId ? zMap.get(t.zoneId)?.name || 'Main' : 'Main',
      zoneColor: t.zoneId ? zMap.get(t.zoneId)?.color || '#8b5cf6' : '#8b5cf6',
    })),
    reservations: isOwner
      ? filteredRes.map((r) => {
          const tbl = r.tableId ? tMap.get(r.tableId) : undefined;
          const zone = tbl?.zoneId ? zMap.get(tbl.zoneId) : undefined;
          return {
            ...r,
            tableLabel: tbl?.label || null,
            zoneName: zone?.name || null,
          };
        })
      : [],
  });
});

tableRoutes.post('/venue/:venueId/zones', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('venueId'));
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = venueZoneCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültige Zone.' }, 400);

  const [zone] = await db.insert(venueZones).values({ venueId, ...parsed.data }).returning();
  return c.json({ zone }, 201);
});

tableRoutes.delete('/zones/:id', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const id = Number(c.req.param('id'));
  await db.delete(venueZones).where(eq(venueZones.id, id));
  return c.json({ ok: true });
});

tableRoutes.post('/venue/:venueId/tables', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const venueId = Number(c.req.param('venueId'));
  if (!(await canManageVenue(user, venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = venueTableCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Ungültiger Tisch.' }, 400);

  const [table] = await db
    .insert(venueTables)
    .values({
      venueId,
      label: parsed.data.label,
      capacity: parsed.data.capacity,
      zoneId: parsed.data.zoneId ?? null,
      minSpendCents: parsed.data.minSpendCents,
    })
    .returning();
  return c.json({ table }, 201);
});

tableRoutes.delete('/tables/:id', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const id = Number(c.req.param('id'));
  await db.delete(venueTables).where(eq(venueTables.id, id));
  return c.json({ ok: true });
});

// Guest or Walk-in Reservation
tableRoutes.post('/venue/:venueId/reserve', async (c) => {
  const user = c.get('user');
  const venueId = Number(c.req.param('venueId'));
  const parsed = reservationCreateSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Bitte alle Pflichtfelder ausfüllen.' }, 400);
  }

  const [venueRow] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  if (!venueRow) return c.json({ error: 'Location nicht gefunden.' }, 404);

  // Enforce opening days & opening hours for online guest reservations
  if (parsed.data.source !== 'walk-in' && venueRow.openingHours) {
    try {
      const hours = JSON.parse(venueRow.openingHours) as Record<
        string,
        { open?: boolean; startTime?: string; endTime?: string }
      >;
      const dayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const [y, m, d] = parsed.data.reservedDate.split('-').map(Number);
      const dateObj = new Date(y, (m || 1) - 1, d || 1);
      const sched = hours[dayKeys[dateObj.getDay()]];
      if (sched && !sched.open) {
        return c.json({ error: 'Die Location hat an diesem Tag geschlossen.' }, 400);
      }
      if (sched?.open && sched.startTime && sched.endTime) {
        const toMin = (t: string) => {
          const [hh, mm] = t.split(':').map(Number);
          return (hh || 0) * 60 + (mm || 0);
        };
        const start = toMin(sched.startTime);
        let end = toMin(sched.endTime);
        let reqMin = toMin(parsed.data.reservedTime);
        if (end <= start) {
          end += 1440;
          if (reqMin < start) reqMin += 1440;
        }
        if (reqMin < start || reqMin >= end) {
          return c.json(
            { error: `Reservierungen sind an diesem Tag nur zwischen ${sched.startTime} und ${sched.endTime} Uhr möglich.` },
            400
          );
        }
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const [created] = await db
    .insert(reservations)
    .values({
      venueId,
      tableId: parsed.data.tableId ?? null,
      userId: user?.id ?? null,
      reservedDate: parsed.data.reservedDate,
      reservedTime: parsed.data.reservedTime,
      guestCount: parsed.data.guestCount,
      durationMinutes: parsed.data.durationMinutes,
      status: parsed.data.source === 'walk-in' ? 'seated' : 'confirmed',
      source: parsed.data.source,
      contactName: parsed.data.contactName,
      contactEmail: parsed.data.contactEmail || null,
      contactPhone: parsed.data.contactPhone || null,
      notes: parsed.data.notes || null,
      qrCodeToken: randomToken(),
    })
    .returning();

  if (user) {
    await db.insert(notifications).values({
      userId: user.id,
      type: 'reservation',
      title: `Tisch reserviert: ${venueRow.name}`,
      message: `${parsed.data.reservedDate} um ${parsed.data.reservedTime} Uhr (${parsed.data.guestCount} Gäste)`,
    });
  }

  await logAudit({
    userId: user?.id ?? null,
    action: 'TABLE_RESERVED',
    entityType: 'Reservation',
    entityId: created.id,
    changes: { venueId, guestCount: created.guestCount, source: created.source },
    ipAddress: getClientIp(c),
  });

  return c.json({ reservation: created }, 201);
});

tableRoutes.patch('/reservations/:id', requireRole('admin', 'club_owner', 'bar_owner'), async (c) => {
  const user = c.get('user')!;
  const id = Number(c.req.param('id'));
  const [existing] = await db.select().from(reservations).where(eq(reservations.id, id)).limit(1);
  if (!existing) return c.json({ error: 'Not found' }, 404);
  if (!(await canManageVenue(user, existing.venueId))) return c.json({ error: 'Forbidden' }, 403);

  const parsed = reservationStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid status' }, 400);

  const [updated] = await db
    .update(reservations)
    .set({
      status: parsed.data.status,
      tableId: parsed.data.tableId !== undefined ? parsed.data.tableId : existing.tableId,
    })
    .where(eq(reservations.id, id))
    .returning();

  return c.json({ reservation: updated });
});
