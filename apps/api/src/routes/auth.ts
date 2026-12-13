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

  const { name, email, password, language } = parsed.data;
  // Partners must apply via /api/v1/applications and be approved by an admin
  const role = 'user' as const;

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

authRoutes.get('/providers', (c) => {
  return c.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    apple: Boolean(process.env.APPLE_CLIENT_ID),
  });
});

authRoutes.get('/google', (c) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const appUrl = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');
  if (!clientId) {
    return c.redirect(`${appUrl}/login?oauth=google_unconfigured`);
  }
  const redirectUri = `${appUrl}/api/v1/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'select_account',
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

authRoutes.get('/google/callback', async (c) => {
  const code = c.req.query('code');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');

  if (!code || !clientId || !clientSecret) {
    return c.redirect(`${appUrl}/login?oauth=error`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/v1/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    const tokenJson: any = await tokenRes.json();
    if (!tokenJson.access_token) return c.redirect(`${appUrl}/login?oauth=error`);

    const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    const profile: any = await userRes.json();
    const email = String(profile.email || '').trim().toLowerCase();
    const name = String(profile.name || email.split('@')[0] || 'Clubify Guest').trim();
    if (!email) return c.redirect(`${appUrl}/login?oauth=error`);

    let [userRow] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const now = new Date().toISOString();
    if (!userRow) {
      const passwordHash = await hashPassword(`google_${Date.now()}_${Math.random()}`);
      [userRow] = await db
        .insert(users)
        .values({
          name,
          email,
          avatarUrl: profile.picture || null,
          passwordHash,
          role: 'user',
          language: 'de',
          theme: 'dark',
          referralCode: generateReferralCode(name),
          lastLoginAt: now,
        })
        .returning();
    } else {
      [userRow] = await db
        .update(users)
        .set({ lastLoginAt: now, avatarUrl: userRow.avatarUrl || profile.picture || null, updatedAt: now })
        .where(eq(users.id, userRow.id))
        .returning();
    }

    const token = signToken(userRow.id, userRow.role);
    attachSessionCookie(c, token, true);
    return c.redirect(`${appUrl}/`);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    return c.redirect(`${appUrl}/login?oauth=error`);
  }
});

authRoutes.post('/forgot-password', async (c) => {
  const body = await c.req.json().catch(() => null);
  const email = String(body?.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return c.json({ error: 'Bitte eine gültige E-Mail-Adresse eingeben.' }, 400);
  }
  await logAudit({
    userId: null,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'User',
    entityId: null,
    changes: { email },
    ipAddress: getClientIp(c),
  });
  return c.json({
    ok: true,
    message: 'Falls ein Account mit dieser E-Mail existiert, wurde ein Reset-Link vorbereitet.',
  });
});
