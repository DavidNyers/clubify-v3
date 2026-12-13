import fs from 'node:fs/promises';
import path from 'node:path';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { optionalAuth, type AppVariables } from './middleware/auth.js';
import { authRoutes } from './routes/auth.js';
import { settingsRoutes } from './routes/settings.js';
import { publicRoutes } from './routes/public.js';
import { venueRoutes } from './routes/venues.js';
import { eventRoutes } from './routes/events.js';
import { bookingRoutes } from './routes/bookings.js';
import { tableRoutes } from './routes/tables.js';
import { allianceRoutes } from './routes/alliance.js';
import { applicationRoutes } from './routes/applications.js';
import { webhookRoutes } from './routes/webhooks.js';
import { organizerRoutes } from './routes/organizer.js';
import { promoterRoutes } from './routes/promoter.js';
import { adminRoutes } from './routes/admin.js';
import { uploadRoutes, UPLOADS_DIR } from './routes/uploads.js';
import { socialRoutes } from './routes/phase2.js';
import { translateRoutes } from './routes/translate.js';
import { walletRoutes } from './routes/wallet.js';

export function createApp() {
  const app = new Hono<{ Variables: AppVariables }>();

  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (!origin) return '*';
        const allowed = (process.env.CORS_ORIGIN || 'http://localhost:5173')
          .split(',')
          .map((s) => s.trim());
        if (
          allowed.includes(origin) ||
          origin.startsWith('http://localhost:') ||
          origin.startsWith('http://127.0.0.1:') ||
          origin.startsWith('capacitor://') ||
          origin.startsWith('ionic://')
        ) {
          return origin;
        }
        return allowed[0] || origin;
      },
      credentials: true,
      allowHeaders: ['Content-Type', 'Authorization'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.get('/uploads/:filename', async (c) => {
    const filename = path.basename(c.req.param('filename'));
    const fullPath = path.join(UPLOADS_DIR, filename);
    try {
      const data = await fs.readFile(fullPath);
      const ext = path.extname(filename).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return new Response(data, {
        headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000' },
      });
    } catch {
      return c.json({ error: 'File not found' }, 404);
    }
  });

  app.get('/api/v1/health', (c) => c.json({ status: 'ok', service: 'clubify-api', version: '3.0.0' }));

  // Public Webhooks BEFORE auth middleware
  app.route('/api/v1/webhooks', webhookRoutes);

  app.use('/api/v1/*', optionalAuth);

  app.route('/api/v1/auth', authRoutes);
  app.route('/api/v1/settings', settingsRoutes);
  app.route('/api/v1/public', publicRoutes);
  app.route('/api/v1/venues', venueRoutes);
  app.route('/api/v1/events', eventRoutes);
  app.route('/api/v1/bookings', bookingRoutes);
  app.route('/api/v1/tables', tableRoutes);
  app.route('/api/v1/alliance', allianceRoutes);
  app.route('/api/v1/applications', applicationRoutes);
  app.route('/api/v1/organizer', organizerRoutes);
  app.route('/api/v1/promoter', promoterRoutes);
  app.route('/api/v1/admin', adminRoutes);
  app.route('/api/v1/uploads', uploadRoutes);
  app.route('/api/v1/social', socialRoutes);
  app.route('/api/v1/translate', translateRoutes);
  app.route('/api/v1/wallet', walletRoutes);

  app.onError((err, c) => {
    console.error('API Error:', err);
    return c.json({ error: 'Interner Serverfehler.' }, 500);
  });

  return app;
}
