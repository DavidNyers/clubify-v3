import type { IncomingMessage, ServerResponse } from 'node:http';
import { handle } from '@hono/node-server/vercel';
import { createApp } from './app.js';
import { seedDatabase } from './db/seed.js';

/**
 * Vercel Serverless Entry (Build Output API).
 * Initialises schema + seed data once per cold start, then serves the Hono app.
 */
const app = createApp();
const honoHandler = handle(app);

let ready: Promise<void> | null = null;

function ensureReady() {
  if (!ready) {
    ready = seedDatabase().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureReady();
  } catch (err) {
    console.error('Clubify API init failed:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Datenbank konnte nicht initialisiert werden.' }));
    return;
  }
  return honoHandler(req, res);
}
