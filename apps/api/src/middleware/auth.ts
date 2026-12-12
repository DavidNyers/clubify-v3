import type { Context, Next } from 'hono';
import { getCookie } from 'hono/cookie';
import { eq, and } from 'drizzle-orm';
import type { AllianceTier, AuthUser, UserRole } from '@clubify/shared';
import { db } from '../db/index.js';
import { users, venues, venueStaff } from '../db/schema.js';
import { verifyToken } from '../lib/crypto.js';

export const AUTH_COOKIE_NAME = 'clubify_session';

export interface AppVariables {
  user: AuthUser | null;
}

export function toAuthUser(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    role: row.role as UserRole,
    bio: row.bio,
    phone: row.phone,
    avatarUrl: row.avatarUrl,
    language: row.language as AuthUser['language'],
    theme: row.theme as AuthUser['theme'],
    referralCode: row.referralCode,
    allianceTier: (row.allianceTier as AllianceTier) || 'none',
    allianceStatus: (row.allianceStatus as AuthUser['allianceStatus']) || 'canceled',
    allianceExpiration: row.allianceExpiration,
    isAllianceGifted: Boolean(row.isAllianceGifted),
    lastLoginAt: row.lastLoginAt,
    lastActiveAt: row.lastActiveAt,
    lastLocation: row.lastLocation,
    lastLat: row.lastLat,
    lastLng: row.lastLng,
    loginCount: row.loginCount,
    bannedAt: row.bannedAt,
    createdAt: row.createdAt,
  };
}

function extractToken(c: Context): string | null {
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return getCookie(c, AUTH_COOKIE_NAME) || null;
}

export async function optionalAuth(c: Context<{ Variables: AppVariables }>, next: Next) {
  const token = extractToken(c);
  if (!token) {
    c.set('user', null);
    return next();
  }
  const payload = verifyToken(token);
  if (!payload) {
    c.set('user', null);
    return next();
  }
  const [userRow] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
  if (!userRow || userRow.bannedAt) {
    c.set('user', null);
    return next();
  }
  c.set('user', toAuthUser(userRow));
  return next();
}

export async function requireAuth(c: Context<{ Variables: AppVariables }>, next: Next) {
  const user = c.get('user');
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }
  return next();
}

export function requireRole(...roles: UserRole[]) {
  return async (c: Context<{ Variables: AppVariables }>, next: Next) => {
    const user = c.get('user');
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    if (!roles.includes(user.role)) {
      return c.json({ error: 'Forbidden' }, 403);
    }
    return next();
  };
}

export async function canManageVenue(user: AuthUser, venueId: number): Promise<boolean> {
  if (user.role === 'admin') return true;
  const [v] = await db.select().from(venues).where(eq(venues.id, venueId)).limit(1);
  return Boolean(v && v.ownerId === user.id);
}

export async function canScanVenue(user: AuthUser, venueId: number): Promise<boolean> {
  if (user.role === 'admin' || user.role === 'event_manager') return true;
  if (await canManageVenue(user, venueId)) return true;
  const [staffRow] = await db
    .select()
    .from(venueStaff)
    .where(and(eq(venueStaff.venueId, venueId), eq(venueStaff.userId, user.id)))
    .limit(1);
  return Boolean(staffRow);
}

export function getClientIp(c: Context): string {
  return (
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ||
    c.req.header('x-real-ip') ||
    '127.0.0.1'
  );
}
