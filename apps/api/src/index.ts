import dotenv from 'dotenv';
dotenv.config({ path: '../../.env' });
dotenv.config();
import { serve } from '@hono/node-server';
import { createApp } from './app.js';
import { initDatabase } from './db/index.js';
import { seedDatabase } from './db/seed.js';

const PORT = Number(process.env.PORT || 3010);

async function main() {
  await initDatabase();
  await seedDatabase();
  const app = createApp();

  serve({ fetch: app.fetch, port: PORT }, (info) => {
    console.log(`Clubify 2.0 API listening on http://localhost:${info.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start API server:', err);
  process.exit(1);
});
