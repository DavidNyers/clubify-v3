import { z } from 'zod';
import {
  ALLIANCE_TIERS,
  CROWD_LEVELS,
  DAYS_OF_WEEK,
  LANGUAGES,
  PROMOTION_TYPES,
  RESERVATION_STATUSES,
  SUBSCRIPTION_PLANS,
  THEMES,
  USER_ROLES,
  VENUE_KINDS,
  VENUE_STATUSES,
} from './types.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  role: z.enum(['user', 'club_owner', 'bar_owner', 'event_manager', 'promoter']).default('user'),
  language: z.enum(LANGUAGES).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
  remember: z.boolean().optional(),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().max(40).optional().nullable(),
  bio: z.string().trim().max(400).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128).optional().or(z.literal('')),
});

export const updateThemeSchema = z.object({
  theme: z.enum(THEMES),
});

export const updateLanguageSchema = z.object({
  language: z.enum(LANGUAGES),
});

export const dayHoursSchema = z.object({
  open: z.boolean(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const openingHoursSchema = z.record(z.enum(DAYS_OF_WEEK), dayHoursSchema).optional();

export const happyHourSchema = z
  .object({
    enabled: z.boolean(),
    days: z.array(z.enum(DAYS_OF_WEEK)).default([]),
    startTime: z.string().default('21:00'),
    endTime: z.string().default('23:00'),
    discountPercent: z.number().int().min(1).max(100).optional(),
    description: z.string().max(300).default(''),
  })
  .nullable()
  .optional();

export const bottlePackageInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(500).optional().nullable(),
  priceCents: z.number().int().min(0),
  minSpendCents: z.number().int().min(0).optional(),
  maxGuests: z.number().int().min(1).max(50).default(6),
  includes: z.array(z.string().trim().min(1)).default([]),
  active: z.boolean().default(true),
});

export const venueUpsertSchema = z.object({
  kind: z.enum(VENUE_KINDS).default('club'),
  name: z.string().trim().min(2).max(160),
  description: z.string().max(2500).optional().nullable(),
  address: z.string().trim().min(2).max(200),
  city: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(4).default('AT'),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  capacity: z.number().int().min(10).max(20000).nullable().optional(),
  priceLevel: z.number().int().min(1).max(4).default(2),
  minAge: z.number().int().min(16).max(30).default(18),
  dresscode: z.string().max(80).optional().nullable(),
  musicGenres: z.array(z.string()).default([]),
  drinkTypes: z.array(z.string()).default([]),
  phone: z.string().max(40).optional().nullable(),
  website: z.string().max(255).optional().nullable(),
  instagram: z.string().max(120).optional().nullable(),
  openingHours: openingHoursSchema,
  happyHour: happyHourSchema,
  logoUrl: z.string().max(500).optional().nullable(),
  coverImageUrl: z.string().max(500).optional().nullable(),
  gallery: z.array(z.string().max(500)).default([]),
  translations: z.record(z.string(), z.record(z.string(), z.string())).optional().nullable(),
  bottlePackages: z.array(bottlePackageInputSchema).optional(),
});

export const crowdUpdateSchema = z.object({
  crowdLevel: z.enum(CROWD_LEVELS),
  waitMinutes: z.number().int().min(0).max(180).default(0),
});

export const ticketCategoryInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(300).optional().nullable(),
  priceCents: z.number().int().min(0),
  quantity: z.number().int().min(1).max(50000),
  available: z.boolean().default(true),
});

export const eventUpsertSchema = z.object({
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().min(5).max(3000),
  startTime: z.string().min(10),
  endTime: z.string().nullable().optional(),
  coverImageUrl: z.string().max(500).optional().nullable(),
  minAge: z.number().int().min(16).max(30).nullable().optional(),
  genre: z.string().max(80).nullable().optional(),
  lineup: z.array(z.string()).default([]),
  dresscode: z.string().max(80).nullable().optional(),
  featured: z.boolean().default(false),
  waitlistEnabled: z.boolean().default(true),
  status: z.enum(['draft', 'published', 'cancelled']).default('published'),
  translations: z.record(z.string(), z.record(z.string(), z.string())).optional().nullable(),
  ticketCategories: z.array(ticketCategoryInputSchema).min(1),
});

export const eventCheckoutSchema = z.object({
  ticketCategoryId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(10).default(1),
  referralCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().max(400).optional().nullable(),
});

export const bottleCheckoutSchema = z.object({
  bookingDate: z.string().min(8),
  guestCount: z.number().int().min(1).max(50).default(4),
  type: z.enum(['bottle', 'table']).default('bottle'),
  referralCode: z.string().trim().max(40).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const reservationCreateSchema = z.object({
  tableId: z.number().int().positive().nullable().optional(),
  reservedDate: z.string().min(8),
  reservedTime: z.string().min(4),
  guestCount: z.number().int().min(1).max(50),
  durationMinutes: z.number().int().min(30).max(480).default(120),
  source: z.enum(['app', 'google', 'walk-in']).default('app'),
  contactName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email().optional().or(z.literal('')).nullable(),
  contactPhone: z.string().trim().max(40).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const reservationStatusSchema = z.object({
  status: z.enum(RESERVATION_STATUSES),
  tableId: z.number().int().positive().nullable().optional(),
});

export const venueZoneCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().trim().default('#ec4899'),
});

export const venueTableCreateSchema = z.object({
  label: z.string().trim().min(1).max(60),
  capacity: z.number().int().min(1).max(40).default(4),
  zoneId: z.number().int().positive().nullable().optional(),
  minSpendCents: z.number().int().min(0).default(0),
});

export const venueApplicationSchema = z.object({
  venueName: z.string().trim().min(2).max(160),
  venueType: z.enum(['club', 'bar', 'organizer']),
  locationAddress: z.string().trim().min(2).max(200),
  locationCity: z.string().trim().min(2).max(120),
  capacityInfo: z.string().max(100).optional().nullable(),
  websiteUrl: z.string().max(255).optional().nullable(),
  socialMediaUrl: z.string().max(255).optional().nullable(),
  contactName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().max(40).optional().nullable(),
});

export const reviewCreateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(3).max(1200),
});

export const commentCreateSchema = z.object({
  body: z.string().trim().min(1).max(600),
});

export const reportCreateSchema = z.object({
  targetType: z.enum(['review', 'comment', 'club', 'bar', 'event', 'user']),
  targetId: z.number().int().positive(),
  reason: z.string().trim().min(2).max(120),
  description: z.string().max(800).optional().nullable(),
});

export const staffAssignSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  staffRole: z.enum(['door', 'manager', 'bartender']).default('door'),
});

export const scanBookingSchema = z.object({
  qrToken: z.string().trim().min(4),
});

export const allianceJoinSchema = z.object({
  tier: z.enum(['explorer', 'premium', 'elite']),
});

export const allianceGiftSchema = z.object({
  tier: z.enum(ALLIANCE_TIERS),
  months: z.number().int().min(1).max(24).default(1),
});

export const allianceRedeemSchema = z.object({
  memberToken: z.string().trim().min(3),
  venueId: z.number().int().positive(),
  benefitId: z.number().int().positive(),
});

export const subscriptionPurchaseSchema = z.object({
  planName: z.enum(SUBSCRIPTION_PLANS),
});

export const promotionPurchaseSchema = z.object({
  type: z.enum(PROMOTION_TYPES),
});

export const revenueSplitSchema = z.object({
  split: z.number().int().min(50).max(100),
});

export const venueStatusSchema = z.object({
  status: z.enum(VENUE_STATUSES),
});

export const userRoleSchema = z.object({
  role: z.enum(USER_ROLES),
});

export const userBanSchema = z.object({
  banned: z.boolean(),
});

export const reviewApprovalSchema = z.object({
  approved: z.boolean(),
});
