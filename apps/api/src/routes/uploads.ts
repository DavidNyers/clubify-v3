import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Hono } from 'hono';
import { requireRole, type AppVariables } from '../middleware/auth.js';

export const uploadRoutes = new Hono<{ Variables: AppVariables }>();

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 5 * 1024 * 1024;
export const UPLOADS_DIR = process.env.VERCEL ? '/tmp/uploads' : path.resolve(process.cwd(), 'uploads');

uploadRoutes.post('/image', requireRole('admin', 'club_owner', 'bar_owner', 'event_manager'), async (c) => {
  const body = await c.req.parseBody();
  const file = body['file'];
  if (!file || typeof file === 'string') {
    return c.json({ error: 'Kein Bild hochgeladen.' }, 400);
  }
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) return c.json({ error: 'Nur JPG, PNG oder WebP erlaubt.' }, 400);
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.byteLength > MAX_BYTES) return c.json({ error: 'Datei darf maximal 5 MB groß sein.' }, 400);

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(UPLOADS_DIR, filename), buf);
  return c.json({ url: `/uploads/${filename}` }, 201);
});
