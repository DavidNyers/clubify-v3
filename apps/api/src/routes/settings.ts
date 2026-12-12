import { Hono } from 'hono';
import { and, eq, ne } from 'drizzle-orm';
import { updateLanguageSchema, updateProfileSchema, updateThemeSchema } from '@clubify/shared';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { hashPassword } from '../lib/crypto.js';
import { requireAuth, toAuthUser, type AppVariables } from '../middleware/auth.js';

export const settingsRoutes = new Hono<{ Variables: AppVariables }>();

settingsRoutes.use('*', requireAuth);

settingsRoutes.patch('/profile', async (c) => {
  const user = c.get('user')!;
  const parsed = updateProfileSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);

  const { name, username, bio, phone, email, password } = parsed.data;
  const [conflict] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, email), ne(users.id, user.id)))
    .limit(1);
  if (conflict) return c.json({ error: 'E-Mail wird bereits verwendet.' }, 409);

  const updateValues: Partial<typeof users.$inferInsert> = {
    name,
    username: username || null,
    bio: bio || null,
    phone: phone || null,
    email,
    updatedAt: new Date().toISOString(),
  };
  if (password && password.length >= 8) {
    updateValues.passwordHash = await hashPassword(password);
  }

  const [updated] = await db.update(users).set(updateValues).where(eq(users.id, user.id)).returning();
  return c.json({ user: toAuthUser(updated) });
});

settingsRoutes.patch('/theme', async (c) => {
  const user = c.get('user')!;
  const parsed = updateThemeSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid theme' }, 400);
  const [updated] = await db
    .update(users)
    .set({ theme: parsed.data.theme, updatedAt: new Date().toISOString() })
    .where(eq(users.id, user.id))
    .returning();
  return c.json({ user: toAuthUser(updated) });
});

settingsRoutes.patch('/language', async (c) => {
  const user = c.get('user')!;
  const parsed = updateLanguageSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: 'Invalid language' }, 400);
  const [updated] = await db
    .update(users)
    .set({ language: parsed.data.language, updatedAt: new Date().toISOString() })
    .where(eq(users.id, user.id))
    .returning();
  return c.json({ user: toAuthUser(updated) });
});
