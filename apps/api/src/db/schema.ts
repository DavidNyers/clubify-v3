import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  username: text('username').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('user'), // admin|moderator|club_owner|bar_owner|event_manager|bouncer|promoter|user
  bio: text('bio'),
  phone: text('phone'),
  avatarUrl: text('avatar_url'),
  language: text('language').notNull().default('de'),
  theme: text('theme').notNull().default('dark'),
  referralCode: text('referral_code').unique(),
  // Clubify Alliance membership
  allianceTier: text('alliance_tier').notNull().default('none'), // none|explorer|premium|elite
  allianceStatus: text('alliance_status').notNull().default('canceled'), // active|canceled|past_due
  allianceExpiration: text('alliance_expiration'),
  allianceJoinedAt: text('alliance_joined_at'),
  isAllianceGifted: integer('is_alliance_gifted', { mode: 'boolean' }).notNull().default(false),
  // Live location & activity tracking (Admin Live Monitor)
  lastLoginAt: text('last_login_at'),
  lastActiveAt: text('last_active_at'),
  lastLocation: text('last_location'),
  lastLat: real('last_lat'),
  lastLng: real('last_lng'),
  loginCount: integer('login_count').notNull().default(0),
  bannedAt: text('banned_at'),
  bannedReason: text('banned_reason'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const venues = sqliteTable(
  'venues',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    ownerId: integer('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull().default('club'), // club|bar
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    address: text('address').notNull(),
    city: text('city').notNull(),
    country: text('country').notNull().default('AT'),
    lat: real('lat'),
    lng: real('lng'),
    capacity: integer('capacity').default(400),
    priceLevel: integer('price_level').notNull().default(2),
    minAge: integer('min_age').notNull().default(18),
    dresscode: text('dresscode').default('Smart Casual'),
    musicGenres: text('music_genres').notNull().default('[]'),
    drinkTypes: text('drink_types').notNull().default('[]'),
    phone: text('phone'),
    website: text('website'),
    instagram: text('instagram'),
    status: text('status').notNull().default('pending'), // pending|active|rejected|suspended
    crowdLevel: text('crowd_level').notNull().default('busy'), // chill|busy|packed|full
    waitMinutes: integer('wait_minutes').notNull().default(10),
    showZones: integer('show_zones', { mode: 'boolean' }).notNull().default(true),
    allianceActive: integer('alliance_active', { mode: 'boolean' }).notNull().default(false),
    openingHours: text('opening_hours').default('{}'),
    happyHour: text('happy_hour'),
    logoUrl: text('logo_url'),
    coverImageUrl: text('cover_image_url'),
    gallery: text('gallery').default('[]'),
    translations: text('translations').notNull().default('{}'),
    viewCount: integer('view_count').notNull().default(0),
    pricingEnabled: integer('pricing_enabled', { mode: 'boolean' }).notNull().default(true),
    deletedAt: text('deleted_at'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('venues_city_idx').on(table.city),
    index('venues_status_idx').on(table.status),
    index('venues_kind_idx').on(table.kind),
  ]
);

export const bottlePackages = sqliteTable('bottle_packages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  priceCents: integer('price_cents').notNull(),
  minSpendCents: integer('min_spend_cents').notNull().default(0),
  maxGuests: integer('max_guests').notNull().default(6),
  includes: text('includes').notNull().default('[]'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const venueZones = sqliteTable('venue_zones', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  color: text('color').notNull().default('#ec4899'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const venueTables = sqliteTable('venue_tables', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  zoneId: integer('zone_id').references(() => venueZones.id, { onDelete: 'set null' }),
  label: text('label').notNull(),
  capacity: integer('capacity').notNull().default(4),
  minSpendCents: integer('min_spend_cents').notNull().default(0),
  posX: integer('pos_x').notNull().default(20),
  posY: integer('pos_y').notNull().default(20),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const reservations = sqliteTable('reservations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  tableId: integer('table_id').references(() => venueTables.id, { onDelete: 'set null' }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  reservedDate: text('reserved_date').notNull(),
  reservedTime: text('reserved_time').notNull(),
  guestCount: integer('guest_count').notNull().default(4),
  durationMinutes: integer('duration_minutes').notNull().default(120),
  status: text('status').notNull().default('confirmed'), // pending|confirmed|seated|completed|no_show|cancelled
  source: text('source').notNull().default('app'), // app|google|walk-in
  contactName: text('contact_name').notNull(),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  notes: text('notes'),
  qrCodeToken: text('qr_code_token').notNull().unique(),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const venueApplications = sqliteTable('venue_applications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  venueName: text('venue_name').notNull(),
  venueType: text('venue_type').notNull(), // club|bar|organizer
  locationAddress: text('location_address').notNull(),
  locationCity: text('location_city').notNull(),
  capacityInfo: text('capacity_info'),
  websiteUrl: text('website_url'),
  socialMediaUrl: text('social_media_url'),
  contactName: text('contact_name').notNull(),
  contactEmail: text('contact_email').notNull(),
  contactPhone: text('contact_phone'),
  status: text('status').notNull().default('pending'), // pending|approved|rejected
  adminNotes: text('admin_notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const reviews = sqliteTable(
  'reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    venueId: integer('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    editHistory: text('edit_history').notNull().default('[]'),
    approved: integer('approved', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex('reviews_user_venue_uniq').on(table.userId, table.venueId)]
);

export const reviewLikes = sqliteTable(
  'review_likes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    reviewId: integer('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex('review_likes_uniq').on(table.userId, table.reviewId)]
);

export const reviewComments = sqliteTable('review_comments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reviewId: integer('review_id')
    .notNull()
    .references(() => reviews.id, { onDelete: 'cascade' }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  status: text('status').notNull().default('visible'), // visible|hidden|flagged
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const reports = sqliteTable('reports', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  reporterId: integer('reporter_id').references(() => users.id, { onDelete: 'set null' }),
  targetType: text('target_type').notNull(), // review|comment|club|bar|event|user
  targetId: integer('target_id').notNull(),
  reason: text('reason').notNull(),
  description: text('description'),
  status: text('status').notNull().default('open'), // open|resolved|dismissed
  resolvedBy: integer('resolved_by').references(() => users.id, { onDelete: 'set null' }),
  resolvedAt: text('resolved_at'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const userFavorites = sqliteTable(
  'user_favorites',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    venueId: integer('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex('favorites_user_venue_uniq').on(table.userId, table.venueId)]
);

export const venueStaff = sqliteTable(
  'venue_staff',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    venueId: integer('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    staffRole: text('staff_role').notNull().default('door'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex('venue_staff_uniq').on(table.venueId, table.userId)]
);

export const events = sqliteTable(
  'events',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    venueId: integer('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    organizerId: integer('organizer_id').references(() => users.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    startTime: text('start_time').notNull(),
    endTime: text('end_time'),
    coverImageUrl: text('cover_image_url'),
    status: text('status').notNull().default('published'), // draft|published|cancelled
    verificationStatus: text('verification_status').notNull().default('approved'), // approved|pending|rejected
    minAge: integer('min_age'),
    genre: text('genre'),
    lineup: text('lineup').notNull().default('[]'),
    dresscode: text('dresscode'),
    featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
    waitlistEnabled: integer('waitlist_enabled', { mode: 'boolean' }).notNull().default(true),
    translations: text('translations').notNull().default('{}'),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('events_start_idx').on(table.startTime), index('events_venue_idx').on(table.venueId)]
);

export const waitlistEntries = sqliteTable(
  'waitlist_entries',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    eventId: integer('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    notified: integer('notified', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex('waitlist_event_user_uniq').on(table.eventId, table.userId)]
);

export const ticketCategories = sqliteTable('ticket_categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  eventId: integer('event_id')
    .notNull()
    .references(() => events.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  priceCents: integer('price_cents').notNull().default(0),
  quantity: integer('quantity').notNull().default(100),
  soldCount: integer('sold_count').notNull().default(0),
  stripePriceId: text('stripe_price_id'),
  available: integer('available', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const bookings = sqliteTable(
  'bookings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    venueId: integer('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    eventId: integer('event_id').references(() => events.id, { onDelete: 'set null' }),
    ticketCategoryId: integer('ticket_category_id').references(() => ticketCategories.id, {
      onDelete: 'set null',
    }),
    bottlePackageId: integer('bottle_package_id').references(() => bottlePackages.id, {
      onDelete: 'set null',
    }),
    promoterId: integer('promoter_id').references(() => users.id, { onDelete: 'set null' }),
    type: text('type').notNull().default('ticket'),
    status: text('status').notNull().default('pending'),
    quantity: integer('quantity').notNull().default(1),
    guestCount: integer('guest_count'),
    bookingDate: text('booking_date'),
    totalAmountCents: integer('total_amount_cents').notNull().default(0),
    platformFeeCents: integer('platform_fee_cents').notNull().default(0),
    organizerAmountCents: integer('organizer_amount_cents').notNull().default(0),
    promoterCommissionCents: integer('promoter_commission_cents').notNull().default(0),
    stripeCheckoutSessionId: text('stripe_checkout_session_id'),
    stripePaymentIntentId: text('stripe_payment_intent_id'),
    qrCodeToken: text('qr_code_token').notNull().unique(),
    paidAt: text('paid_at'),
    scannedAt: text('scanned_at'),
    scannedByUserId: integer('scanned_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    refundedAt: text('refunded_at'),
    paidOutAt: text('paid_out_at'),
    payoutReference: text('payout_reference'),
    notes: text('notes'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index('bookings_user_idx').on(table.userId),
    index('bookings_venue_idx').on(table.venueId),
    index('bookings_status_idx').on(table.status),
  ]
);

export const fraudLogs = sqliteTable('fraud_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
  attemptedBy: integer('attempted_by').references(() => users.id, { onDelete: 'set null' }),
  qrToken: text('qr_token'),
  reason: text('reason').notNull(),
  ipAddress: text('ip_address'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const notifications = sqliteTable('notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull().default('info'),
  title: text('title').notNull(),
  message: text('message'),
  read: integer('read', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Clubify Alliance Tables (80/20 Pool & Benefits)
export const allianceBenefitTypes = sqliteTable('alliance_benefit_types', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
  basePoints: integer('base_points').notNull().default(10),
  category: text('category').notNull().default('other'), // entry|drink|discount|other
  estimatedRetailCents: integer('estimated_retail_cents').notNull().default(500),
});

export const allianceVenueBenefits = sqliteTable('alliance_venue_benefits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  benefitTypeId: integer('benefit_type_id')
    .notNull()
    .references(() => allianceBenefitTypes.id, { onDelete: 'cascade' }),
  requiredTier: integer('required_tier').notNull().default(1), // 1=explorer, 2=premium, 3=elite
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  customDescription: text('custom_description'),
});

export const allianceRedemptions = sqliteTable('alliance_redemptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  benefitId: integer('benefit_id').references(() => allianceVenueBenefits.id, { onDelete: 'set null' }),
  pointsAwarded: integer('points_awarded').notNull().default(10),
  redeemedAt: text('redeemed_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const venueSubscriptions = sqliteTable('venue_subscriptions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  stripeSubscriptionId: text('stripe_subscription_id'),
  planName: text('plan_name').notNull().default('basic'),
  status: text('status').notNull().default('active'),
  startsAt: text('starts_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  endsAt: text('ends_at'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const promotions = sqliteTable('promotions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),
  priceCents: integer('price_cents').notNull().default(9900),
  startsAt: text('starts_at').notNull(),
  endsAt: text('ends_at'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  type: text('type').notNull().default('string'),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: integer('entity_id'),
    changes: text('changes'),
    ipAddress: text('ip_address'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index('audit_created_idx').on(table.createdAt)]
);

// Phase 2 #1: VIP Table Cost-Splitting ("Split the Table")
export const tableSplits = sqliteTable('table_splits', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  token: text('token').notNull().unique(),
  hostUserId: integer('host_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  bookingId: integer('booking_id').references(() => bookings.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  totalCents: integer('total_cents').notNull(),
  splitCount: integer('split_count').notNull().default(4),
  perPersonCents: integer('per_person_cents').notNull(),
  bookingDate: text('booking_date').notNull(),
  status: text('status').notNull().default('open'), // open | completed | cancelled
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const tableSplitShares = sqliteTable('table_split_shares', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  splitId: integer('split_id')
    .notNull()
    .references(() => tableSplits.id, { onDelete: 'cascade' }),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  guestName: text('guest_name').notNull(),
  guestEmail: text('guest_email'),
  amountCents: integer('amount_cents').notNull(),
  status: text('status').notNull().default('paid'),
  qrCodeToken: text('qr_code_token').notNull().unique(),
  paidAt: text('paid_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Phase 2 #4: Crew Check-ins ("Wer geht heute hin?") & Live Vibe Feed
export const crewCheckins = sqliteTable('crew_checkins', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  eventId: integer('event_id').references(() => events.id, { onDelete: 'set null' }),
  crewCode: text('crew_code'),
  vibeNote: text('vibe_note'),
  currentTrack: text('current_track'),
  goingDate: text('going_date').notNull(),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Phase 2 #5: Dynamic Last-Minute Flash-Deals & Geo-Alerts
export const flashDeals = sqliteTable('flash_deals', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  venueId: integer('venue_id')
    .notNull()
    .references(() => venues.id, { onDelete: 'cascade' }),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  description: text('description'),
  discountLabel: text('discount_label').notNull(),
  maxClaims: integer('max_claims').notNull().default(30),
  claimedCount: integer('claimed_count').notNull().default(0),
  startsAt: text('starts_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  expiresAt: text('expires_at').notNull(),
  translations: text('translations').notNull().default('{}'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});
