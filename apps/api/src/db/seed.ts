import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { calculateRevenueSplit } from '@clubify/shared';
import { db, initDatabase } from './index.js';
import {
  users,
  venues,
  bottlePackages,
  venueZones,
  venueTables,
  reservations,
  venueApplications,
  reviews,
  reviewComments,
  reports,
  venueStaff,
  events,
  waitlistEntries,
  ticketCategories,
  bookings,
  fraudLogs,
  notifications,
  allianceBenefitTypes,
  allianceVenueBenefits,
  allianceRedemptions,
  venueSubscriptions,
  promotions,
  settings,
  auditLogs,
  tableSplits,
  tableSplitShares,
  crewCheckins,
  flashDeals,
} from './schema.js';
import { hashPassword } from '../lib/crypto.js';
import { ensureCatalogExpansion, seedBulkData } from './seedBulk.js';
import { randomToken, slugify } from '../lib/slug.js';

function nextWeekdayIso(targetDay: number, hour: number, minute = 0, addWeeks = 0): string {
  const d = new Date();
  const diff = (targetDay + 7 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + diff + addWeeks * 7);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function tonightIso(hour = 23): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  if (d.getTime() < Date.now() - 3600_000) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

export async function seedDatabase() {
  await initDatabase();

  const existing = await db.select().from(users).limit(1);
  if (existing.length > 0) {
    await ensureCatalogExpansion();
    return;
  }

  const passwordHash = await hashPassword('password');
  const nowIso = new Date().toISOString();
  const in30Days = new Date(Date.now() + 30 * 86400_000).toISOString();

  // 8 Role Accounts covering every Clubify v3 role + Promoter
  const [admin] = await db
    .insert(users)
    .values({
      name: 'David (Admin)',
      username: 'david_admin',
      email: 'david@clubify.test',
      passwordHash,
      role: 'admin',
      allianceTier: 'elite',
      allianceStatus: 'active',
      allianceExpiration: in30Days,
      referralCode: 'DAVID01',
      lastActiveAt: nowIso,
      lastLocation: 'Wien, 1010',
      lastLat: 48.2082,
      lastLng: 16.3738,
      loginCount: 42,
    })
    .returning();

  const [clubOwner] = await db
    .insert(users)
    .values({
      name: 'Vienna Nightlife Group',
      username: 'vienna_clubs',
      email: 'club@clubify.test',
      passwordHash,
      role: 'club_owner',
      referralCode: 'VNG01',
      lastActiveAt: nowIso,
      lastLocation: 'Wien, Prater',
      lastLat: 48.2173,
      lastLng: 16.3989,
      loginCount: 19,
    })
    .returning();

  const [barOwner] = await db
    .insert(users)
    .values({
      name: 'Sky Bar Collective',
      username: 'sky_bars',
      email: 'bar@clubify.test',
      passwordHash,
      role: 'bar_owner',
      referralCode: 'BAR01',
      lastActiveAt: nowIso,
      lastLocation: 'Wien, Neubau',
      lastLat: 48.2025,
      lastLng: 16.3511,
      loginCount: 14,
    })
    .returning();

  const [eventManager] = await db
    .insert(users)
    .values({
      name: 'Pulse Events AT',
      username: 'pulse_events',
      email: 'events@clubify.test',
      passwordHash,
      role: 'event_manager',
      referralCode: 'PULSE01',
      lastActiveAt: new Date(Date.now() - 8 * 60_000).toISOString(),
      lastLocation: 'Graz, Zentrum',
      lastLat: 47.0707,
      lastLng: 15.4395,
      loginCount: 11,
    })
    .returning();

  const [bouncer] = await db
    .insert(users)
    .values({
      name: 'Marco (Türsteher)',
      username: 'marco_door',
      email: 'staff@clubify.test',
      passwordHash,
      role: 'bouncer',
      lastActiveAt: nowIso,
      lastLocation: 'Wien, 1020',
      lastLat: 48.2165,
      lastLng: 16.3975,
      loginCount: 31,
    })
    .returning();

  const [promoter] = await db
    .insert(users)
    .values({
      name: 'Elena (Promoter)',
      username: 'elena_vip',
      email: 'promoter@clubify.test',
      passwordHash,
      role: 'promoter',
      allianceTier: 'premium',
      allianceStatus: 'active',
      allianceExpiration: in30Days,
      referralCode: 'ELENA99',
      lastActiveAt: new Date(Date.now() - 4 * 60_000).toISOString(),
      lastLocation: 'Wien, Hofburg',
      lastLat: 48.2078,
      lastLng: 16.3615,
      loginCount: 27,
    })
    .returning();

  const [moderator] = await db
    .insert(users)
    .values({
      name: 'Lukas (Moderator)',
      username: 'lukas_mod',
      email: 'mod@clubify.test',
      passwordHash,
      role: 'moderator',
      lastActiveAt: new Date(Date.now() - 90 * 60_000).toISOString(),
      lastLocation: 'Salzburg',
      lastLat: 47.8095,
      lastLng: 13.055,
      loginCount: 8,
    })
    .returning();

  const [guest] = await db
    .insert(users)
    .values({
      name: 'Party Guest',
      username: 'party_guest',
      email: 'user@clubify.test',
      passwordHash,
      role: 'user',
      bio: 'Techno, Cocktails & Wiener Nächte.',
      allianceTier: 'premium',
      allianceStatus: 'active',
      allianceExpiration: in30Days,
      allianceJoinedAt: nowIso,
      referralCode: 'PARTY01',
      lastActiveAt: nowIso,
      lastLocation: 'Wien, 1010',
      lastLat: 48.2041,
      lastLng: 16.3692,
      loginCount: 16,
    })
    .returning();

  await db
    .insert(settings)
    .values({ key: 'revenue_split', value: '80', type: 'integer' })
    .onConflictDoNothing();

  // Seed Alliance Benefit Types (exact clubify-v3 standard points!)
  const benefitTypes = await db
    .insert(allianceBenefitTypes)
    .values([
      {
        name: 'Freier Eintritt',
        description: 'Gilt für den Standard-Eintritt ohne Sonderevents',
        basePoints: 20,
        category: 'entry',
        estimatedRetailCents: 1500,
      },
      {
        name: 'Gratis Shot',
        description: 'Ein Begrüßungs-Shot nach Wahl des Hauses',
        basePoints: 5,
        category: 'drink',
        estimatedRetailCents: 400,
      },
      {
        name: 'Gratis Longdrink',
        description: 'Ein Standard-Longdrink (z.B. Gin Tonic)',
        basePoints: 12,
        category: 'drink',
        estimatedRetailCents: 1000,
      },
      {
        name: '10% Rabatt',
        description: 'Rabatt auf die gesamte Rechnung an der Bar',
        basePoints: 3,
        category: 'discount',
        estimatedRetailCents: 500,
      },
      {
        name: 'Fast Lane',
        description: 'Bevorzugter Einlass ohne langes Warten',
        basePoints: 8,
        category: 'other',
        estimatedRetailCents: 500,
      },
    ])
    .returning();

  const standardClubHours = JSON.stringify({
    thursday: { open: true, startTime: '22:00', endTime: '05:00' },
    friday: { open: true, startTime: '22:00', endTime: '06:00' },
    saturday: { open: true, startTime: '22:00', endTime: '06:00' },
  });

  const everydayBarHours = JSON.stringify({
    monday: { open: true, startTime: '17:00', endTime: '02:00' },
    tuesday: { open: true, startTime: '17:00', endTime: '02:00' },
    wednesday: { open: true, startTime: '17:00', endTime: '02:00' },
    thursday: { open: true, startTime: '17:00', endTime: '03:00' },
    friday: { open: true, startTime: '17:00', endTime: '04:00' },
    saturday: { open: true, startTime: '17:00', endTime: '04:00' },
    sunday: { open: true, startTime: '18:00', endTime: '01:00' },
  });

  // Seed Clubs & Bars across Wien, Graz, Salzburg
  const venueSpecs = [
    {
      ownerId: clubOwner.id,
      kind: 'club',
      name: 'Prater Dome',
      description: 'Österreichs größter Club auf 4 Floors mit internationaler Laser-Show, VIP-Galerie und Weltklasse-DJs.',
      address: 'Riesenradplatz 7',
      city: 'Wien',
      lat: 48.217351,
      lng: 16.398939,
      capacity: 3000,
      priceLevel: 3,
      minAge: 18,
      dresscode: 'Club Chic',
      musicGenres: ['Techno', 'Hip-Hop / RnB', 'Pop / Charts'],
      drinkTypes: [],
      crowdLevel: 'packed',
      waitMinutes: 20,
      status: 'active',
      allianceActive: true,
      openingHours: everydayBarHours,
      happyHour: JSON.stringify({
        enabled: true,
        days: ['friday', 'saturday'],
        startTime: '22:00',
        endTime: '23:30',
        discountPercent: 30,
        description: '2-for-1 Signature Drinks & Welcome Shots bis 23:30 Uhr',
      }),
      coverImageUrl: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=1200&q=80',
      plan: 'elite',
      promoteTop: true,
      promoteMap: true,
    },
    {
      ownerId: admin.id,
      kind: 'club',
      name: 'Volksgarten Clubdisco',
      description: 'Legendäre Open-Air- & Indoor-Location mitten im historischen Hofburg-Garten. Sommer-Pavillon, Wintergarten & stilvolle Nächte.',
      address: 'Burgring 1',
      city: 'Wien',
      lat: 48.207865,
      lng: 16.361546,
      capacity: 1200,
      priceLevel: 4,
      minAge: 21,
      dresscode: 'Elegant / Upscale',
      musicGenres: ['House', 'Pop / Charts', 'Electronic / Melodic'],
      drinkTypes: [],
      crowdLevel: 'busy',
      waitMinutes: 15,
      status: 'active',
      allianceActive: true,
      openingHours: standardClubHours,
      happyHour: null,
      coverImageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      plan: 'premium',
      promoteTop: false,
      promoteMap: true,
    },
    {
      ownerId: admin.id,
      kind: 'club',
      name: 'O - der Klub',
      description: 'Underground-Ästhetik trifft Funktion-One Soundsystem direkt unter der Albertina. Melodic Techno & Deep House.',
      address: 'Opernring 1',
      city: 'Wien',
      lat: 48.203173,
      lng: 16.368853,
      capacity: 850,
      priceLevel: 3,
      minAge: 19,
      dresscode: 'All Black',
      musicGenres: ['Techno', 'Electronic / Melodic', 'House'],
      drinkTypes: [],
      crowdLevel: 'busy',
      waitMinutes: 10,
      status: 'active',
      allianceActive: true,
      openingHours: standardClubHours,
      happyHour: null,
      coverImageUrl: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=80',
      plan: 'premium',
      promoteTop: false,
      promoteMap: false,
    },
    {
      ownerId: admin.id,
      kind: 'club',
      name: 'Postgarage Graz',
      description: 'Legendärer 3-Floor-Club in Graz für Techno, Drum & Bass und elektronische Clubkultur.',
      address: 'Dreihackengasse 42',
      city: 'Graz',
      lat: 47.0672,
      lng: 15.4294,
      capacity: 900,
      priceLevel: 2,
      minAge: 18,
      dresscode: 'Casual',
      musicGenres: ['Techno', 'Electronic / Melodic'],
      drinkTypes: [],
      crowdLevel: 'chill',
      waitMinutes: 5,
      status: 'active',
      allianceActive: true,
      openingHours: standardClubHours,
      happyHour: null,
      coverImageUrl: 'https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1200&q=80',
      plan: 'basic',
      promoteTop: false,
      promoteMap: false,
    },
    // BARS
    {
      ownerId: barOwner.id,
      kind: 'bar',
      name: 'Kleinod Cocktailbar',
      description: 'Preisgekrönte Signature-Cocktails, samtige Lounge-Atmosphäre und Late-Night-Beats in der Wiener Innenstadt.',
      address: 'Singerstraße 7',
      city: 'Wien',
      lat: 48.2071,
      lng: 16.3748,
      capacity: 140,
      priceLevel: 3,
      minAge: 18,
      dresscode: 'Smart Casual',
      musicGenres: [],
      drinkTypes: ['Signature Cocktails', 'Gin & Tonic', 'Champagner'],
      crowdLevel: 'busy',
      waitMinutes: 5,
      status: 'active',
      allianceActive: true,
      openingHours: everydayBarHours,
      happyHour: JSON.stringify({
        enabled: true,
        days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        startTime: '18:00',
        endTime: '20:30',
        discountPercent: 25,
        description: 'Afterwork Spritz & Classic Cocktails -25 % bis 20:30 Uhr',
      }),
      coverImageUrl: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80',
      plan: 'premium',
      promoteTop: true,
      promoteMap: true,
    },
    {
      ownerId: admin.id,
      kind: 'bar',
      name: 'Dachboden 25hours',
      description: 'Rooftop-Cocktailbar mit Panorama über Wien, Live-DJ-Sets zum Sonnenuntergang und entspanntem Publikum.',
      address: 'Lerchenfelder Straße 1-3',
      city: 'Wien',
      lat: 48.2054,
      lng: 16.3557,
      capacity: 220,
      priceLevel: 3,
      minAge: 18,
      dresscode: 'Smart Casual',
      musicGenres: [],
      drinkTypes: ['Signature Cocktails', 'Natural Wine', 'Craft Beer'],
      crowdLevel: 'packed',
      waitMinutes: 15,
      status: 'active',
      allianceActive: true,
      openingHours: everydayBarHours,
      happyHour: JSON.stringify({
        enabled: true,
        days: ['thursday', 'friday', 'saturday'],
        startTime: '17:30',
        endTime: '19:30',
        discountPercent: 20,
        description: 'Sunset Aperitivo & Rooftop Specials',
      }),
      coverImageUrl: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1200&q=80',
      plan: 'basic',
      promoteTop: false,
      promoteMap: false,
    },
    {
      ownerId: admin.id,
      kind: 'bar',
      name: 'The Birdyard Salzburg',
      description: 'Moderne Bar & Kitchen mit kreativen Infusions, Craft Spirits und wöchentlichen Vinyl-Abenden.',
      address: 'Linzer Gasse 38',
      city: 'Salzburg',
      lat: 47.8035,
      lng: 13.0478,
      capacity: 110,
      priceLevel: 3,
      minAge: 18,
      dresscode: 'Casual',
      musicGenres: [],
      drinkTypes: ['Signature Cocktails', 'Whisky & Spirits', 'Mocktails'],
      crowdLevel: 'chill',
      waitMinutes: 0,
      status: 'active',
      allianceActive: false,
      openingHours: everydayBarHours,
      happyHour: JSON.stringify({
        enabled: true,
        days: ['wednesday', 'thursday'],
        startTime: '18:00',
        endTime: '20:00',
        discountPercent: 30,
        description: 'Highball & Craft Cocktail Happy Hour',
      }),
      coverImageUrl: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=1200&q=80',
      plan: 'basic',
      promoteTop: false,
      promoteMap: false,
    },
  ];

  const createdVenues = [];
  for (const spec of venueSpecs) {
    const [v] = await db
      .insert(venues)
      .values({
        ownerId: spec.ownerId,
        kind: spec.kind,
        name: spec.name,
        slug: slugify(spec.name),
        description: spec.description,
        address: spec.address,
        city: spec.city,
        country: 'AT',
        lat: spec.lat,
        lng: spec.lng,
        capacity: spec.capacity,
        priceLevel: spec.priceLevel,
        minAge: spec.minAge,
        dresscode: spec.dresscode,
        musicGenres: JSON.stringify(spec.musicGenres),
        drinkTypes: JSON.stringify(spec.drinkTypes),
        status: spec.status,
        crowdLevel: spec.crowdLevel,
        waitMinutes: spec.waitMinutes,
        allianceActive: spec.allianceActive,
        openingHours: spec.openingHours,
        happyHour: spec.happyHour,
        coverImageUrl: spec.coverImageUrl,
        gallery: JSON.stringify([spec.coverImageUrl]),
        viewCount: 320 + Math.floor(Math.random() * 900),
      })
      .returning();
    createdVenues.push(v);

    // Assign door bouncer to all active venues
    await db.insert(venueStaff).values({ venueId: v.id, userId: bouncer.id, staffRole: 'door' });

    // Subscription
    await db.insert(venueSubscriptions).values({
      venueId: v.id,
      planName: spec.plan,
      status: 'active',
      endsAt: in30Days,
    });

    // Promotions
    if (spec.promoteTop) {
      await db.insert(promotions).values({
        venueId: v.id,
        type: 'top_list',
        priceCents: 9900,
        startsAt: new Date(Date.now() - 86400_000).toISOString(),
        endsAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
        active: true,
      });
    }
    if (spec.promoteMap) {
      await db.insert(promotions).values({
        venueId: v.id,
        type: 'map_highlight',
        priceCents: 6900,
        startsAt: new Date(Date.now() - 86400_000).toISOString(),
        endsAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
        active: true,
      });
    }

    // Alliance Venue Benefits
    if (spec.allianceActive) {
      await db.insert(allianceVenueBenefits).values([
        { venueId: v.id, benefitTypeId: benefitTypes[0].id, requiredTier: 2, isActive: true },
        { venueId: v.id, benefitTypeId: benefitTypes[1].id, requiredTier: 1, isActive: true },
        { venueId: v.id, benefitTypeId: benefitTypes[4].id, requiredTier: 2, isActive: true },
      ]);
    }

    // Zones & Tables (Table Command Center)
    const [zMain] = await db
      .insert(venueZones)
      .values({ venueId: v.id, name: spec.kind === 'club' ? 'VIP Mainstage' : 'Lounge', color: '#8b5cf6' })
      .returning();
    const [zTerrace] = await db
      .insert(venueZones)
      .values({ venueId: v.id, name: spec.kind === 'club' ? 'Galerie' : 'Bar & Terrasse', color: '#ec4899' })
      .returning();

    const tables = await db
      .insert(venueTables)
      .values([
        { venueId: v.id, zoneId: zMain.id, label: 'VIP 1', capacity: 6, minSpendCents: 35000, posX: 20, posY: 25 },
        { venueId: v.id, zoneId: zMain.id, label: 'VIP 2', capacity: 10, minSpendCents: 75000, posX: 55, posY: 25 },
        { venueId: v.id, zoneId: zTerrace.id, label: 'Tisch A1', capacity: 4, minSpendCents: 12000, posX: 25, posY: 65 },
        { venueId: v.id, zoneId: zTerrace.id, label: 'Tisch A2', capacity: 6, minSpendCents: 18000, posX: 65, posY: 65 },
      ])
      .returning();

    // Seed sample table reservations for first 2 venues
    if (v.id <= 2 || v.kind === 'bar') {
      const todayStr = new Date().toISOString().slice(0, 10);
      await db.insert(reservations).values([
        {
          venueId: v.id,
          tableId: tables[0].id,
          userId: guest.id,
          reservedDate: todayStr,
          reservedTime: '22:30',
          guestCount: 5,
          status: 'confirmed',
          source: 'app',
          contactName: guest.name,
          contactEmail: guest.email,
          contactPhone: '+43 660 1234567',
          notes: 'Geburtstag – bitte Wunderkerzen',
          qrCodeToken: randomToken(),
        },
        {
          venueId: v.id,
          tableId: tables[2].id,
          userId: null,
          reservedDate: todayStr,
          reservedTime: '21:00',
          guestCount: 4,
          status: 'seated',
          source: 'walk-in',
          contactName: 'Sophie Weber',
          contactPhone: '+43 676 9876543',
          qrCodeToken: randomToken(),
        },
      ]);
    }

    // Bottle Packages
    await db.insert(bottlePackages).values([
      {
        venueId: v.id,
        name: spec.kind === 'club' ? 'Belvedere VIP Table' : 'Signature Cocktail Table',
        description: 'Reservierter Premium-Tisch inkl. bevorzugtem Einlass.',
        priceCents: spec.kind === 'club' ? 35000 : 14000,
        minSpendCents: spec.kind === 'club' ? 35000 : 14000,
        maxGuests: 6,
        includes: JSON.stringify(
          spec.kind === 'club'
            ? ['1× Belvedere 0.7L', '6× Mixer', 'VIP Fast Lane für 6 Gäste']
            : ['6× Signature Cocktails', 'Bar-Snacks Platte', 'Reservierte Lounge']
        ),
        active: true,
      },
      {
        venueId: v.id,
        name: spec.kind === 'club' ? 'Dom Pérignon Royal Booth' : 'Champagner Evening',
        description: 'Exklusive Loge mit persönlichem Service & Flaschenshow.',
        priceCents: spec.kind === 'club' ? 89000 : 29000,
        minSpendCents: spec.kind === 'club' ? 89000 : 29000,
        maxGuests: 10,
        includes: JSON.stringify(['2× Champagner Vintage', 'VIP Bereich bis 10 Gäste']),
        active: true,
      },
    ]);

    // Reviews + Comment
    const [rev1] = await db
      .insert(reviews)
      .values({
        userId: guest.id,
        venueId: v.id,
        rating: 5,
        body: `Mega Stimmung und top Sound im ${v.name}! QR Check-in & Tischreservierung liefen blitzschnell.`,
        approved: true,
      })
      .returning();

    await db.insert(reviewComments).values({
      reviewId: rev1.id,
      userId: spec.ownerId,
      body: 'Danke dir für das tolle Feedback! Bis zum nächsten Wochenende!',
      status: 'visible',
    });
  }

  // Pending Partner Application (/apply -> Admin Applications)
  await db.insert(venueApplications).values([
    {
      userId: guest.id,
      venueName: 'Skyline Loft Club',
      venueType: 'club',
      locationAddress: 'Donaukanal 42',
      locationCity: 'Wien',
      capacityInfo: '650 Gäste',
      websiteUrl: 'https://skylineloft.at',
      socialMediaUrl: '@skylineloftvienna',
      contactName: 'Maximilian Berger',
      contactEmail: 'max@skylineloft.at',
      contactPhone: '+43 664 5551234',
      status: 'pending',
    },
    {
      userId: null,
      venueName: 'Velvet Speakeasy',
      venueType: 'bar',
      locationAddress: 'Neubaugasse 19',
      locationCity: 'Wien',
      capacityInfo: '90 Gäste',
      contactName: 'Hannah Koch',
      contactEmail: 'hannah@velvetbar.at',
      status: 'pending',
    },
  ]);

  // Seed Events (including 1 pending event request from Event Manager!)
  const eventSpecs = [
    {
      venue: createdVenues[0],
      organizerId: clubOwner.id,
      title: 'NEON PULSE: Prater Dome Tonight',
      description: '4 Floors Peak-Time Techno, Hip-Hop & Charts. Laser-Show um 01:00 Uhr.',
      startTime: tonightIso(23),
      genre: 'Techno',
      lineup: ['DJ Solaris', 'Klangwerk Live', 'MC Nova'],
      dresscode: 'Club Chic',
      minAge: 18,
      featured: true,
      verificationStatus: 'approved',
      coverImageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
      tiers: [
        { name: 'Gästeliste (bis 00:00)', priceCents: 0, quantity: 60, soldCount: 28 },
        { name: 'Early Bird', priceCents: 1200, quantity: 120, soldCount: 95 },
        { name: 'Regular', priceCents: 1800, quantity: 300, soldCount: 142 },
        { name: 'VIP Fast Lane', priceCents: 3500, quantity: 60, soldCount: 31 },
      ],
    },
    {
      venue: createdVenues[1],
      organizerId: clubOwner.id,
      title: 'Volksgarten Gold Nights',
      description: 'Elegante House- & Disco-Classics im historischen Pavillon mit Special Guest DJs.',
      startTime: nextWeekdayIso(5, 22),
      genre: 'House',
      lineup: ['Mila Laurent', 'Studio 54 Collective'],
      dresscode: 'Elegant / Upscale',
      minAge: 21,
      featured: true,
      verificationStatus: 'approved',
      coverImageUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
      tiers: [
        { name: 'Early Bird', priceCents: 1500, quantity: 100, soldCount: 100 },
        { name: 'Regular', priceCents: 2200, quantity: 250, soldCount: 112 },
        { name: 'VIP Lounge Access', priceCents: 4500, quantity: 40, soldCount: 22 },
      ],
    },
    {
      venue: createdVenues[2],
      organizerId: eventManager.id,
      title: 'OBSIDIAN: Melodic Techno Ritual',
      description: 'Deep & Melodic Techno all night long auf der Funktion-One Anlage.',
      startTime: nextWeekdayIso(6, 23),
      genre: 'Electronic / Melodic',
      lineup: ['Nachtschatt', 'Klara V.', 'B2B Secret Guest'],
      dresscode: 'All Black',
      minAge: 19,
      featured: false,
      verificationStatus: 'approved',
      coverImageUrl: 'https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1200&q=80',
      tiers: [
        { name: 'Early Entry', priceCents: 1000, quantity: 80, soldCount: 51 },
        { name: 'Regular', priceCents: 1600, quantity: 220, soldCount: 74 },
        { name: 'Backstage Pass', priceCents: 3900, quantity: 25, soldCount: 25 },
      ],
    },
    {
      venue: createdVenues[0],
      organizerId: eventManager.id,
      title: 'Pulse Warehouse Showcase (Anfrage)',
      description: 'Gast-Event-Anfrage von Pulse Events AT an Prater Dome.',
      startTime: nextWeekdayIso(6, 23, 0, 1),
      genre: 'Techno',
      lineup: ['Pulse Residents'],
      dresscode: 'All Black',
      minAge: 18,
      featured: false,
      verificationStatus: 'pending',
      coverImageUrl: 'https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=1200&q=80',
      tiers: [{ name: 'Regular', priceCents: 2000, quantity: 250, soldCount: 0 }],
    },
  ];

  const createdTiers: Array<{ eventId: number; venueId: number; tierId: number; priceCents: number }> = [];
  for (const cfg of eventSpecs) {
    const [evt] = await db
      .insert(events)
      .values({
        venueId: cfg.venue.id,
        organizerId: cfg.organizerId,
        title: cfg.title,
        slug: slugify(cfg.title),
        description: cfg.description,
        startTime: cfg.startTime,
        endTime: new Date(new Date(cfg.startTime).getTime() + 6 * 3600_000).toISOString(),
        coverImageUrl: cfg.coverImageUrl,
        status: cfg.verificationStatus === 'approved' ? 'published' : 'draft',
        verificationStatus: cfg.verificationStatus,
        minAge: cfg.minAge,
        genre: cfg.genre,
        lineup: JSON.stringify(cfg.lineup),
        dresscode: cfg.dresscode,
        featured: cfg.featured,
        waitlistEnabled: true,
      })
      .returning();

    for (const tier of cfg.tiers) {
      const [tc] = await db
        .insert(ticketCategories)
        .values({
          eventId: evt.id,
          name: tier.name,
          priceCents: tier.priceCents,
          quantity: tier.quantity,
          soldCount: tier.soldCount,
          available: true,
        })
        .returning();
      createdTiers.push({ eventId: evt.id, venueId: cfg.venue.id, tierId: tc.id, priceCents: tier.priceCents });
    }
  }

  // Waitlist sample
  await db.insert(waitlistEntries).values({ eventId: createdTiers[4].eventId, userId: guest.id, notified: false });

  // Bookings across 7 days
  const sampleBookings = [
    { daysAgo: 6, tierIdx: 1, qty: 2, status: 'scanned', usePromoter: true },
    { daysAgo: 5, tierIdx: 2, qty: 3, status: 'paid', usePromoter: false },
    { daysAgo: 4, tierIdx: 5, qty: 2, status: 'paid', usePromoter: true },
    { daysAgo: 3, tierIdx: 3, qty: 1, status: 'paid', usePromoter: true },
    { daysAgo: 2, tierIdx: 6, qty: 2, status: 'paid', usePromoter: false },
    { daysAgo: 1, tierIdx: 2, qty: 4, status: 'paid', usePromoter: true },
    { daysAgo: 0, tierIdx: 1, qty: 2, status: 'paid', usePromoter: true },
  ];

  let firstBookingId = 0;
  for (const sb of sampleBookings) {
    const t = createdTiers[sb.tierIdx] || createdTiers[0];
    const total = t.priceCents * sb.qty;
    const fees = calculateRevenueSplit(total, 80, sb.usePromoter);
    const createdAt = new Date(Date.now() - sb.daysAgo * 86400_000).toISOString();
    const [bk] = await db
      .insert(bookings)
      .values({
        userId: guest.id,
        venueId: t.venueId,
        eventId: t.eventId,
        ticketCategoryId: t.tierId,
        promoterId: sb.usePromoter ? promoter.id : null,
        type: 'ticket',
        status: sb.status,
        quantity: sb.qty,
        totalAmountCents: total,
        platformFeeCents: fees.platformFeeCents,
        organizerAmountCents: fees.organizerAmountCents,
        promoterCommissionCents: fees.promoterCommissionCents,
        qrCodeToken: randomToken(),
        paidAt: createdAt,
        scannedAt: sb.status === 'scanned' ? createdAt : null,
        scannedByUserId: sb.status === 'scanned' ? bouncer.id : null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();
    if (!firstBookingId) firstBookingId = bk.id;
  }

  // Alliance Redemptions for 80/20 Settlement calculation
  const allVenueBenefits = await db.select().from(allianceVenueBenefits);
  if (allVenueBenefits.length >= 2) {
    await db.insert(allianceRedemptions).values([
      { userId: guest.id, venueId: allVenueBenefits[0].venueId, benefitId: allVenueBenefits[0].id, pointsAwarded: 20 },
      { userId: promoter.id, venueId: allVenueBenefits[0].venueId, benefitId: allVenueBenefits[1].id, pointsAwarded: 5 },
      { userId: guest.id, venueId: allVenueBenefits[3]?.venueId || allVenueBenefits[0].venueId, benefitId: allVenueBenefits[3]?.id || allVenueBenefits[0].id, pointsAwarded: 20 },
    ]);
  }

  // Sample Fraud Log, Report & Notifications
  await db.insert(fraudLogs).values({
    bookingId: firstBookingId || null,
    attemptedBy: bouncer.id,
    qrToken: 'DUPLICATE-SCAN-ATTEMPT',
    reason: 'Ticket wurde bereits vor 12 Minuten am Haupteingang gescannt',
    ipAddress: '192.168.1.24',
  });

  await db.insert(reports).values({
    reporterId: guest.id,
    targetType: 'review',
    targetId: 1,
    reason: 'Spam / Werbung',
    description: 'Beispiel-Meldung für die Moderations-Queue.',
    status: 'open',
  });

  await db.insert(notifications).values([
    {
      userId: guest.id,
      type: 'ticket',
      title: 'Dein QR-Ticket ist bereit!',
      message: 'NEON PULSE: Prater Dome Tonight — Offline im Wallet gespeichert.',
      read: false,
    },
    {
      userId: guest.id,
      type: 'alliance',
      title: 'Clubify Alliance Premium aktiv',
      message: 'Du kannst jetzt Freien Eintritt & Fast Lane bei allen Partner-Clubs einlösen.',
      read: false,
    },
  ]);

  await db.insert(auditLogs).values({
    userId: admin.id,
    action: 'CLUBIFY_V4_SEEDED',
    entityType: 'System',
    changes: JSON.stringify({ venues: createdVenues.length, roles: 8 }),
    ipAddress: '127.0.0.1',
  });

  // Phase 2 Seed: Flash Deals, Crew Check-ins & VIP Table Split
  const praterVenue = createdVenues[0];
  const kleinodVenue = createdVenues.find((v) => v.kind === 'bar') || createdVenues[0];
  if (praterVenue && kleinodVenue) {
    const in90m = new Date(Date.now() + 480 * 60_000).toISOString();
    const in120m = new Date(Date.now() + 600 * 60_000).toISOString();
    await db.insert(flashDeals).values([
      {
        venueId: praterVenue.id,
        createdBy: clubOwner.id,
        title: 'Gratis Eintritt bis 00:30 Uhr',
        description: 'Zeige deinen Flash-QR am Haupteingang — limitiert auf die nächsten 30 Clubify Gäste.',
        discountLabel: 'FREE ENTRY',
        maxClaims: 30,
        claimedCount: 11,
        expiresAt: in90m,
        translations: JSON.stringify({
          en: {
            title: 'Free Entry until 00:30',
            description: 'Show your Flash QR at the main entrance — limited to the next 30 Clubify guests.',
            discountLabel: 'FREE ENTRY',
          },
          es: {
            title: 'Entrada gratis hasta las 00:30',
            description: 'Muestra tu QR Flash en la entrada principal — limitado a los próximos 30 invitados.',
            discountLabel: 'GRATIS',
          },
          it: {
            title: 'Ingresso gratuito fino alle 00:30',
            description: 'Mostra il tuo QR Flash all’ingresso principale — limitato ai prossimi 30 ospiti.',
            discountLabel: 'GRATIS',
          },
          fr: {
            title: 'Entrée gratuite jusqu’à 00h30',
            description: 'Présentez votre QR Flash à l’entrée principale — limité aux 30 prochains invités.',
            discountLabel: 'GRATUIT',
          },
        }),
        active: true,
      },
      {
        venueId: kleinodVenue.id,
        createdBy: barOwner.id,
        title: '2-for-1 Signature Cocktails',
        description: 'Gültig an der Main Bar bei Vorzeigen des Clubify Flash-Passes.',
        discountLabel: '2 FOR 1',
        maxClaims: 25,
        claimedCount: 7,
        expiresAt: in120m,
        translations: JSON.stringify({
          en: {
            title: '2-for-1 Signature Cocktails',
            description: 'Valid at the Main Bar when showing your Clubify Flash Pass.',
            discountLabel: '2 FOR 1',
          },
          es: {
            title: '2x1 Cócteles de Autor',
            description: 'Válido en la barra principal mostrando tu Clubify Flash Pass.',
            discountLabel: '2 POR 1',
          },
          it: {
            title: '2x1 Cocktail d’Autore',
            description: 'Valido al bancone principale mostrando il tuo Clubify Flash Pass.',
            discountLabel: '2 PER 1',
          },
          fr: {
            title: '2 pour 1 Cocktails Signature',
            description: 'Valable au bar principal sur présentation de votre Clubify Flash Pass.',
            discountLabel: '2 POUR 1',
          },
        }),
        active: true,
      },
    ]);

    // Seed 5-language Venue descriptions for Prater Dome & Kleinod Cocktailbar
    await db
      .update(venues)
      .set({
        translations: JSON.stringify({
          en: {
            description:
              "Austria's largest mega-club with 4 floors, festival-grade laser show, VIP galleries, and international headliners.",
            happyHourDesc: '2-for-1 Welcome Longdrinks & Free Entry for Alliance Members until 23:30',
          },
          es: {
            description:
              'La discoteca más grande de Austria con 4 pistas, espectáculo láser de festival, galerías VIP y DJs internacionales.',
            happyHourDesc: '2x1 en copas de bienvenida y entrada gratis para miembros Alliance hasta las 23:30',
          },
          it: {
            description:
              'Il più grande mega-club d’Austria con 4 piste, laser show da festival, gallerie VIP e DJ internazionali.',
            happyHourDesc: '2x1 Welcome Longdrink e ingresso gratuito per i membri Alliance fino alle 23:30',
          },
          fr: {
            description:
              'Le plus grand méga-club d’Autriche avec 4 salles, show laser de festival, galeries VIP et DJs internationaux.',
            happyHourDesc: '2 pour 1 sur les long drinks et entrée gratuite pour les membres Alliance jusqu’à 23h30',
          },
        }),
      })
      .where(eq(venues.id, praterVenue.id));

    await db
      .update(venues)
      .set({
        translations: JSON.stringify({
          en: {
            description:
              'Award-winning signature cocktails, velvet lounge atmosphere, and late-night beats in the heart of Vienna.',
            happyHourDesc: 'Afterwork Spritz & Classic Cocktails -25% until 20:30',
          },
          es: {
            description:
              'Cócteles de autor premiados, ambiente lounge aterciopelado y música late-night en el centro de Viena.',
            happyHourDesc: 'Afterwork Spritz y Cócteles Clásicos -25% hasta las 20:30',
          },
          it: {
            description:
              'Cocktail d’autore premiati, atmosfera lounge in velluto e ritmi late-night nel cuore di Vienna.',
            happyHourDesc: 'Afterwork Spritz & Cocktail Classici -25% fino alle 20:30',
          },
          fr: {
            description:
              'Cocktails signature primés, ambiance lounge feutrée et beats late-night au cœur de Vienne.',
            happyHourDesc: 'Afterwork Spritz & Cocktails Classiques -25% jusqu’à 20h30',
          },
        }),
      })
      .where(eq(venues.id, kleinodVenue.id));

    const extraVenueTranslations: Record<string, Record<string, Record<string, string>>> = {
      'Volksgarten Clubdisco': {
        de: { description: 'Legendäre Open-Air- & Indoor-Location mitten im historischen Hofburg-Garten. Sommer-Pavillon, Wintergarten & stilvolle Nächte.' },
        en: { description: 'Legendary open-air & indoor venue inside the historic Hofburg garden. Summer pavilion, winter garden & stylish nights.' },
        es: { description: 'Legendario club al aire libre e interior en los históricos jardines de Hofburg. Pabellón de verano y noches elegantes.' },
        it: { description: 'Leggendario club all’aperto e al chiuso nei giardini storici dell’Hofburg. Padiglione estivo e notti eleganti.' },
        fr: { description: 'Club légendaire en plein air et en intérieur au cœur des jardins de la Hofburg. Pavillon d’été et nuits élégantes.' },
      },
      'O - der Klub': {
        de: { description: 'Underground-Ästhetik trifft Funktion-One Soundsystem direkt unter der Albertina. Melodic Techno & Deep House.' },
        en: { description: 'Underground aesthetic meets a Funktion-One sound system right below the Albertina. Melodic Techno & Deep House.' },
        es: { description: 'Estética underground con sistema de sonido Funktion-One bajo la Albertina. Melodic Techno y Deep House.' },
        it: { description: 'Estetica underground e impianto audio Funktion-One proprio sotto l’Albertina. Melodic Techno e Deep House.' },
        fr: { description: 'Esthétique underground et système audio Funktion-One juste sous l’Albertina. Melodic Techno & Deep House.' },
      },
      'Postgarage Graz': {
        de: { description: 'Legendärer 3-Floor-Club in Graz für Techno, Drum & Bass und elektronische Clubkultur.' },
        en: { description: 'Legendary 3-floor club in Graz dedicated to Techno, Drum & Bass and electronic club culture.' },
        es: { description: 'Legendario club de 3 pistas en Graz para Techno, Drum & Bass y cultura electrónica.' },
        it: { description: 'Leggendario club su 3 piste a Graz per Techno, Drum & Bass e cultura elettronica.' },
        fr: { description: 'Club légendaire sur 3 salles à Graz dédié à la Techno, Drum & Bass et culture électronique.' },
      },
      'Dachboden 25hours': {
        de: { description: 'Rooftop-Cocktailbar mit Panorama über Wien, Live-DJ-Sets zum Sonnenuntergang und entspanntem Publikum.', happyHourDesc: 'Sunset Aperitivo & Rooftop Specials' },
        en: { description: 'Rooftop cocktail bar with panoramic views over Vienna, sunset live DJ sets and a relaxed crowd.', happyHourDesc: 'Sunset Aperitivo & Rooftop Specials' },
        es: { description: 'Bar de cócteles en azotea con vistas panorámicas de Viena, DJs al atardecer y ambiente relajado.', happyHourDesc: 'Aperitivo al atardecer y especiales en la azotea' },
        it: { description: 'Cocktail bar panoramico sui tetti di Vienna con DJ set al tramonto e atmosfera rilassata.', happyHourDesc: 'Aperitivo al tramonto e specialità rooftop' },
        fr: { description: 'Bar à cocktails rooftop avec vue panoramique sur Vienne, DJ sets au coucher du soleil et ambiance détendue.', happyHourDesc: 'Apéritif au coucher du soleil et offres rooftop' },
      },
      'The Birdyard Salzburg': {
        de: { description: 'Moderne Bar & Kitchen mit kreativen Infusions, Craft Spirits und wöchentlichen Vinyl-Abenden.', happyHourDesc: 'Highball & Craft Cocktail Happy Hour' },
        en: { description: 'Modern bar & kitchen featuring creative infusions, craft spirits and weekly vinyl nights.', happyHourDesc: 'Highball & Craft Cocktail Happy Hour' },
        es: { description: 'Bar y cocina moderna con infusiones creativas, destilados artesanales y noches semanales de vinilo.', happyHourDesc: 'Happy Hour de Highballs y cócteles artesanales' },
        it: { description: 'Bar e cucina moderna con infusi creativi, distillati artigianali e serate settimanali in vinile.', happyHourDesc: 'Happy Hour Highball e cocktail artigianali' },
        fr: { description: 'Bar et cuisine moderne proposant infusions créatives, spiritueux artisanaux et soirées vinyle.', happyHourDesc: 'Happy Hour Highballs & cocktails artisanaux' },
      },
    };
    for (const v of createdVenues) {
      const tr = extraVenueTranslations[v.name];
      if (tr) {
        await db.update(venues).set({ translations: JSON.stringify(tr) }).where(eq(venues.id, v.id));
      }
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    await db.insert(crewCheckins).values([
      {
        userId: guest.id,
        venueId: praterVenue.id,
        crewCode: 'WIEN-VIP',
        vibeNote: 'Mainfloor brennt schon, Sound ist 10/10!',
        currentTrack: 'Fred again.. — Delilah (pull me out of this)',
        goingDate: todayStr,
      },
      {
        userId: promoter.id,
        venueId: praterVenue.id,
        crewCode: 'WIEN-VIP',
        vibeNote: 'Ab 23:30 am VIP-Eingang — wer kommt noch?',
        currentTrack: 'Anyma & Chris Avantgarde — Consciousness',
        goingDate: todayStr,
      },
      {
        userId: eventManager.id,
        venueId: kleinodVenue.id,
        crewCode: 'PREDRINK',
        vibeNote: 'Warm-up Drinks im Kleinod bevor wir weiterziehen',
        currentTrack: 'Peggy Gou — (It Goes Like) Nanana',
        goingDate: todayStr,
      },
    ]);

    const [demoSplit] = await db
      .insert(tableSplits)
      .values({
        token: 'SPLIT-VIPPRATER1',
        hostUserId: guest.id,
        venueId: praterVenue.id,
        title: 'VIP Mainstage Bottle Table (Belvedere 1.75L)',
        totalCents: 48000,
        splitCount: 4,
        perPersonCents: 12000,
        bookingDate: nextWeekdayIso(6, 23, 0),
        status: 'open',
      })
      .returning();

    await db.insert(tableSplitShares).values([
      {
        splitId: demoSplit.id,
        userId: guest.id,
        guestName: guest.name,
        guestEmail: guest.email,
        amountCents: 12000,
        status: 'paid',
        qrCodeToken: 'VIP-SPLIT-DEMOHOST1',
      },
      {
        splitId: demoSplit.id,
        userId: promoter.id,
        guestName: promoter.name,
        guestEmail: promoter.email,
        amountCents: 12000,
        status: 'paid',
        qrCodeToken: 'VIP-SPLIT-DEMOPAIR2',
      },
    ]);
  }

  // Bulk realistic dummy data (+50 of every entity across DACH cities!)
  await seedBulkData({
    passwordHash,
    adminId: admin.id,
    clubOwnerId: clubOwner.id,
    barOwnerId: barOwner.id,
    eventManagerId: eventManager.id,
    bouncerId: bouncer.id,
    promoterId: promoter.id,
    benefitTypeIds: benefitTypes.map((b) => b.id),
  });

  console.log('Clubify Full V3+ Seed complete (with 50+ bulk dataset):', {
    admin: admin.email,
    club_owner: clubOwner.email,
    bar_owner: barOwner.email,
    event_manager: eventManager.email,
    bouncer: bouncer.email,
    promoter: promoter.email,
    moderator: moderator.email,
    user: guest.email,
  });
}

const isDirectRun = process.argv[1]?.includes('seed');
if (isDirectRun) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
