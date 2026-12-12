import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema.js';

// On Vercel (read-only FS) fall back to /tmp until a Turso DATABASE_URL is configured.
const rawUrl =
  process.env.DATABASE_URL || (process.env.VERCEL ? 'file:/tmp/clubify.db' : 'file:./data/clubify.db');

function ensureLocalDir(url: string) {
  if (!url.startsWith('file:')) return;
  const filePath = url.replace(/^file:/, '');
  if (filePath === ':memory:') return;
  const dir = path.dirname(path.resolve(process.cwd(), filePath));
  fs.mkdirSync(dir, { recursive: true });
}

ensureLocalDir(rawUrl);

export const libsqlClient: Client = createClient({
  url: rawUrl,
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});

export const db = drizzle(libsqlClient, { schema });

const INIT_STATEMENTS = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    username TEXT UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    bio TEXT,
    phone TEXT,
    avatar_url TEXT,
    language TEXT NOT NULL DEFAULT 'de',
    theme TEXT NOT NULL DEFAULT 'dark',
    referral_code TEXT UNIQUE,
    alliance_tier TEXT NOT NULL DEFAULT 'none',
    alliance_status TEXT NOT NULL DEFAULT 'canceled',
    alliance_expiration TEXT,
    alliance_joined_at TEXT,
    is_alliance_gifted INTEGER NOT NULL DEFAULT 0,
    last_login_at TEXT,
    last_active_at TEXT,
    last_location TEXT,
    last_lat REAL,
    last_lng REAL,
    login_count INTEGER NOT NULL DEFAULT 0,
    banned_at TEXT,
    banned_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS venues (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL DEFAULT 'club',
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    country TEXT NOT NULL DEFAULT 'AT',
    lat REAL,
    lng REAL,
    capacity INTEGER DEFAULT 400,
    price_level INTEGER NOT NULL DEFAULT 2,
    min_age INTEGER NOT NULL DEFAULT 18,
    dresscode TEXT DEFAULT 'Smart Casual',
    music_genres TEXT NOT NULL DEFAULT '[]',
    drink_types TEXT NOT NULL DEFAULT '[]',
    phone TEXT,
    website TEXT,
    instagram TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    crowd_level TEXT NOT NULL DEFAULT 'busy',
    wait_minutes INTEGER NOT NULL DEFAULT 10,
    show_zones INTEGER NOT NULL DEFAULT 1,
    alliance_active INTEGER NOT NULL DEFAULT 0,
    opening_hours TEXT DEFAULT '{}',
    happy_hour TEXT,
    logo_url TEXT,
    cover_image_url TEXT,
    gallery TEXT DEFAULT '[]',
    translations TEXT NOT NULL DEFAULT '{}',
    view_count INTEGER NOT NULL DEFAULT 0,
    pricing_enabled INTEGER NOT NULL DEFAULT 1,
    deleted_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE INDEX IF NOT EXISTS venues_city_idx ON venues(city);`,
  `CREATE INDEX IF NOT EXISTS venues_status_idx ON venues(status);`,
  `CREATE INDEX IF NOT EXISTS venues_kind_idx ON venues(kind);`,
  `CREATE TABLE IF NOT EXISTS bottle_packages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price_cents INTEGER NOT NULL,
    min_spend_cents INTEGER NOT NULL DEFAULT 0,
    max_guests INTEGER NOT NULL DEFAULT 6,
    includes TEXT NOT NULL DEFAULT '[]',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS venue_zones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#ec4899',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS venue_tables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    zone_id INTEGER REFERENCES venue_zones(id) ON DELETE SET NULL,
    label TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 4,
    min_spend_cents INTEGER NOT NULL DEFAULT 0,
    pos_x INTEGER NOT NULL DEFAULT 20,
    pos_y INTEGER NOT NULL DEFAULT 20,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    table_id INTEGER REFERENCES venue_tables(id) ON DELETE SET NULL,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reserved_date TEXT NOT NULL,
    reserved_time TEXT NOT NULL,
    guest_count INTEGER NOT NULL DEFAULT 4,
    duration_minutes INTEGER NOT NULL DEFAULT 120,
    status TEXT NOT NULL DEFAULT 'confirmed',
    source TEXT NOT NULL DEFAULT 'app',
    contact_name TEXT NOT NULL,
    contact_email TEXT,
    contact_phone TEXT,
    notes TEXT,
    qr_code_token TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS venue_applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    venue_name TEXT NOT NULL,
    venue_type TEXT NOT NULL,
    location_address TEXT NOT NULL,
    location_city TEXT NOT NULL,
    capacity_info TEXT,
    website_url TEXT,
    social_media_url TEXT,
    contact_name TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    admin_notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL,
    body TEXT NOT NULL,
    edit_history TEXT NOT NULL DEFAULT '[]',
    approved INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS reviews_user_venue_uniq ON reviews(user_id, venue_id);`,
  `CREATE TABLE IF NOT EXISTS review_likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS review_likes_uniq ON review_likes(user_id, review_id);`,
  `CREATE TABLE IF NOT EXISTS review_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'visible',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    target_type TEXT NOT NULL,
    target_id INTEGER NOT NULL,
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS user_favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS favorites_user_venue_uniq ON user_favorites(user_id, venue_id);`,
  `CREATE TABLE IF NOT EXISTS venue_staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    staff_role TEXT NOT NULL DEFAULT 'door',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS venue_staff_uniq ON venue_staff(venue_id, user_id);`,
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    organizer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    start_time TEXT NOT NULL,
    end_time TEXT,
    cover_image_url TEXT,
    status TEXT NOT NULL DEFAULT 'published',
    verification_status TEXT NOT NULL DEFAULT 'approved',
    min_age INTEGER,
    genre TEXT,
    lineup TEXT NOT NULL DEFAULT '[]',
    dresscode TEXT,
    featured INTEGER NOT NULL DEFAULT 0,
    waitlist_enabled INTEGER NOT NULL DEFAULT 1,
    translations TEXT NOT NULL DEFAULT '{}',
    view_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE INDEX IF NOT EXISTS events_start_idx ON events(start_time);`,
  `CREATE INDEX IF NOT EXISTS events_venue_idx ON events(venue_id);`,
  `CREATE TABLE IF NOT EXISTS waitlist_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE UNIQUE INDEX IF NOT EXISTS waitlist_event_user_uniq ON waitlist_entries(event_id, user_id);`,
  `CREATE TABLE IF NOT EXISTS ticket_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price_cents INTEGER NOT NULL DEFAULT 0,
    quantity INTEGER NOT NULL DEFAULT 100,
    sold_count INTEGER NOT NULL DEFAULT 0,
    stripe_price_id TEXT,
    available INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
    ticket_category_id INTEGER REFERENCES ticket_categories(id) ON DELETE SET NULL,
    bottle_package_id INTEGER REFERENCES bottle_packages(id) ON DELETE SET NULL,
    promoter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    type TEXT NOT NULL DEFAULT 'ticket',
    status TEXT NOT NULL DEFAULT 'pending',
    quantity INTEGER NOT NULL DEFAULT 1,
    guest_count INTEGER,
    booking_date TEXT,
    total_amount_cents INTEGER NOT NULL DEFAULT 0,
    platform_fee_cents INTEGER NOT NULL DEFAULT 0,
    organizer_amount_cents INTEGER NOT NULL DEFAULT 0,
    promoter_commission_cents INTEGER NOT NULL DEFAULT 0,
    stripe_checkout_session_id TEXT,
    stripe_payment_intent_id TEXT,
    qr_code_token TEXT NOT NULL UNIQUE,
    paid_at TEXT,
    scanned_at TEXT,
    scanned_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    refunded_at TEXT,
    paid_out_at TEXT,
    payout_reference TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings(user_id);`,
  `CREATE INDEX IF NOT EXISTS bookings_venue_idx ON bookings(venue_id);`,
  `CREATE INDEX IF NOT EXISTS bookings_status_idx ON bookings(status);`,
  `CREATE TABLE IF NOT EXISTS fraud_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
    attempted_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    qr_token TEXT,
    reason TEXT NOT NULL,
    ip_address TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL DEFAULT 'info',
    title TEXT NOT NULL,
    message TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS alliance_benefit_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    base_points INTEGER NOT NULL DEFAULT 10,
    category TEXT NOT NULL DEFAULT 'other',
    estimated_retail_cents INTEGER NOT NULL DEFAULT 500
  );`,
  `CREATE TABLE IF NOT EXISTS alliance_venue_benefits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    benefit_type_id INTEGER NOT NULL REFERENCES alliance_benefit_types(id) ON DELETE CASCADE,
    required_tier INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    custom_description TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS alliance_redemptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    benefit_id INTEGER REFERENCES alliance_venue_benefits(id) ON DELETE SET NULL,
    points_awarded INTEGER NOT NULL DEFAULT 10,
    redeemed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS venue_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    stripe_subscription_id TEXT,
    plan_name TEXT NOT NULL DEFAULT 'basic',
    status TEXT NOT NULL DEFAULT 'active',
    starts_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ends_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS promotions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    price_cents INTEGER NOT NULL DEFAULT 9900,
    starts_at TEXT NOT NULL,
    ends_at TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'string',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id INTEGER,
    changes TEXT,
    ip_address TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE INDEX IF NOT EXISTS audit_created_idx ON audit_logs(created_at);`,
  `CREATE TABLE IF NOT EXISTS table_splits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    token TEXT NOT NULL UNIQUE,
    host_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    total_cents INTEGER NOT NULL,
    split_count INTEGER NOT NULL DEFAULT 4,
    per_person_cents INTEGER NOT NULL,
    booking_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS table_split_shares (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    split_id INTEGER NOT NULL REFERENCES table_splits(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    guest_name TEXT NOT NULL,
    guest_email TEXT,
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid',
    qr_code_token TEXT NOT NULL UNIQUE,
    paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS crew_checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
    crew_code TEXT,
    vibe_note TEXT,
    current_track TEXT,
    going_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS flash_deals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id INTEGER NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    discount_label TEXT NOT NULL,
    max_claims INTEGER NOT NULL DEFAULT 30,
    claimed_count INTEGER NOT NULL DEFAULT 0,
    starts_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT NOT NULL,
    translations TEXT NOT NULL DEFAULT '{}',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
];

let initialized = false;

export async function initDatabase(client: Client = libsqlClient) {
  if (initialized && client === libsqlClient) return;
  for (const stmt of INIT_STATEMENTS) {
    await client.execute(stmt);
  }
  if (rawUrl.startsWith('file:') && rawUrl !== 'file::memory:') {
    await client.execute('PRAGMA journal_mode = WAL;');
  }
  await client.execute({
    sql: `INSERT OR IGNORE INTO settings (key, value, type) VALUES ('revenue_split', '80', 'integer')`,
    args: [],
  });
  if (client === libsqlClient) {
    initialized = true;
  }
}
