export const USER_ROLES = [
  'admin',
  'moderator',
  'club_owner',
  'bar_owner',
  'event_manager',
  'bouncer',
  'promoter',
  'user',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const LANGUAGES = ['de', 'en', 'es', 'it', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];

export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

export const VENUE_KINDS = ['club', 'bar'] as const;
export type VenueKind = (typeof VENUE_KINDS)[number];

export const VENUE_STATUSES = ['pending', 'active', 'rejected', 'suspended'] as const;
export type VenueStatus = (typeof VENUE_STATUSES)[number];

export const CROWD_LEVELS = ['chill', 'busy', 'packed', 'full'] as const;
export type CrowdLevel = (typeof CROWD_LEVELS)[number];

export const EVENT_STATUSES = ['draft', 'published', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const BOOKING_TYPES = ['ticket', 'table', 'bottle'] as const;
export type BookingType = (typeof BOOKING_TYPES)[number];

export const BOOKING_STATUSES = [
  'pending',
  'paid',
  'scanned',
  'payout_completed',
  'refunded',
  'cancelled',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const RESERVATION_STATUSES = [
  'pending',
  'confirmed',
  'seated',
  'completed',
  'no_show',
  'cancelled',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const ALLIANCE_TIERS = ['none', 'explorer', 'premium', 'elite'] as const;
export type AllianceTier = (typeof ALLIANCE_TIERS)[number];

export const SUBSCRIPTION_PLANS = ['basic', 'premium', 'elite'] as const;
export type SubscriptionPlan = (typeof SUBSCRIPTION_PLANS)[number];

export const PROMOTION_TYPES = ['top_list', 'map_highlight'] as const;
export type PromotionType = (typeof PROMOTION_TYPES)[number];

export const GENRES = [
  'Techno',
  'House',
  'Hip-Hop / RnB',
  'Pop / Charts',
  'Latin / Reggaeton',
  'Afrobeats',
  'Electronic / Melodic',
  'Rock / Indie',
] as const;

export const DRINK_TYPES = [
  'Signature Cocktails',
  'Craft Beer',
  'Natural Wine',
  'Gin & Tonic',
  'Champagner',
  'Whisky & Spirits',
  'Mocktails',
] as const;

export const DRESSCODES = [
  'Casual',
  'Smart Casual',
  'Club Chic',
  'No Sportswear',
  'All Black',
  'Elegant / Upscale',
] as const;

export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export interface DayHours {
  open: boolean;
  startTime: string;
  endTime: string;
}

export type OpeningHours = Partial<Record<DayOfWeek, DayHours>>;

export interface HappyHour {
  enabled: boolean;
  days: DayOfWeek[];
  startTime: string;
  endTime: string;
  discountPercent?: number;
  description: string;
}

export interface AuthUser {
  id: number;
  name: string;
  username: string | null;
  email: string;
  role: UserRole;
  bio: string | null;
  phone: string | null;
  avatarUrl: string | null;
  language: Language;
  theme: Theme;
  referralCode: string | null;
  allianceTier: AllianceTier;
  allianceStatus: 'active' | 'canceled' | 'past_due';
  allianceExpiration: string | null;
  isAllianceGifted: boolean;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  lastLocation: string | null;
  lastLat: number | null;
  lastLng: number | null;
  loginCount: number;
  bannedAt: string | null;
  createdAt: string;
}

export interface BottlePackageDTO {
  id: number;
  venueId: number;
  name: string;
  description: string | null;
  priceCents: number;
  minSpendCents: number;
  maxGuests: number;
  includes: string[];
  active: boolean;
}

export interface ReviewCommentDTO {
  id: number;
  reviewId: number;
  userId: number;
  userName: string;
  body: string;
  status: string;
  createdAt: string;
}

export interface ReviewDTO {
  id: number;
  userId: number;
  userName: string;
  venueId: number;
  venueName?: string;
  venueKind?: VenueKind;
  rating: number;
  body: string;
  likesCount: number;
  likedByMe?: boolean;
  approved: boolean;
  comments?: ReviewCommentDTO[];
  editHistory?: Array<{ oldBody: string; editedAt: string }>;
  createdAt: string;
}

export interface TicketCategoryDTO {
  id: number;
  eventId: number;
  name: string;
  description: string | null;
  priceCents: number;
  quantity: number;
  soldCount: number;
  remaining: number;
  available: boolean;
}

export interface AllianceBenefitDTO {
  id: number;
  venueId: number;
  benefitTypeId: number;
  name: string;
  description: string;
  category: 'entry' | 'drink' | 'discount' | 'other';
  basePoints: number;
  requiredTier: number; // 1=explorer, 2=premium, 3=elite
  isActive: boolean;
}

export interface VenueListItemDTO {
  id: number;
  ownerId: number;
  kind: VenueKind;
  name: string;
  slug: string;
  description: string | null;
  address: string;
  city: string;
  country: string;
  lat: number | null;
  lng: number | null;
  capacity: number | null;
  priceLevel: number;
  minAge: number;
  dresscode: string | null;
  musicGenres: string[];
  drinkTypes: string[];
  phone: string | null;
  website: string | null;
  instagram: string | null;
  status: VenueStatus;
  crowdLevel: CrowdLevel;
  waitMinutes: number;
  showZones: boolean;
  allianceActive: boolean;
  openingHours: OpeningHours;
  happyHour: HappyHour | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  gallery: string[];
  viewCount: number;
  translations?: Partial<Record<Language, Record<string, string>>>;
  averageRating: number;
  reviewCount: number;
  isOpenNow: boolean;
  isPromoted: boolean;
  hasMapHighlight: boolean;
  isFavorite: boolean;
  upcomingEventsCount: number;
  currentPlan: SubscriptionPlan;
}

export interface EventDTO {
  id: number;
  venueId: number;
  venueName: string;
  venueSlug: string;
  venueKind: VenueKind;
  venueCity: string;
  venueAddress: string;
  venueLat: number | null;
  venueLng: number | null;
  organizerId: number | null;
  title: string;
  slug: string;
  description: string | null;
  startTime: string;
  endTime: string | null;
  coverImageUrl: string | null;
  status: EventStatus;
  verificationStatus: 'approved' | 'pending' | 'rejected';
  minAge: number | null;
  genre: string | null;
  lineup: string[];
  dresscode: string | null;
  featured: boolean;
  waitlistEnabled: boolean;
  waitlistCount: number;
  translations?: Partial<Record<Language, Record<string, string>>>;
  minPriceCents: number;
  totalCapacity: number;
  totalSold: number;
  isSoldOut: boolean;
  ticketCategories: TicketCategoryDTO[];
}

export interface BookingDTO {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  venueId: number;
  venueName: string;
  venueSlug: string;
  venueAddress: string;
  venueCity: string;
  eventId: number | null;
  eventTitle: string | null;
  eventSlug: string | null;
  eventStartTime: string | null;
  eventCoverImageUrl: string | null;
  ticketCategoryName: string | null;
  bottlePackageName: string | null;
  type: BookingType;
  status: BookingStatus;
  quantity: number;
  guestCount: number | null;
  bookingDate: string | null;
  totalAmountCents: number;
  platformFeeCents: number;
  organizerAmountCents: number;
  promoterId: number | null;
  promoterCommissionCents: number;
  qrCodeToken: string;
  paidAt: string | null;
  scannedAt: string | null;
  refundedAt: string | null;
  paidOutAt: string | null;
  payoutReference: string | null;
  notes: string | null;
  createdAt: string;
}

export interface VenueZoneDTO {
  id: number;
  venueId: number;
  name: string;
  color: string;
}

export interface VenueTableDTO {
  id: number;
  venueId: number;
  zoneId: number | null;
  zoneName: string;
  zoneColor: string;
  label: string;
  capacity: number;
  minSpendCents: number;
  posX: number;
  posY: number;
  isActive: boolean;
}

export interface ReservationDTO {
  id: number;
  venueId: number;
  venueName?: string;
  tableId: number | null;
  tableLabel?: string | null;
  zoneName?: string | null;
  userId: number | null;
  reservedDate: string;
  reservedTime: string;
  guestCount: number;
  durationMinutes: number;
  status: ReservationStatus;
  source: 'app' | 'google' | 'walk-in';
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  qrCodeToken: string;
  createdAt: string;
}

export interface NotificationDTO {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string | null;
  read: boolean;
  createdAt: string;
}
