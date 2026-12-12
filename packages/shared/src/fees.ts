import type { DayOfWeek, OpeningHours } from './types.js';

export const SUBSCRIPTION_PRICES_CENTS = {
  basic: 0,
  premium: 4900,
  elite: 12900,
} as const;

export const PROMOTION_PRICES_CENTS = {
  top_list: 9900,
  map_highlight: 6900,
} as const;

export const PROMOTER_COMMISSION_PERCENT = 5;

export function calculateRevenueSplit(
  totalAmountCents: number,
  organizerSplitPercent: number,
  hasPromoter = false
) {
  const clampedOrganizerSplit = Math.max(50, Math.min(100, Math.round(organizerSplitPercent)));
  const platformFeePercent = 100 - clampedOrganizerSplit;
  const platformFeeCents = Math.round((totalAmountCents * platformFeePercent) / 100);
  const promoterCommissionCents = hasPromoter
    ? Math.min(platformFeeCents, Math.round((totalAmountCents * PROMOTER_COMMISSION_PERCENT) / 100))
    : 0;
  const organizerAmountCents = totalAmountCents - platformFeeCents;

  return {
    organizerSplitPercent: clampedOrganizerSplit,
    platformFeePercent,
    platformFeeCents,
    organizerAmountCents,
    promoterCommissionCents,
  };
}

export function formatEur(cents: number, locale = 'de-AT'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
  }).format(cents / 100);
}

const JS_DAY_TO_KEY: DayOfWeek[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isVenueOpenAt(openingHours: OpeningHours | null | undefined, now = new Date()): boolean {
  if (!openingHours) return false;
  const currentDayIdx = now.getDay();
  const prevDayIdx = (currentDayIdx + 6) % 7;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const todayHours = openingHours[JS_DAY_TO_KEY[currentDayIdx]];
  if (todayHours?.open) {
    const start = parseMinutes(todayHours.startTime);
    const end = parseMinutes(todayHours.endTime);
    if (end > start) {
      if (nowMinutes >= start && nowMinutes < end) return true;
    } else {
      // Crosses midnight (e.g., 22:00 - 06:00)
      if (nowMinutes >= start) return true;
    }
  }

  // Check if yesterday's overnight shift is still open now (e.g., 02:30 Sunday morning from Saturday 23:00-06:00)
  const prevHours = openingHours[JS_DAY_TO_KEY[prevDayIdx]];
  if (prevHours?.open) {
    const start = parseMinutes(prevHours.startTime);
    const end = parseMinutes(prevHours.endTime);
    if (end <= start && nowMinutes < end) {
      return true;
    }
  }

  return false;
}
