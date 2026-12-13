import { eq } from 'drizzle-orm';
import { calculateRevenueSplit } from '@clubify/shared';
import { db } from './index.js';
import {
  allianceRedemptions,
  allianceVenueBenefits,
  auditLogs,
  bottlePackages,
  bookings,
  crewCheckins,
  events,
  flashDeals,
  fraudLogs,
  reports,
  reservations,
  reviews,
  ticketCategories,
  users,
  venueApplications,
  venues,
  venueStaff,
  venueSubscriptions,
  venueTables,
  venueZones,
} from './schema.js';
import { slugify } from '../lib/slug.js';

const CITIES = [
  { name: 'Wien', lat: 48.2082, lng: 16.3738, streets: ['Kärntner Ring', 'Gumpendorfer Straße', 'Währinger Gürtel', 'Donaukanal Promenade', 'Mariahilfer Straße', 'Praterstraße', 'Schottenring', 'Spittelberggasse'] },
  { name: 'Graz', lat: 47.0707, lng: 15.4395, streets: ['Herrengasse', 'Lendplatz', 'Grieskai', 'Sporgasse', 'Südtiroler Platz', 'Jakominiplatz'] },
  { name: 'Salzburg', lat: 47.8095, lng: 13.055, streets: ['Getreidegasse', 'Rudolfskai', 'Linzer Gasse', 'Steingasse', 'Giselakai'] },
  { name: 'Linz', lat: 48.3069, lng: 14.2858, streets: ['Landstraße', 'Altstadt', 'Hauptplatz', 'Untere Donaulände', 'Pfarrplatz'] },
  { name: 'Innsbruck', lat: 47.2692, lng: 11.4041, streets: ['Maria-Theresien-Straße', 'Bogenmeile', 'Herzog-Friedrich-Straße', 'Ing.-Etzel-Straße'] },
  { name: 'Klagenfurt', lat: 46.6365, lng: 14.3122, streets: ['Alter Platz', 'Herrengasse', 'Osterwitzgasse', 'Villacher Ring'] },
  { name: 'München', lat: 48.1351, lng: 11.582, streets: ['Maximilianstraße', 'Sonnenstraße', 'Kultfabrik Werksviertel', 'Leopoldstraße'] },
  { name: 'Zürich', lat: 47.3769, lng: 8.5417, streets: ['Langstrasse', 'Hardbrücke', 'Niederdorfstrasse', 'Talstrasse'] },
];

const CLUB_IMAGES = [
  'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1574391884720-bbc3740c59d1?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=1200&q=80',
];

const BAR_IMAGES = [
  'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1525268323446-0505b6fe7778?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=1200&q=80',
];

const CLUB_NAMES = [
  'Grelle Forelle', 'Flex Donaukanal', 'Sass Music Club', 'Babenberger Passage', 'U4 Classic Club',
  'Werk Wien', 'Camera Club', 'Ponyhof Club', 'Fluc Wanne', 'Celeste Basement',
  'Club Schwarzenberg', 'VIEiPEE Hip-Hop Club', 'Platzhirsch Club', 'Loco Club Vienna', 'Club U Karlsplatz',
  'P.P.C. Graz', 'Dom im Berg', 'Club Motion Graz', 'Kottulinsky Club', 'Niesenberger Bunker',
  'Half Moon Salzburg', 'City Beats Salzburg', 'Soda Club Salzburg', 'Rockhouse Vault', 'Flip Club Salzburg',
  'Remembar Linz', 'Club Spielplatz Linz', 'Solaris Club', 'Kapu Underground', 'A1 Musikpark Linz',
  'Tante Emma Innsbruck', 'Queens Club Innsbruck', 'Hofgarten Club', 'Blue Chip Club', 'Kater Noster',
  'Bollwerk Klagenfurt', 'Stereo Club', 'Fritz Club', 'Klagenfurt Warehouse', 'V-Club Villach',
  'Blitz Music Club', 'P1 Club München', 'Rote Sonne', 'Harry Klein Vault', 'Bahnwärter Thiel',
  'Kaufleuten Club', 'Hive Club Zürich', 'Friedas Büxe', 'Klaus Underground', 'Supermarket Club',
  'Klangwerk Arena', 'Subzero Bunker',
  // +40 Extra Clubs across DACH
  'The Loft Gürtel', 'Chaya Fuera', 'Gürtelbräu Basement', 'Club Berlin Wien', 'Kramladen Club',
  'Roxy Club Wien', 'Empire St. Martin', 'Monkeys Club Graz', 'Mausefalle Graz', 'Postgarage Graz',
  'Take Five Salzburg', 'Daimler’s Club Salzburg', 'Watzmann Keller', 'Segabar Salzburg', 'Kulturfabrik Salzburg',
  'Cembrankeller Linz', 'Musikpark A1 Plus', 'Cheeese Club Linz', 'Posthof Arena', 'Sputnik Rockclub',
  'M+Club Innsbruck', 'Dachsbau Club', 'Weekender Club', 'Filou Innsbruck', 'P.M.K. Bunker',
  'Fabrik Klagenfurt', 'Kamasutra Club', 'Nachtschicht Klagenfurt', 'Mausefalle Villach', 'Drop In Club',
  'Neuraum München', '089 Bar & Club', 'Call me Drella', 'Milchbar München', 'Sweet Club München',
  'Mascotte Club Zürich', 'Plaza Klub Zürich', 'Jade Club Zürich', 'Exil Club Zürich', 'Aura Club Zürich',
];

const BAR_NAMES = [
  'Loos American Bar', 'Roberto American Bar', 'Hammond Bar', 'Truth & Dare Bar', 'Miranda Bar',
  'Tür 7 Speakeasy', 'Needle Vinyl Bar', 'Dino’s Apothecary Bar', 'Krypt Bar', 'Luster Rooftop',
  'Aurora Rooftop Bar', 'Josef Cocktailbar', 'Eberts Cocktailbar', 'Kanzlei Cocktail Lounge', 'Planter’s Club',
  'Katze Katze Graz', 'Ernst Fuchs Bar', 'Rangoon Cocktailbar', 'O’Carolan’s Lounge', 'Bar Amouro',
  'Mentors Bar Salzburg', 'Burdock Punch & Bar', 'Mayday Bar Hangar', 'Darwins Cocktailbar', 'Alchimiste Belge',
  'Frau Dietrich Linz', 'Lennox Bar', 'Jägerstüberl Speakeasy', 'Sky Garden Linz', 'Die Bar am Kai',
  '360° Lichtblick Bar', 'Liquid Diary Innsbruck', 'Fuchs & Hase Bar', 'Stage 12 Cocktailbar', 'Krahvogel Lounge',
  'Gates Bar Klagenfurt', 'Wörthersee Sunset Bar', 'Hafenstadt Urban Bar', 'Magdas Cocktail Room', 'Velvet Monkey',
  'Schumann’s Bar', 'Bar Gabányi', 'Pusser’s Cocktailbar', 'Ory Bar München', 'High Bar Werksviertel',
  'Old Crow Zürich', 'Widder Bar', 'Tales Bar', 'Bar Münster', 'Clouds Bar Tower',
  'Nocturne Mixology', 'Midnight Botanica',
  // +40 Extra Bars across DACH
  'Kleinod Prunkstück', 'If Dogs Run Free', 'Matiki Bar Wien', 'Botanical Garden Bar', 'Lamee Rooftop',
  'Atmosphere Rooftop', 'Neni am Wasser', 'Mon Ami Bar', 'Heuer am Karlsplatz', 'Kleine Bar Wien',
  'Baristas & Spirits Graz', 'Churchill Bar Graz', 'Kalte Ente Graz', 'Cohibar Graz', 'Area 5 Rooftop Graz',
  'Stiegl-Keller Lounge', 'Stein Rooftop Salzburg', 'Pepe’s Cocktailbar', 'Flip Lounge Salzburg', 'Szenario Bar',
  'Cubar Linz', 'Walker Bar Linz', 'Glorious Bastards Bar', 'Stadtliebe Lounge', 'Chelsea Pub Linz',
  'Tribaun Craft Bar', '6020 Rooftop Innsbruck', 'Galway Bay Bar', 'Machete Burrito & Bar', 'Zappa Music Bar',
  '1516 Bar Klagenfurt', 'Lakeside Bar Wörthersee', 'Bierhaus Zum Augustin', 'Freudenhaus Lounge', 'Kult Bar',
  'Zephyr Bar München', 'Circle Bar München', 'Trisoux Bar', 'Flushing Meadows Rooftop', 'Negroni Bar München',
  'Kronenhalle Bar Zürich', 'Raygrodski Bar', 'Bar Basso Zürich', 'Dante Bar Zürich', 'George Bar & Grill',
];

const GENRES = ['Techno', 'House', 'Hip-Hop / RnB', 'Electronic / Melodic', 'Pop / Charts', 'Drum & Bass', 'Afro House', 'Indie Dance'];
const DRINKS = ['Signature Cocktails', 'Gin & Tonic', 'Champagner', 'Natural Wine', 'Whisky & Spirits', 'Mezcal & Agave', 'Aperitivo', 'Craft Beer'];
const CROWD_LEVELS = ['chill', 'busy', 'packed', 'full'] as const;
const DRESSCODES = ['Club Chic', 'Smart Casual', 'All Black', 'Elegant / Upscale', 'Casual'];

const FIRST_NAMES = [
  'Lukas', 'Hannah', 'Maximilian', 'Sophie', 'Felix', 'Laura', 'Tobias', 'Lea', 'Jonas', 'Mia',
  'Paul', 'Emma', 'Julian', 'Anna', 'Nico', 'Elena', 'David', 'Sarah', 'Moritz', 'Clara',
  'Jakob', 'Julia', 'Leon', 'Katharina', 'Fabian', 'Nina', 'Simon', 'Valentina', 'Florian', 'Viktoria',
  'Dominik', 'Amelie', 'Sebastian', 'Lara', 'Raphael', 'Johanna', 'Philipp', 'Marlene', 'Elias', 'Celine',
  'Matteo', 'Chiara', 'Marco', 'Alessia', 'Sandro', 'Bianca', 'Kevin', 'Nadine', 'Tim', 'Yasmine',
  'Daniel', 'Tessa', 'Kilian', 'Amina', 'Oskar', 'Sina',
];

const LAST_NAMES = [
  'Gruber', 'Huber', 'Bauer', 'Wagner', 'Müller', 'Pichler', 'Moser', 'Mayer', 'Hofer', 'Leitner',
  'Berger', 'Fuchs', 'Eder', 'Fischer', 'Schmid', 'Winkler', 'Weber', 'Schwarz', 'Maier', 'Schneider',
  'Reiter', 'Mayr', 'Schmidt', 'Wimmer', 'Egger', 'Brunner', 'Lang', 'Baumgartner', 'Auer', 'Binder',
];

const DJ_NAMES = [
  'Klangkuenstler', 'Charlotte de Witte', 'Anyma', 'Peggy Gou', 'Adriatique', 'Boris Brejcha',
  'Fred again..', 'Indira Paganotto', 'Reinier Zonneveld', 'Keinemusik', 'Solomun', 'Kobosil',
  'Mochakk', 'VTSS', 'Sara Landry', 'Ben Böhmer', 'Stephan Bodzin', 'CamelPhat', 'Mathame', 'Innellea',
];

const EVENT_PREFIXES = [
  'NEON PULSE', 'MIDNIGHT RITUAL', 'VELVET NIGHTS', 'SUBZERO TECHNO', 'SOLAR HOUSE',
  'OBSIDIAN RAVE', 'HYPERBASS', 'AFTERHOURS CLUB', 'GOLDEN HOUR SESSIONS', 'ROOFTOP GROOVES',
  'BASSLINE COLLECTIVE', 'ELECTRIC MIRAGE', 'NOCTURNE SESSIONS', 'VOID WAREHOUSE', 'SUPERNOVA VIP',
];

const TRACKS = [
  'Fred again.. — Delilah (pull me out of this)',
  'Anyma & Chris Avantgarde — Consciousness',
  'Peggy Gou — (It Goes Like) Nanana',
  'Keinemusik — Move',
  'Charlotte de Witte — Roar',
  'RÜFÜS DU SOL — Innerbloom',
  'Bicep — Glue',
  'Dom Dolla — Rhyme Dust',
  'Fisher — Losing It',
  'Adriatique — Miracle',
];

const VIBE_NOTES = [
  'Soundanlage ballert heute unglaublich, Floor komplett on fire!',
  'Zero Schlange mit Alliance Fast Lane — perfekter Start!',
  'Signature Espresso Martini 10/10, DJ legt gerade Afro House auf.',
  'Mainfloor ab 01:00 komplett magisch, Lichtshow auf Festival-Level!',
  'VIP-Tisch mit der Crew geteilt, Service extrem schnell.',
  'Rooftop-Blick bei Sonnenuntergang + kalte Drinks — unschlagbar.',
  'Underground Vibe pur, nur echte Musikliebhaber auf der Tanzfläche.',
];

const REVIEW_TEXTS = [
  'Unfassbare Stimmung, top Soundsystem und super freundliches Personal an der Bar.',
  'Schneller QR-Einlass ohne Warten, die Lichtshow auf dem Mainfloor war der Wahnsinn!',
  'Weltklasse Cocktails, entspanntes Publikum und richtig gute Musikauswahl.',
  'Der VIP-Bereich war jeden Cent wert — wir haben den Tisch direkt über Clubify geteilt.',
  'Sehr sauberer Club, faire Preise für Wien und die Live-Auslastungsanzeige hat exakt gestimmt.',
  'Alliance Pass hat in 1 Sekunde funktioniert, gratis Welcome Shot direkt an der Bar bekommen!',
  'Coole Location mit besonderem Flair, am Wochenende früh kommen lohnt sich.',
];

function pickCityForVenue(name: string, fallbackIdx: number) {
  const n = name.toLowerCase();
  const find = (cityName: string) => CITIES.find((c) => c.name === cityName)!;
  if (/wien|vienna|donaukanal|gürtel|karlsplatz|babenberger|schwarzenberg|vieipee|platzhirsch|grelle forelle|flex |sass |u4 |camera club|ponyhof|fluc |celeste|chaya fuera|kramladen|roxy |loos |roberto |hammond|truth & dare|miranda|tür 7|needle vinyl|dino’s|krypt |luster |aurora rooftop|josef |eberts |kanzlei |planter’s|kleinod|if dogs|matiki|lamee|neni am wasser|heuer am|mon ami|o - der klub|volksgarten|pratersauna|dorian gray|auslage|kantine club|fischhalle|25hours dachboden|das loft bar|motto am fluss|skyline cocktail|oben rooftop|fitzcarraldo|bar campari/.test(n)) {
    return find('Wien');
  }
  if (/graz|p\.p\.c\.|dom im berg|kottulinsky|niesenberger|katze katze|ernst fuchs|rangoon|o’carolan|amouro|postgarage|monkeys|cohibar|kalte ente|churchill|baristas|area 5|kulturhaus bunker|club motion|orange club|salsa house|glockenspiel bar|alte post bar|schlossberg/.test(n)) {
    return find('Graz');
  }
  if (/salzburg|half moon|rockhouse|mentors|burdock|mayday bar|darwins|alchimiste|take five|daimler|watzmann|segabar|stiegl|stein rooftop|pepe’s|szenario|soda lounge|republic club|city beats|bazar club|steinterrasse|die weisse|goldene kugel|brauhaus bar|haus der musik|mozart lounge/.test(n)) {
    return find('Salzburg');
  }
  if (/linz|remembar|kapu |solaris|musikpark|frau dietrich|lennox|jägerstüberl|sky garden|bar am kai|cembrankeller|cheeese|posthof|sputnik|cubar|walker |glorious bastards|stadtliebe|chelsea|empire |donau club|cembran underground|stadtwerkstatt|tabakfabrik|ars electronica|sandwirt lounge|glorious bar/.test(n)) {
    return find('Linz');
  }
  if (/innsbruck|tante emma|queens club|hofgarten|blue chip|kater noster|360°|liquid diary|fuchs & hase|stage 12|krahvogel|dachsbau|weekender|filou|p\.m\.k\.|tribaun|6020|galway|machete|zappa|club cube|bogen 13|jimmys |innblick|cloud nine/.test(n)) {
    return find('Innsbruck');
  }
  if (/klagenfurt|villach|wörthersee|bollwerk|stereo club|fritz club|gates bar|hafenstadt|magdas|velvet|fabrik |kamasutra|nachtschicht|mausefalle|drop in|1516 |lakeside|augustin|freudenhaus|kult bar|seepark lounge|lendhafen/.test(n)) {
    return find('Klagenfurt');
  }
  if (/münchen|089|p1 |blitz music|rote sonne|harry klein|bahnwärter|schumann|gabányi|pusser’s|ory bar|werksviertel|neuraum|drella|milchbar|sweet club|zephyr|circle bar|trisoux|flushing|negroni|havana club|muffatwerk|crux hip|blitz rooftop|substanz|boilerman|james june/.test(n)) {
    return find('München');
  }
  if (/zürich|kaufleuten|hive |friedas|klaus |supermarket|old crow|widder bar|tales|bar münster|clouds bar|mascotte|plaza klub|jade club|exil |aura |kronenhalle|raygrodski|bar basso|dante bar|george bar|härterei|rote fabrik|barfüsser|bellevue|sihlporte|rimini|frau gerolds|sphères|el lokal/.test(n)) {
    return find('Zürich');
  }
  return CITIES[fallbackIdx % CITIES.length];
}

function jitter(base: number, seed: number, spread = 0.04): number {
  const s = Math.sin(seed * 91.3458) * 43758.5453;
  const frac = s - Math.floor(s);
  return Number((base + (frac - 0.5) * spread).toFixed(6));
}

async function batchInsert<T>(table: any, rows: T[], chunkSize = 40): Promise<any[]> {
  const out: any[] = [];
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    if (chunk.length > 0) {
      const res = (await db.insert(table).values(chunk).returning()) as any[];
      out.push(...res);
    }
  }
  return out;
}

export async function seedBulkData(ctx: {
  passwordHash: string;
  adminId: number;
  clubOwnerId: number;
  barOwnerId: number;
  eventManagerId: number;
  bouncerId: number;
  promoterId: number;
  benefitTypeIds: number[];
}) {
  const now = Date.now();
  const in30Days = new Date(now + 30 * 86400_000).toISOString();

  // 1. +56 Realistic Users across DACH cities (24 live online right now!)
  const bulkUserRows = FIRST_NAMES.map((fn, idx) => {
    const ln = LAST_NAMES[idx % LAST_NAMES.length];
    const city = CITIES[idx % CITIES.length];
    const role =
      idx % 14 === 0
        ? 'club_owner'
        : idx % 14 === 1
          ? 'bar_owner'
          : idx % 14 === 2
            ? 'event_manager'
            : idx % 14 === 3
              ? 'promoter'
              : idx % 14 === 4
                ? 'bouncer'
                : 'user';
    const tier = idx % 5 === 0 ? 'elite' : idx % 3 === 0 ? 'premium' : idx % 2 === 0 ? 'explorer' : 'none';
    const isOnline = idx < 24;
    const activeAgoMin = isOnline ? (idx % 12) : 60 + idx * 45;
    return {
      name: `${fn} ${ln}`,
      username: `${fn.toLowerCase()}_${ln.toLowerCase()}_${idx + 10}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${idx + 10}@clubify.demo`,
      phone: `+43 660 ${String(1000000 + idx * 13721).slice(0, 7)}`,
      passwordHash: ctx.passwordHash,
      role,
      allianceTier: tier,
      allianceStatus: tier !== 'none' ? 'active' : 'inactive',
      allianceExpiration: tier !== 'none' ? in30Days : null,
      allianceJoinedAt: tier !== 'none' ? new Date(now - (idx + 3) * 86400_000).toISOString() : null,
      referralCode: `CLB${String(idx + 101)}`,
      lastActiveAt: new Date(now - activeAgoMin * 60_000).toISOString(),
      lastLocation: `${city.name}, Zentrum`,
      lastLat: jitter(city.lat, idx + 1, 0.05),
      lastLng: jitter(city.lng, idx + 101, 0.06),
      loginCount: 3 + ((idx * 7) % 45),
      createdAt: new Date(now - (idx % 35) * 86400_000).toISOString(),
    };
  });
  const createdUsers = await batchInsert(users, bulkUserRows, 28);

  const standardHours = JSON.stringify({
    monday: { open: true, startTime: '18:00', endTime: '02:00' },
    tuesday: { open: true, startTime: '18:00', endTime: '02:00' },
    wednesday: { open: true, startTime: '18:00', endTime: '03:00' },
    thursday: { open: true, startTime: '20:00', endTime: '04:00' },
    friday: { open: true, startTime: '21:00', endTime: '06:00' },
    saturday: { open: true, startTime: '21:00', endTime: '06:00' },
    sunday: { open: true, startTime: '18:00', endTime: '02:00' },
  });

  // 2. +52 Clubs & +52 Bars (= +104 Venues -> 111 Total!) with 5-language translations
  const bulkVenueRows: any[] = [];
  CLUB_NAMES.forEach((name, idx) => {
    const city = pickCityForVenue(name, idx);
    const street = city.streets[idx % city.streets.length];
    const g1 = GENRES[idx % GENRES.length];
    const g2 = GENRES[(idx + 2) % GENRES.length];
    const crowd = CROWD_LEVELS[idx % CROWD_LEVELS.length];
    const cover = CLUB_IMAGES[idx % CLUB_IMAGES.length];
    const hasHH = idx % 3 === 0;
    bulkVenueRows.push({
      ownerId: idx % 5 === 0 ? ctx.clubOwnerId : createdUsers[idx % createdUsers.length].id,
      kind: 'club',
      name,
      slug: `${slugify(name)}-${idx + 10}`,
      description: `Angesagter ${g1}- & ${g2}-Club im Herzen von ${city.name} mit kristallklarem Soundsystem, VIP-Galerie und internationalen Gast-DJs.`,
      address: `${street} ${10 + (idx % 80)}`,
      city: city.name,
      country: city.name === 'München' ? 'DE' : city.name === 'Zürich' ? 'CH' : 'AT',
      lat: jitter(city.lat, idx + 300, 0.045),
      lng: jitter(city.lng, idx + 700, 0.06),
      capacity: 450 + (idx % 12) * 180,
      priceLevel: 2 + (idx % 3),
      minAge: idx % 4 === 0 ? 21 : 18,
      dresscode: DRESSCODES[idx % DRESSCODES.length],
      musicGenres: JSON.stringify([g1, g2]),
      drinkTypes: '[]',
      status: idx === 51 ? 'pending' : 'active',
      crowdLevel: crowd,
      waitMinutes: crowd === 'chill' ? 0 : crowd === 'busy' ? 10 : crowd === 'packed' ? 20 : 35,
      allianceActive: idx % 2 === 0,
      openingHours: standardHours,
      happyHour: hasHH
        ? JSON.stringify({
            enabled: true,
            days: ['friday', 'saturday'],
            startTime: '22:00',
            endTime: '23:30',
            discountPercent: 25,
            description: '2-for-1 Longdrinks & Welcome Shots vor Mitternacht',
          })
        : null,
      coverImageUrl: cover,
      gallery: JSON.stringify([cover, CLUB_IMAGES[(idx + 3) % CLUB_IMAGES.length]]),
      translations: JSON.stringify({
        en: {
          description: `Premier ${g1} & ${g2} nightclub in the heart of ${city.name} with festival sound, VIP booths and international guest DJs.`,
          ...(hasHH ? { happyHourDesc: '2-for-1 longdrinks & welcome shots before midnight' } : {}),
        },
        es: {
          description: `Club nocturno de ${g1} y ${g2} en el corazón de ${city.name} con sonido profesional, zona VIP y DJs internacionales.`,
          ...(hasHH ? { happyHourDesc: '2x1 en copas y chupitos de bienvenida antes de medianoche' } : {}),
        },
        it: {
          description: `Club di ${g1} e ${g2} nel cuore di ${city.name} con impianto audio potente, area VIP e DJ internazionali.`,
          ...(hasHH ? { happyHourDesc: '2x1 long drink e welcome shot prima di mezzanotte' } : {}),
        },
        fr: {
          description: `Club ${g1} & ${g2} incontournable au cœur de ${city.name} avec système audio de pointe, carré VIP et DJs internationaux.`,
          ...(hasHH ? { happyHourDesc: '2 pour 1 sur les long drinks et shots avant minuit' } : {}),
        },
      }),
      viewCount: 180 + ((idx * 97) % 2400),
    });
  });

  BAR_NAMES.forEach((name, idx) => {
    const city = pickCityForVenue(name, idx + 2);
    const street = city.streets[idx % city.streets.length];
    const d1 = DRINKS[idx % DRINKS.length];
    const d2 = DRINKS[(idx + 3) % DRINKS.length];
    const crowd = CROWD_LEVELS[(idx + 1) % CROWD_LEVELS.length];
    const cover = BAR_IMAGES[idx % BAR_IMAGES.length];
    const hasHH = idx % 2 === 0;
    bulkVenueRows.push({
      ownerId: idx % 5 === 0 ? ctx.barOwnerId : createdUsers[(idx + 15) % createdUsers.length].id,
      kind: 'bar',
      name,
      slug: `${slugify(name)}-${idx + 200}`,
      description: `Stilvolle Cocktailbar & Lounge in ${city.name} spezialisiert auf ${d1}, ${d2} und entspannte Late-Night-Beats.`,
      address: `${street} ${5 + (idx % 65)}`,
      city: city.name,
      country: city.name === 'München' ? 'DE' : city.name === 'Zürich' ? 'CH' : 'AT',
      lat: jitter(city.lat, idx + 900, 0.045),
      lng: jitter(city.lng, idx + 1200, 0.06),
      capacity: 80 + (idx % 8) * 35,
      priceLevel: 2 + (idx % 3),
      minAge: 18,
      dresscode: 'Smart Casual',
      musicGenres: '[]',
      drinkTypes: JSON.stringify([d1, d2]),
      status: idx === 51 ? 'pending' : 'active',
      crowdLevel: crowd,
      waitMinutes: crowd === 'chill' ? 0 : crowd === 'busy' ? 5 : 15,
      allianceActive: idx % 2 === 0,
      openingHours: standardHours,
      happyHour: hasHH
        ? JSON.stringify({
            enabled: true,
            days: ['thursday', 'friday', 'saturday'],
            startTime: '18:00',
            endTime: '20:30',
            discountPercent: 25,
            description: 'Afterwork Signature Cocktails & Aperitivo -25%',
          })
        : null,
      coverImageUrl: cover,
      gallery: JSON.stringify([cover, BAR_IMAGES[(idx + 2) % BAR_IMAGES.length]]),
      translations: JSON.stringify({
        en: {
          description: `Stylish cocktail bar & lounge in ${city.name} specializing in ${d1}, ${d2} and smooth late-night beats.`,
          ...(hasHH ? { happyHourDesc: 'Afterwork signature cocktails & aperitivo 25% off' } : {}),
        },
        es: {
          description: `Elegante coctelería y lounge en ${city.name} especializada en ${d1}, ${d2} y buena música nocturna.`,
          ...(hasHH ? { happyHourDesc: 'Cócteles de autor afterwork y aperitivo con 25% dto.' } : {}),
        },
        it: {
          description: `Elegante cocktail bar & lounge a ${city.name} specializzato in ${d1}, ${d2} e atmosfere late-night.`,
          ...(hasHH ? { happyHourDesc: 'Cocktail d’autore afterwork e aperitivo -25%' } : {}),
        },
        fr: {
          description: `Bar à cocktails & lounge raffiné à ${city.name}, spécialisé en ${d1}, ${d2} et beats nocturnes.`,
          ...(hasHH ? { happyHourDesc: 'Cocktails signature afterwork & apéritif -25 %' } : {}),
        },
      }),
      viewCount: 140 + ((idx * 83) % 1900),
    });
  });

  const bulkVenues = await batchInsert(venues, bulkVenueRows, 25);

  // Venue Subscriptions, Sample VIP Bottle Packages, Zones, Tables & Alliance Benefits for bulk venues
  await batchInsert(
    venueSubscriptions,
    bulkVenues.map((v, i) => ({
      venueId: v.id,
      planName: i % 5 === 0 ? 'elite' : i % 2 === 0 ? 'premium' : 'basic',
      status: 'active',
      endsAt: in30Days,
    })),
    40
  );

  await batchInsert(
    bottlePackages,
    bulkVenues.slice(0, 120).map((v, i) => ({
      venueId: v.id,
      name: i % 2 === 0 ? 'VIP Mainstage Table' : 'Gold Lounge Booth',
      description: 'Reservierter Premium-Tisch inkl. bevorzugtem Einlass.',
      priceCents: (280 + (i % 5) * 90) * 100,
      minSpendCents: (280 + (i % 5) * 90) * 100,
      maxGuests: 6 + (i % 4) * 2,
      includes: JSON.stringify(['VIP Fast Lane für 6 Gäste', '2 Flaschen Beigetränke nach Wahl', 'Persönlicher Host & Tischservice']),
      active: true,
    })),
    30
  );

  const createdZones = await batchInsert(
    venueZones,
    bulkVenues.slice(0, 100).map((v, i) => ({
      venueId: v.id,
      name: i % 2 === 0 ? 'VIP Galerie' : 'Mainfloor Lounge',
      color: i % 2 === 0 ? '#8b5cf6' : '#ec4899',
    })),
    40
  );

  const createdTables = await batchInsert(
    venueTables,
    createdZones.map((z, i) => ({
      venueId: z.venueId,
      zoneId: z.id,
      label: `VIP-${i + 10}`,
      capacity: 6 + (i % 4),
      minSpendCents: (250 + (i % 4) * 100) * 100,
      isActive: true,
    })),
    40
  );

  const allianceBenefitRows: any[] = [];
  if (ctx.benefitTypeIds.length > 0) {
    bulkVenues
      .filter((v) => v.allianceActive)
      .slice(0, 50)
      .forEach((v, i) => {
        allianceBenefitRows.push({
          venueId: v.id,
          benefitTypeId: ctx.benefitTypeIds[i % ctx.benefitTypeIds.length],
          requiredTier: (i % 3) + 1,
          isActive: true,
        });
      });
  }
  const bulkVenueBenefits = await batchInsert(allianceVenueBenefits, allianceBenefitRows, 40);

  // 3. +100 Upcoming Events across tonight & next 30 days + Ticket Categories
  const bulkEventRows = Array.from({ length: 100 }, (_, idx) => {
    const v = bulkVenues[idx % bulkVenues.length];
    const dj1 = DJ_NAMES[idx % DJ_NAMES.length];
    const dj2 = DJ_NAMES[(idx + 5) % DJ_NAMES.length];
    const genre = GENRES[idx % GENRES.length];
    const prefix = EVENT_PREFIXES[idx % EVENT_PREFIXES.length];
    const title = `${prefix}: ${dj1} @ ${v.name}`;
    const startMs =
      idx < 14
        ? now + (3 + (idx % 4)) * 3600_000
        : now + ((idx % 24) + 1) * 86400_000 + 22 * 3600_000;
    const cover = CLUB_IMAGES[(idx + 2) % CLUB_IMAGES.length];
    return {
      venueId: v.id,
      organizerId: idx % 3 === 0 ? ctx.eventManagerId : v.ownerId,
      title,
      slug: `${slugify(prefix)}-${slugify(dj1)}-${idx + 20}`,
      description: `Exklusive ${genre}-Nacht mit ${dj1} & ${dj2} im ${v.name} (${v.city}). Limitiertes Kontingent & Fast-Lane QR-Tickets.`,
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(startMs + 6 * 3600_000).toISOString(),
      coverImageUrl: cover,
      status: idx < 94 ? 'published' : 'draft',
      verificationStatus: idx < 94 ? 'approved' : 'pending',
      minAge: 18,
      genre,
      lineup: JSON.stringify([dj1, dj2, 'Local Support']),
      dresscode: DRESSCODES[idx % DRESSCODES.length],
      featured: idx < 10,
      waitlistEnabled: true,
      translations: JSON.stringify({
        en: {
          title: `${prefix}: ${dj1} at ${v.name}`,
          description: `Exclusive ${genre} night featuring ${dj1} & ${dj2} at ${v.name} (${v.city}). Limited capacity & instant QR entry.`,
        },
        es: {
          title: `${prefix}: ${dj1} en ${v.name}`,
          description: `Noche exclusiva de ${genre} con ${dj1} y ${dj2} en ${v.name} (${v.city}). Aforo limitado y entrada QR.`,
        },
        it: {
          title: `${prefix}: ${dj1} @ ${v.name}`,
          description: `Serata esclusiva ${genre} con ${dj1} e ${dj2} al ${v.name} (${v.city}). Posti limitati e ingresso QR.`,
        },
        fr: {
          title: `${prefix} : ${dj1} au ${v.name}`,
          description: `Soirée ${genre} exclusive avec ${dj1} & ${dj2} au ${v.name} (${v.city}). Capacité limitée & entrée QR.`,
        },
      }),
    };
  });
  const bulkEvents = await batchInsert(events, bulkEventRows, 25);

  const tierRows: any[] = [];
  bulkEvents.forEach((ev, i) => {
    const basePrice = 1200 + (i % 6) * 300;
    tierRows.push(
      { eventId: ev.id, name: 'Early Bird', priceCents: basePrice, quantity: 80, soldCount: 30 + (i % 45), available: true },
      { eventId: ev.id, name: 'Regular', priceCents: basePrice + 600, quantity: 180, soldCount: 40 + (i % 90), available: true },
      { eventId: ev.id, name: 'VIP Fast Lane', priceCents: basePrice + 2200, quantity: 40, soldCount: 10 + (i % 25), available: true }
    );
  });
  const bulkTiers = await batchInsert(ticketCategories, tierRows, 45);

  // 4. +60 Bookings spread over last 14 days (rich Revenue Charts & Tax Ledger!)
  const bulkBookingRows = Array.from({ length: 60 }, (_, idx) => {
    const tier = bulkTiers[(idx * 3 + (idx % 3)) % bulkTiers.length];
    const ev = bulkEvents[idx % bulkEvents.length];
    const u = createdUsers[idx % createdUsers.length];
    const qty = 1 + (idx % 4);
    const total = tier.priceCents * qty;
    const usePromoter = idx % 3 === 0;
    const fees = calculateRevenueSplit(total, 80, usePromoter);
    const createdAt = new Date(now - (idx % 14) * 86400_000 - (idx % 10) * 3600_000).toISOString();
    const status = idx % 15 === 0 ? 'refunded' : idx % 4 === 0 ? 'scanned' : 'paid';
    return {
      userId: u.id,
      venueId: ev.venueId,
      eventId: ev.id,
      ticketCategoryId: tier.id,
      promoterId: usePromoter ? ctx.promoterId : null,
      type: idx % 7 === 0 ? 'table' : 'ticket',
      status,
      quantity: qty,
      totalAmountCents: total,
      platformFeeCents: fees.platformFeeCents,
      organizerAmountCents: fees.organizerAmountCents,
      promoterCommissionCents: fees.promoterCommissionCents,
      qrCodeToken: `CLB-BULK-${idx + 1000}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      paidAt: createdAt,
      scannedAt: status === 'scanned' ? createdAt : null,
      scannedByUserId: status === 'scanned' ? ctx.bouncerId : null,
      refundedAt: status === 'refunded' ? createdAt : null,
      createdAt,
      updatedAt: createdAt,
    };
  });
  const bulkBookings = await batchInsert(bookings, bulkBookingRows, 30);

  // 5. +60 Reviews across venues
  await batchInsert(
    reviews,
    Array.from({ length: 60 }, (_, idx) => ({
      userId: createdUsers[idx % createdUsers.length].id,
      venueId: bulkVenues[idx % bulkVenues.length].id,
      rating: idx % 9 === 0 ? 3 : idx % 3 === 0 ? 4 : 5,
      body: REVIEW_TEXTS[idx % REVIEW_TEXTS.length],
      approved: idx < 56,
      createdAt: new Date(now - (idx % 20) * 86400_000).toISOString(),
    })),
    30
  );

  // 6. +55 Table Reservations
  const resStatuses = ['confirmed', 'seated', 'completed', 'confirmed', 'pending'];
  await batchInsert(
    reservations,
    Array.from({ length: 55 }, (_, idx) => {
      const tb = createdTables[idx % createdTables.length];
      const u = createdUsers[idx % createdUsers.length];
      const dayOffset = (idx % 7) - 2;
      const d = new Date(now + dayOffset * 86400_000);
      return {
        venueId: tb.venueId,
        tableId: tb.id,
        userId: u.id,
        reservedDate: d.toISOString().slice(0, 10),
        reservedTime: `${20 + (idx % 4)}:00`,
        durationMinutes: 120,
        guestCount: 2 + (idx % 6),
        status: resStatuses[idx % resStatuses.length],
        source: idx % 5 === 0 ? 'walk-in' : 'online',
        contactName: u.name,
        contactEmail: u.email,
        contactPhone: u.phone,
        confirmationCode: `RES-${String(idx + 500)}`,
        qrCodeToken: `RES-QR-${idx + 500}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        notes: idx % 3 === 0 ? 'Geburtstag — bitte Wunderkerzen!' : null,
      };
    }),
    30
  );

  // 7. +55 Alliance Redemptions
  if (bulkVenueBenefits.length > 0) {
    await batchInsert(
      allianceRedemptions,
      Array.from({ length: 55 }, (_, idx) => {
        const vb = bulkVenueBenefits[idx % bulkVenueBenefits.length];
        const u = createdUsers[(idx * 2) % createdUsers.length];
        return {
          userId: u.id,
          venueId: vb.venueId,
          benefitId: vb.id,
          pointsAwarded: 5 + (idx % 4) * 5,
          redeemedAt: new Date(now - (idx % 14) * 86400_000).toISOString(),
        };
      }),
      30
    );
  }

  // 8. +55 Partner Applications (pending / approved / rejected)
  const appStatuses = ['pending', 'pending', 'approved', 'rejected'];
  await batchInsert(
    venueApplications,
    Array.from({ length: 55 }, (_, idx) => {
      const city = CITIES[idx % CITIES.length];
      const u = createdUsers[idx % createdUsers.length];
      const vType = idx % 3 === 0 ? 'club' : idx % 3 === 1 ? 'bar' : 'organizer';
      const st = appStatuses[idx % appStatuses.length];
      return {
        userId: u.id,
        venueType: vType,
        venueName: `${vType === 'club' ? 'Club' : vType === 'bar' ? 'Bar' : 'Events'} ${EVENT_PREFIXES[idx % EVENT_PREFIXES.length]} ${city.name} #${idx + 1}`,
        contactName: u.name,
        contactEmail: u.email,
        contactPhone: u.phone,
        locationAddress: `${city.streets[idx % city.streets.length]} ${idx + 12}`,
        locationCity: city.name,
        websiteUrl: `https://partner-${idx + 1}.clubify.demo`,
        message: 'Wir möchten Teil von Clubify 2.0 & Alliance werden und unsere Events + VIP-Tische digital verwalten.',
        status: st,
        createdAt: new Date(now - (idx % 25) * 86400_000).toISOString(),
      };
    }),
    30
  );

  // 9. +52 Live Crew Check-ins ("Wer geht heute hin?")
  const todayStr = new Date().toISOString().slice(0, 10);
  await batchInsert(
    crewCheckins,
    Array.from({ length: 52 }, (_, idx) => ({
      userId: createdUsers[idx % createdUsers.length].id,
      venueId: bulkVenues[idx % 20].id,
      crewCode: idx % 2 === 0 ? `CREW-${CITIES[idx % CITIES.length].name.toUpperCase().slice(0, 3)}` : 'NIGHT-VIP',
      vibeNote: VIBE_NOTES[idx % VIBE_NOTES.length],
      currentTrack: TRACKS[idx % TRACKS.length],
      goingDate: todayStr,
      createdAt: new Date(now - idx * 7 * 60_000).toISOString(),
    })),
    30
  );

  // 10. +12 Active 5-Language Flash-Deals across cities
  await batchInsert(
    flashDeals,
    Array.from({ length: 12 }, (_, idx) => {
      const v = bulkVenues[idx * 3];
      const isClub = v.kind === 'club';
      return {
        venueId: v.id,
        createdBy: ctx.adminId,
        title: isClub ? `Fast-Lane & Welcome Shot @ ${v.name}` : `2-for-1 Signature Drinks @ ${v.name}`,
        description: isClub
          ? 'Zeige deinen Flash-QR am VIP-Eingang — limitiert für heute Nacht.'
          : 'Gültig an der Hauptbar gegen Vorlage des Clubify Flash-Passes.',
        discountLabel: isClub ? 'FAST LANE' : '2 FOR 1',
        maxClaims: 25 + (idx % 4) * 10,
        claimedCount: 4 + (idx % 12),
        expiresAt: new Date(now + (6 + (idx % 6)) * 3600_000).toISOString(),
        translations: JSON.stringify({
          en: {
            title: isClub ? `Fast-Lane & Welcome Shot @ ${v.name}` : `2-for-1 Signature Drinks @ ${v.name}`,
            description: isClub ? 'Show your Flash QR at the VIP door — limited tonight.' : 'Valid at the main bar with your Clubify Flash Pass.',
            discountLabel: isClub ? 'FAST LANE' : '2 FOR 1',
          },
          es: {
            title: isClub ? `Fast-Lane y Chupito @ ${v.name}` : `2x1 Cócteles de Autor @ ${v.name}`,
            description: isClub ? 'Muestra tu QR Flash en la entrada VIP — plazas limitadas.' : 'Válido en la barra principal con tu pase Clubify.',
            discountLabel: isClub ? 'ACCESO RÁPIDO' : '2 POR 1',
          },
          it: {
            title: isClub ? `Fast-Lane e Welcome Shot @ ${v.name}` : `2x1 Cocktail d’Autore @ ${v.name}`,
            description: isClub ? 'Mostra il tuo QR Flash all’ingresso VIP — posti limitati.' : 'Valido al bancone principale con il tuo Clubify Pass.',
            discountLabel: isClub ? 'FAST LANE' : '2 PER 1',
          },
          fr: {
            title: isClub ? `Coupe-File & Shot @ ${v.name}` : `2 pour 1 Cocktails @ ${v.name}`,
            description: isClub ? 'Présentez votre QR Flash à l’entrée VIP — places limitées.' : 'Valable au bar principal sur présentation du Pass Clubify.',
            discountLabel: isClub ? 'COUPE-FILE' : '2 POUR 1',
          },
        }),
        active: true,
      };
    }),
    12
  );

  // 11. +50 Fraud Logs, Reports & Audit Logs
  await batchInsert(
    fraudLogs,
    Array.from({ length: 50 }, (_, idx) => ({
      bookingId: bulkBookings[idx % bulkBookings.length].id,
      attemptedBy: ctx.bouncerId,
      qrToken: `DUP-SCAN-${idx + 200}`,
      reason: idx % 2 === 0 ? 'Ticket wurde bereits vor wenigen Minuten gescannt' : 'Ungültige QR-Signatur am Nebeneingang',
      ipAddress: `192.168.${1 + (idx % 10)}.${20 + idx}`,
      createdAt: new Date(now - idx * 3600_000).toISOString(),
    })),
    25
  );

  await batchInsert(
    reports,
    Array.from({ length: 50 }, (_, idx) => ({
      reporterId: createdUsers[idx % createdUsers.length].id,
      targetType: idx % 2 === 0 ? 'review' : 'venue',
      targetId: 1 + (idx % 20),
      reason: idx % 3 === 0 ? 'Spam / Werbung' : idx % 3 === 1 ? 'Falsche Öffnungszeiten' : 'Unangemessene Sprache',
      description: `Automatisch gemeldetes Beispiel #${idx + 1} zur Prüfung im Moderations-Desk.`,
      status: idx < 18 ? 'open' : idx < 38 ? 'resolved' : 'dismissed',
      createdAt: new Date(now - idx * 4 * 3600_000).toISOString(),
    })),
    25
  );

  await batchInsert(
    auditLogs,
    Array.from({ length: 50 }, (_, idx) => ({
      userId: idx % 2 === 0 ? ctx.adminId : ctx.clubOwnerId,
      action: ['VENUE_UPDATED', 'BOOKING_PAID', 'ALLIANCE_REDEEMED', 'USER_ROLE_CHANGED', 'FLASH_DEAL_LAUNCHED'][idx % 5],
      entityType: ['Venue', 'Booking', 'AllianceRedemption', 'User', 'FlashDeal'][idx % 5],
      entityId: idx + 1,
      changes: JSON.stringify({ batch: true, idx: idx + 1 }),
      ipAddress: '127.0.0.1',
      createdAt: new Date(now - idx * 2 * 3600_000).toISOString(),
    })),
    25
  );

  await ensureCatalogExpansion();
}

const EXPANSION_CLUBS = [
  'O - der Klub', 'Volksgarten Pavillon', 'Pratersauna', 'Dorian Gray Wien', 'U4 Retro Club', 'Auslage Wien',
  'Kantine Club Wien', 'Fischhalle Donaukanal', 'Kulturhaus Bunker', 'Three Monkeys Graz', 'Club Motion Tunnel', 'Bollwerk Graz',
  'Orange Club Graz', 'Salsa House Graz', 'Soda Lounge Club', 'Republic Club Salzburg', 'City Beats Arena', 'Take Five Gold',
  'Nachtschicht Salzburg', 'Bazar Club Salzburg', 'Empire Linz', 'Donau Club Linz', 'Cembran Underground', 'Stadtwerkstatt Club',
  'A1 Musikpark Gold', 'Tabakfabrik Warehouse', 'Club Cube Innsbruck', 'Bogen 13 Techno', 'Tante Emma Loft', 'P.M.K. Live Vault',
  'Jimmys Innsbruck', 'Hofgarten Terrace', 'Klagenfurt Docks', 'Wörthersee Beach Club', 'Fritz Club House', 'Fabrik Arena',
  'Havana Club München', 'Muffatwerk Halle', 'Harry Klein Reborn', 'Crux Hip-Hop München', 'Blitz Rooftop München', 'Substanz Club',
  'Härterei Club Zürich', 'Rote Fabrik Club', 'Barfüsser Club', 'Bellevue Zürich', 'Klaus Mainfloor', 'Sihlporte Underground',
];

const EXPANSION_BARS = [
  '25hours Dachboden', 'Das Loft Bar Wien', 'Kleinod Prunkstück II', 'Motto am Fluss Bar', 'Skyline Cocktailbar Wien', 'Oben Rooftop Bar',
  'Fitzcarraldo Speakeasy', 'Bar Campari Wien', 'Katze Katze Lounge', 'Glockenspiel Bar Graz', 'Area 5 Skybar', 'Churchill Lounge',
  'Alte Post Bar', 'Schlossberg Cocktail', 'Steinterrasse Salzburg', 'Die Weisse Lounge', 'Goldene Kugel Bar', 'Brauhaus Bar Salzburg',
  'Haus der Musik Bar', 'Mozart Lounge', 'Ars Electronica Skybar', 'Walker Cocktailbar', 'Stadtliebe Craftbar', 'Sandwirt Lounge',
  'Chelsea Bar Linz', 'Glorious Bar Linz', '2600° Innblick Bar', 'Cloud Nine Innsbruck', 'Zappa Craft Bar', 'Hofgarten Lounge',
  'Tribaun Hopfenbar', 'Stage 12 Sky Lounge', 'Seepark Lounge Wörthersee', 'Lendhafen Bar Klagenfurt', 'Velvet Bar', '1516 Pub & Bar',
  'Boilerman Bar München', 'Schumann’s Bargarten', 'James June Rooftop', 'Flushing Bar München', 'Trisoux Cocktails', 'Negroni Club München',
  'Tales Lounge Zürich', 'Rimini Flussbar Zürich', 'Frau Gerolds Garten Bar', 'Kronenhalle Mixology', 'Sphères Bar Zürich', 'El Lokal Zürich',
];

const EXPANSION_DJS = [
  'Adam Beyer', 'Amelie Lens', 'Carl Cox', 'Nina Kraviz', 'Maceo Plex', 'ARTBAT',
  'Hot Since 82', 'Patrick Mason', 'I Hate Models', 'Bicep Live', 'Deborah De Luca', 'Kevin de Vries',
  'Miss Monique', 'Oliver Koletzki', 'Monolink', 'Dixon', 'Ame', 'HVOB',
];

const EXPANSION_EVENT_THEMES = [
  'SECRET GARDEN RAVE', 'DARK MATTER TECHNO', 'AFTERHOURS COLLECTIVE', 'MIDNIGHT BOILER',
  'ROOFTOP SUNDOWNER', 'PENTHOUSE GROOVES', 'SUBTERRANEAN BASS', 'GOLD RUSH VIP',
  'DISCO INFERNO NIGHT', 'ALLIANCE MEMBERS NIGHT', 'COSMIC MELODIC', 'VINYL ONLY SESSION',
];

/**
 * Idempotently appends +48 Clubs, +48 Bars, +80 Events & +24 Flash Deals across DACH
 * on both fresh cold-start databases and existing local SQLite databases.
 */
export async function ensureCatalogExpansion() {
  const marker = await db
    .select({ id: venues.id })
    .from(venues)
    .where(eq(venues.slug, 'o-der-klub-v3-exp'))
    .limit(1);
  if (marker.length > 0) return;

  const ownerRow = await db.select({ id: users.id }).from(users).limit(1);
  if (!ownerRow.length) return;
  const fallbackOwnerId = ownerRow[0].id;
  const allUsers = await db.select({ id: users.id, role: users.role }).from(users);
  const clubOwnerId = allUsers.find((u) => u.role === 'club_owner')?.id ?? fallbackOwnerId;
  const barOwnerId = allUsers.find((u) => u.role === 'bar_owner')?.id ?? fallbackOwnerId;
  const eventMgrId = allUsers.find((u) => u.role === 'event_manager')?.id ?? fallbackOwnerId;
  const bouncerId = allUsers.find((u) => u.role === 'bouncer')?.id;

  const now = Date.now();
  const in30Days = new Date(now + 30 * 86400_000).toISOString();
  const hoursJson = JSON.stringify({
    monday: { open: true, startTime: '18:00', endTime: '02:00' },
    tuesday: { open: true, startTime: '18:00', endTime: '02:00' },
    wednesday: { open: true, startTime: '18:00', endTime: '03:00' },
    thursday: { open: true, startTime: '20:00', endTime: '04:00' },
    friday: { open: true, startTime: '21:00', endTime: '06:00' },
    saturday: { open: true, startTime: '21:00', endTime: '06:00' },
    sunday: { open: true, startTime: '18:00', endTime: '02:00' },
  });

  const buildVenue = (name: string, kind: 'club' | 'bar', idx: number, slugOverride?: string) => {
    const city = pickCityForVenue(name, idx + (kind === 'bar' ? 3 : 0));
    const street = city.streets[(idx + 2) % city.streets.length];
    const crowd = CROWD_LEVELS[(idx + (kind === 'bar' ? 1 : 0)) % CROWD_LEVELS.length];
    const cover = (kind === 'club' ? CLUB_IMAGES : BAR_IMAGES)[idx % (kind === 'club' ? CLUB_IMAGES : BAR_IMAGES).length];
    const g1 = GENRES[idx % GENRES.length];
    const g2 = GENRES[(idx + 3) % GENRES.length];
    const d1 = DRINKS[idx % DRINKS.length];
    const d2 = DRINKS[(idx + 2) % DRINKS.length];
    const hasHH = idx % 2 === 0;
    return {
      ownerId: kind === 'club' ? clubOwnerId : barOwnerId,
      kind,
      name,
      slug: slugOverride || `${slugify(name)}-${idx + 500}-v3-exp`,
      description:
        kind === 'club'
          ? `Angesagter ${g1}- & ${g2}-Club in ${city.name} mit kristallklarem Soundsystem, VIP-Bereich und internationalen Gast-DJs.`
          : `Stilvolle Cocktailbar & Lounge in ${city.name} mit ${d1}, ${d2} und entspannten Late-Night-Beats.`,
      address: `${street} ${12 + (idx % 75)}`,
      city: city.name,
      country: city.name === 'München' ? 'DE' : city.name === 'Zürich' ? 'CH' : 'AT',
      lat: jitter(city.lat, idx + (kind === 'club' ? 2100 : 3200), 0.05),
      lng: jitter(city.lng, idx + (kind === 'club' ? 4300 : 5400), 0.065),
      capacity: kind === 'club' ? 420 + (idx % 10) * 160 : 75 + (idx % 8) * 30,
      priceLevel: 2 + (idx % 3),
      minAge: kind === 'club' && idx % 4 === 0 ? 21 : 18,
      dresscode: kind === 'club' ? DRESSCODES[idx % DRESSCODES.length] : 'Smart Casual',
      musicGenres: kind === 'club' ? JSON.stringify([g1, g2]) : '[]',
      drinkTypes: kind === 'bar' ? JSON.stringify([d1, d2]) : '[]',
      status: 'active',
      crowdLevel: crowd,
      waitMinutes: crowd === 'chill' ? 0 : crowd === 'busy' ? 10 : crowd === 'packed' ? 20 : 35,
      allianceActive: idx % 2 === 0,
      openingHours: hoursJson,
      happyHour: hasHH
        ? JSON.stringify({
            enabled: true,
            days: ['thursday', 'friday', 'saturday'],
            startTime: kind === 'club' ? '22:00' : '18:00',
            endTime: kind === 'club' ? '23:30' : '20:30',
            discountPercent: 25,
            description:
              kind === 'club'
                ? '2-for-1 Longdrinks & Welcome Shots vor Mitternacht'
                : 'Afterwork Signature Cocktails & Aperitivo -25%',
          })
        : null,
      coverImageUrl: cover,
      gallery: JSON.stringify([cover]),
      translations: JSON.stringify({
        en: {
          description:
            kind === 'club'
              ? `Premier ${g1} & ${g2} nightclub in ${city.name} with festival sound, VIP booths and guest DJs.`
              : `Stylish cocktail bar & lounge in ${city.name} known for ${d1}, ${d2} and late-night beats.`,
        },
        es: {
          description:
            kind === 'club'
              ? `Club nocturno de ${g1} y ${g2} en ${city.name} con sonido profesional y zona VIP.`
              : `Coctelería y lounge en ${city.name} especializada en ${d1} y ${d2}.`,
        },
        it: {
          description:
            kind === 'club'
              ? `Club di ${g1} e ${g2} a ${city.name} con impianto audio potente e area VIP.`
              : `Cocktail bar & lounge a ${city.name} specializzato in ${d1} e ${d2}.`,
        },
        fr: {
          description:
            kind === 'club'
              ? `Club ${g1} & ${g2} à ${city.name} avec carré VIP et DJs internationaux.`
              : `Bar à cocktails raffiné à ${city.name} avec ${d1} et ${d2}.`,
        },
      }),
      viewCount: 160 + ((idx * 79) % 2100),
    };
  };

  const newVenueRows = [
    ...EXPANSION_CLUBS.map((name, idx) =>
      buildVenue(name, 'club', idx, idx === 0 ? 'o-der-klub-v3-exp' : undefined)
    ),
    ...EXPANSION_BARS.map((name, idx) => buildVenue(name, 'bar', idx)),
  ];

  const insertedVenues = await batchInsert(venues, newVenueRows, 24);

  if (bouncerId) {
    await batchInsert(
      venueStaff,
      insertedVenues.map((v) => ({ venueId: v.id, userId: bouncerId, staffRole: 'door' })),
      40
    );
  }

  await batchInsert(
    venueSubscriptions,
    insertedVenues.map((v, i) => ({
      venueId: v.id,
      planName: i % 5 === 0 ? 'elite' : i % 2 === 0 ? 'premium' : 'basic',
      status: 'active',
      endsAt: in30Days,
    })),
    32
  );

  await batchInsert(
    bottlePackages,
    insertedVenues.slice(0, 64).map((v, i) => ({
      venueId: v.id,
      name: i % 2 === 0 ? 'VIP Dancefloor Lounge' : 'Premium Bottle Booth',
      description: 'Reservierter Tisch inkl. Fast-Lane Einlass & Host Service.',
      priceCents: (290 + (i % 4) * 80) * 100,
      minSpendCents: (290 + (i % 4) * 80) * 100,
      maxGuests: 6 + (i % 3) * 2,
      includes: JSON.stringify(['VIP Fast Lane für die Crew', '2 Flaschen nach Wahl + Beigetränke']),
      active: true,
    })),
    32
  );

  const zones = await batchInsert(
    venueZones,
    insertedVenues.slice(0, 64).map((v, i) => ({
      venueId: v.id,
      name: i % 2 === 0 ? 'VIP Galerie' : 'Mainfloor Booth',
      color: i % 2 === 0 ? '#8b5cf6' : '#ec4899',
    })),
    32
  );

  await batchInsert(
    venueTables,
    zones.map((z, i) => ({
      venueId: z.venueId,
      zoneId: z.id,
      label: `VIP-E${i + 1}`,
      capacity: 6 + (i % 4),
      minSpendCents: (260 + (i % 4) * 90) * 100,
      isActive: true,
    })),
    32
  );

  // +80 New Upcoming Events (24 happening tonight + 56 across next 21 days!)
  const newEventRows = Array.from({ length: 80 }, (_, idx) => {
    const v = insertedVenues[idx % insertedVenues.length];
    const dj1 = EXPANSION_DJS[idx % EXPANSION_DJS.length];
    const dj2 = DJ_NAMES[(idx + 3) % DJ_NAMES.length];
    const genre = GENRES[(idx + 1) % GENRES.length];
    const theme = EXPANSION_EVENT_THEMES[idx % EXPANSION_EVENT_THEMES.length];
    const startMs =
      idx < 24
        ? now + (2 + (idx % 4)) * 3600_000
        : now + ((idx % 21) + 1) * 86400_000 + 22 * 3600_000;
    const cover = CLUB_IMAGES[(idx + 4) % CLUB_IMAGES.length];
    return {
      venueId: v.id,
      organizerId: idx % 2 === 0 ? eventMgrId : v.ownerId,
      title: `${theme}: ${dj1} @ ${v.name}`,
      slug: `${slugify(theme)}-${slugify(dj1)}-${idx + 400}-v3-exp`,
      description: `Live ${genre}-Session mit ${dj1} & ${dj2} im ${v.name} (${v.city}). Schneller QR-Einlass & streng limitierte Tickets.`,
      startTime: new Date(startMs).toISOString(),
      endTime: new Date(startMs + 6 * 3600_000).toISOString(),
      coverImageUrl: cover,
      status: 'published',
      verificationStatus: 'approved',
      minAge: 18,
      genre,
      lineup: JSON.stringify([dj1, dj2, 'Resident Support']),
      dresscode: DRESSCODES[idx % DRESSCODES.length],
      featured: idx < 8,
      waitlistEnabled: true,
      translations: JSON.stringify({
        en: {
          title: `${theme}: ${dj1} at ${v.name}`,
          description: `Live ${genre} night featuring ${dj1} & ${dj2} at ${v.name} (${v.city}). Fast QR entry.`,
        },
        es: {
          title: `${theme}: ${dj1} en ${v.name}`,
          description: `Noche de ${genre} con ${dj1} y ${dj2} en ${v.name} (${v.city}).`,
        },
        it: {
          title: `${theme}: ${dj1} @ ${v.name}`,
          description: `Serata ${genre} con ${dj1} e ${dj2} al ${v.name} (${v.city}).`,
        },
        fr: {
          title: `${theme} : ${dj1} au ${v.name}`,
          description: `Soirée ${genre} avec ${dj1} & ${dj2} au ${v.name} (${v.city}).`,
        },
      }),
    };
  });

  const insertedEvents = await batchInsert(events, newEventRows, 24);
  const evTiers: any[] = [];
  insertedEvents.forEach((ev, i) => {
    const basePrice = 1400 + (i % 5) * 300;
    evTiers.push(
      { eventId: ev.id, name: 'Early Bird', priceCents: basePrice, quantity: 90, soldCount: 35 + (i % 40), available: true },
      { eventId: ev.id, name: 'Regular', priceCents: basePrice + 600, quantity: 200, soldCount: 55 + (i % 90), available: true },
      { eventId: ev.id, name: 'VIP Fast Lane', priceCents: basePrice + 2400, quantity: 35, soldCount: 8 + (i % 20), available: true }
    );
  });
  await batchInsert(ticketCategories, evTiers, 45);

  await batchInsert(
    flashDeals,
    insertedVenues.slice(0, 24).map((v, idx) => {
      const isClub = v.kind === 'club';
      return {
        venueId: v.id,
        title: isClub ? `VIP Fast-Lane + Shot @ ${v.name}` : `2-for-1 Drinks @ ${v.name}`,
        description: isClub
          ? 'Heute Nacht ohne Anstehen rein — limitierte Clubify Plätze.'
          : 'Cocktail Happy-Hour exklusiv über Clubify einlösbar.',
        discountLabel: isClub ? 'FAST LANE' : '2 FOR 1',
        maxClaims: 30,
        claimedCount: 5 + (idx % 10),
        expiresAt: new Date(now + (5 + (idx % 7)) * 3600_000).toISOString(),
        translations: JSON.stringify({
          en: {
            title: isClub ? `VIP Fast-Lane + Shot @ ${v.name}` : `2-for-1 Drinks @ ${v.name}`,
            description: isClub ? 'Skip the line tonight — limited spots.' : 'Claim 2-for-1 signature drinks tonight.',
            discountLabel: isClub ? 'FAST LANE' : '2 FOR 1',
          },
        }),
        active: true,
      };
    }),
    12
  );
}
