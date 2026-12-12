import { Hono } from 'hono';
import { setCookie, deleteCookie } from 'hono/cookie';
import { eq } from 'drizzle-orm';
import { loginSchema, registerSchema } from '@clubify/shared';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { generateReferralCode, hashPassword, signToken, verifyPassword } from '../lib/crypto.js';
import { AUTH_COOKIE_NAME, toAuthUser, getClientIp, type AppVariables } from '../middleware/auth.js';
import { logAudit } from '../lib/audit.js';

export const authRoutes = new Hono<{ Variables: AppVariables }>();

function attachSessionCookie(c: any, token: string, remember = true) {
  setCookie(c, AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: remember ? 60 * 60 * 24 * 14 : 60 * 60 * 12,
  });
}

authRoutes.post('/register', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { name, email, password, role, language } = parsed.data;

  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing) {
    return c.json({ error: 'E-Mail-Adresse ist bereits registriert.' }, 409);
  }

  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      passwordHash,
      role,
      language: language || 'de',
      theme: 'dark',
      referralCode: generateReferralCode(name),
      lastLoginAt: now,
    })
    .returning();

  const token = signToken(created.id, created.role);
  attachSessionCookie(c, token, true);

  await logAudit({
    userId: created.id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: created.id,
    changes: { role: created.role },
    ipAddress: getClientIp(c),
  });

  return c.json({ user: toAuthUser(created), token }, 201);
});

authRoutes.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Bitte E-Mail und Passwort angeben.' }, 400);
  }

  const { email, password, remember } = parsed.data;
  const [userRow] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!userRow) {
    return c.json({ error: 'Ungültige Zugangsdaten.' }, 401);
  }
  if (userRow.bannedAt) {
    return c.json({ error: 'Dieser Account wurde gesperrt.' }, 403);
  }

  const valid = await verifyPassword(password, userRow.passwordHash);
  if (!valid) {
    return c.json({ error: 'Ungültige Zugangsdaten.' }, 401);
  }

  const now = new Date().toISOString();
  const [updated] = await db
    .update(users)
    .set({ lastLoginAt: now, updatedAt: now })
    .where(eq(users.id, userRow.id))
    .returning();

  const token = signToken(updated.id, updated.role);
  attachSessionCookie(c, token, remember ?? true);

  return c.json({ user: toAuthUser(updated), token });
});

authRoutes.post('/logout', async (c) => {
  deleteCookie(c, AUTH_COOKIE_NAME, { path: '/' });
  return c.json({ ok: true });
});

authRoutes.get('/me', async (c) => {
  const user = c.get('user');
  if (!user) return c.json({ user: null }, 200);
  return c.json({ user });
});
