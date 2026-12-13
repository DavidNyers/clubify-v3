import type { Language } from '../types.js';

export type LocalizedFields = Partial<Record<Language, Record<string, string>>>;

export function pickLocalized(
  fallback: string | null | undefined,
  translations: LocalizedFields | string | null | undefined,
  field: string,
  lang: Language
): string {
  const base = fallback || '';
  if (!translations) return base;
  let parsed: LocalizedFields | null = null;
  if (typeof translations === 'string') {
    try {
      parsed = JSON.parse(translations) as LocalizedFields;
    } catch {
      return base;
    }
  } else {
    parsed = translations;
  }
  const direct = parsed?.[lang]?.[field]?.trim();
  if (direct) return direct;
  const enFallback = parsed?.en?.[field]?.trim();
  if (lang !== 'de' && enFallback) return enFallback;
  return base;
}

export interface ExtraTranslations {
  nav: {
    home: string;
    clubs: string;
    bars: string;
    liveMap: string;
    alliance: string;
    becomePartner: string;
    cockpit: string;
    adminConsole: string;
    clubCockpit: string;
    barCockpit: string;
    doorScanner: string;
    backToSite: string;
  };
  weekdays: Record<'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday', string>;
  crowd: Record<'chill' | 'busy' | 'packed' | 'full', string>;
  home: {
    curatedVenues: string;
    eventsThisWeek: string;
    heroTitle1: string;
    heroTitle2: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    flashDealsTitle: string;
    flashDealsSub: string;
    claimDeal: string;
    minsLeft: string;
    spotsLeft: string;
    curatedLabel: string;
    curatedTitle: string;
    allClubs: string;
    allBars: string;
    communityLabel: string;
    whoIsGoing: string;
    checkInSelf: string;
    highlightsLabel: string;
    highlightsTitle: string;
    allEvents: string;
    fromPrice: string;
    splitBadge: string;
    splitTitle: string;
    splitSub: string;
    splitDemo: string;
    partnerBadge: string;
    partnerTitle: string;
    partnerSub: string;
    partnerCta: string;
    moreAlliance: string;
  };
  venue: {
    clubLabel: string;
    barLabel: string;
    alliancePartner: string;
    noWait: string;
    capacity: string;
    report: string;
    directReserve: string;
    alliancePerks: string;
    getPass: string;
    crewTitle: string;
    crewSub: string;
    imGoing: string;
    joinTonight: string;
    vibePlaceholder: string;
    trackPlaceholder: string;
    postVibe: string;
    helpful: string;
    replies: string;
    writeReply: string;
    replyBtn: string;
    splitCostBtn: string;
    bookAloneBtn: string;
    staffQrHint: string;
    djLineup: string;
    joinWaitlist: string;
  };
  profile: {
    title: string;
    loginPrompt: string;
    overview: string;
    tickets: string;
    tablesAndSplits: string;
    alliancePass: string;
    favorites: string;
    notifications: string;
    settings: string;
    walletBtn: string;
    businessCockpit: string;
    markAllRead: string;
    myReservations: string;
    noReservations: string;
    mySplits: string;
    noFavorites: string;
    noNotifications: string;
    accountAndLang: string;
    openSettings: string;
    offlineQrPdf: string;
    savedVenues: string;
  };
  alliance: {
    badge: string;
    title1: string;
    title2: string;
    subtitle: string;
    choosePlan: string;
    viewPartners: string;
    yourDigitalPass: string;
    chooseBelow: string;
    partners: string;
    fairPool: string;
    commitment: string;
    chooseTitle: string;
    chooseSub: string;
    perMonth: string;
    activePlan: string;
    switchTo: string;
    activateNow: string;
    participatingTitle: string;
    participatingSub: string;
    verifiedPartners: string;
    includedPerks: string;
    recentRedemptions: string;
    redeemed: string;
  };
  apply: {
    badge: string;
    title: string;
    subtitle: string;
    partnerType: string;
    venueName: string;
    contactName: string;
    street: string;
    city: string;
    phone: string;
    website: string;
    message: string;
    submit: string;
    receivedTitle: string;
    receivedBody: string;
    toHome: string;
  };
  reserve: {
    badge: string;
    instantConfirm: string;
    step1: string;
    allZones: string;
    autoAssign: string;
    noMinSpend: string;
    step2: string;
    date: string;
    time: string;
    guests: string;
    yourName: string;
    wishes: string;
    confirmBtn: string;
    confirmedBadge: string;
    confirmedHint: string;
    backToVenue: string;
  };
  split: {
    badge: string;
    copyLink: string;
    totalAmount: string;
    perPerson: string;
    paidSpots: string;
    paidMembers: string;
    takeShare: string;
    spotsLeftHint: string;
    payAndGetPass: string;
    allPaidTitle: string;
    yourVipPass: string;
  };
  wallet: {
    header: string;
    holder: string;
    validDate: string;
    geoFence: string;
    offlineSigned: string;
  };
  dashboard: {
    adminSwitch: string;
    previewBanner: string;
    backToAdmin: string;
    overview: string;
    usersCrud: string;
    liveMonitor: string;
    applications: string;
    venuesEvents: string;
    moderation: string;
    analytics: string;
    accounting: string;
    payments: string;
    allianceAdmin: string;
    fraud: string;
    auditLog: string;
    myClubStaff: string;
    myBarStaff: string;
    tableMgmt: string;
    eventsRequests: string;
    dealsAndHappyHour: string;
    waitlist: string;
    bookingsRevenue: string;
    allianceBoosts: string;
    ticketScanner: string;
    allianceScanner: string;
    crowdMeter: string;
    affiliateLinks: string;
  };
  multilang: {
    autoTranslate: string;
    translating: string;
    autoTranslated: string;
    hint: string;
    filledCount: string;
  };
}

export const EXTRA_TRANSLATIONS: Record<Language, ExtraTranslations> = {
  de: {
    nav: {
      home: 'Entdecken',
      clubs: 'Clubs',
      bars: 'Bars',
      liveMap: 'Live-Karte',
      alliance: 'Alliance',
      becomePartner: 'Partner werden',
      cockpit: 'Cockpit',
      adminConsole: 'Admin Console',
      clubCockpit: 'Club Cockpit',
      barCockpit: 'Bar Cockpit',
      doorScanner: 'Tür-Scanner',
      backToSite: 'Zur Website',
    },
    weekdays: {
      monday: 'Montag',
      tuesday: 'Dienstag',
      wednesday: 'Mittwoch',
      thursday: 'Donnerstag',
      friday: 'Freitag',
      saturday: 'Samstag',
      sunday: 'Sonntag',
    },
    crowd: {
      chill: 'Entspannt',
      busy: 'Gut besucht',
      packed: 'Hoher Andrang',
      full: 'Einlassstopp',
    },
    home: {
      curatedVenues: 'kuratierte Venues',
      eventsThisWeek: 'Events diese Woche',
      heroTitle1: 'Deine Nacht.',
      heroTitle2: 'Ohne Anstehen.',
      heroSubtitle:
        'Entdecke die besten Clubs, Cocktailbars & Underground-Nights in Wien, Graz und Salzburg. Live-Tür-Auslastung, QR-Tickets, VIP-Tische zum Teilen und Clubify Alliance.',
      searchPlaceholder: 'Club, Bar, DJ, Genre oder Stadt suchen...',
      flashDealsTitle: 'Live Flash-Deals heute Nacht',
      flashDealsSub: 'Zeitlich limitierte Club- & Bar-Specials mit sofortigem QR-Pass',
      claimDeal: 'Deal sichern',
      minsLeft: 'Min. übrig',
      spotsLeft: 'Plätze frei',
      curatedLabel: 'Kuratiert',
      curatedTitle: 'Angesagte Clubs & Bars',
      allClubs: 'Alle Clubs',
      allBars: 'Alle Bars',
      communityLabel: 'Live Community',
      whoIsGoing: 'Wer geht heute hin?',
      checkInSelf: 'Selbst einchecken →',
      highlightsLabel: 'Tickets & Lineup',
      highlightsTitle: 'Kommende Highlights',
      allEvents: 'Alle Events',
      fromPrice: 'ab',
      splitBadge: 'Neu: Split the Table',
      splitTitle: 'VIP-Tisch mit der Crew teilen',
      splitSub:
        'Reserviere deinen Bottle-Table und teile einfach den Split-Link per WhatsApp. Jeder Freund zahlt seinen Anteil in 10 Sekunden und bekommt sofort sein eigenes VIP-QR-Ticket.',
      splitDemo: 'Live Demo-Split ansehen',
      partnerBadge: 'Für Clubs, Bars & Veranstalter',
      partnerTitle: 'Dein Venue auf Clubify',
      partnerSub:
        'Tisch-Command-Center, Last-Minute Flash-Deals, Ticketverkauf, Live-Tür-Ampel und neue Stammgäste durch den Clubify Alliance 80/20-Pool.',
      partnerCta: 'Jetzt Partner werden',
      moreAlliance: 'Mehr zu Alliance',
    },
    venue: {
      clubLabel: 'Nightclub',
      barLabel: 'Bar / Lounge',
      alliancePartner: 'Alliance Partner',
      noWait: 'Kein Warten',
      capacity: 'Kapazität',
      report: 'Melden',
      directReserve: 'Tisch reservieren',
      alliancePerks: 'Clubify Alliance Vorteile',
      getPass: 'Pass sichern →',
      crewTitle: 'Wer geht heute hin?',
      crewSub: 'Checke ein, zeig deine Crew oder poste den aktuellen Track',
      imGoing: '✓ Ich bin heute dabei',
      joinTonight: '+ Ich gehe heute hin',
      vibePlaceholder: 'Vibe-Update (z.B. Floor brennt!)',
      trackPlaceholder: 'DJ Track (z.B. Anyma - Genesys)',
      postVibe: 'Vibe posten',
      helpful: 'Hilfreich',
      replies: 'Antworten',
      writeReply: 'Antwort schreiben...',
      replyBtn: 'Antworten',
      splitCostBtn: 'Kosten teilen',
      bookAloneBtn: 'Allein buchen',
      staffQrHint: 'Für Türsteher & Host — direkt am Smartphone scannen, um den Einlass-Scanner zu öffnen.',
      djLineup: 'DJ Lineup & Acts',
      joinWaitlist: 'Auf Warteliste eintragen',
    },
    profile: {
      title: 'Mein Clubify Profil',
      loginPrompt: 'Melde dich an, um deine Tickets, Tischreservierungen, Alliance-Pass & Einstellungen zu verwalten.',
      overview: 'Übersicht',
      tickets: 'Tickets',
      tablesAndSplits: 'Tische & Splits',
      alliancePass: 'Alliance Pass',
      favorites: 'Favoriten',
      notifications: 'Meldungen',
      settings: 'Einstellungen',
      walletBtn: 'Alliance → Wallet',
      businessCockpit: 'Zum Business-Cockpit',
      markAllRead: 'Alle gelesen',
      myReservations: 'Meine Tischreservierungen',
      noReservations: 'Noch keine Tischreservierungen.',
      mySplits: 'Meine VIP Table Splits',
      noFavorites: 'Noch keine Favoriten gespeichert.',
      noNotifications: 'Keine Meldungen vorhanden.',
      accountAndLang: 'Konto & Sprache',
      openSettings: 'Einstellungen öffnen →',
      offlineQrPdf: 'Offline QR, PDF & Wallet →',
      savedVenues: 'Gespeicherte Venues',
    },
    alliance: {
      badge: 'Clubify Alliance VIP Pass',
      title1: 'Ein Pass.',
      title2: 'Alle Top-Clubs & Bars.',
      subtitle:
        'Freier Eintritt, Fast-Lane-Zugang ohne Anstehen, Gratis Welcome Drinks und 10 % Bar-Rabatt bei allen teilnehmenden Clubify-Partnern. 80 % deiner Gebühr gehen fair über den Punkte-Pool direkt an die besuchten Venues.',
      choosePlan: 'Mitgliedschaft wählen',
      viewPartners: 'Partner-Venues ansehen',
      yourDigitalPass: 'Dein digitaler VIP-Pass',
      chooseBelow: 'Wähle dein Tier unten aus und erhalte sofort deinen persönlichen QR-Member-Pass direkt in der App.',
      partners: 'Partner',
      fairPool: 'Fair Pool',
      commitment: 'Bindung',
      chooseTitle: 'Wähle deinen Alliance Pass',
      chooseSub: 'Monatlich flexibel kündbar. Upgrade jederzeit mit 1 Klick.',
      perMonth: '/ Monat',
      activePlan: 'Aktiver Plan',
      switchTo: 'Wechseln zu',
      activateNow: 'Jetzt aktivieren',
      participatingTitle: 'Teilnehmende Partner-Venues',
      participatingSub: 'Diese Clubs & Bars akzeptieren deinen Alliance Pass sofort.',
      verifiedPartners: 'Verifizierte Partner',
      includedPerks: 'Inkludierte Vorteile',
      recentRedemptions: 'Deine letzten Einlösungen',
      redeemed: 'Eingelöst',
    },
    apply: {
      badge: 'Clubify für Venues & Veranstalter',
      title: 'Partner werden',
      subtitle:
        'Verkaufe Tickets mit QR-Einlass, verwalte VIP-Tische & Walk-ins in Echtzeit und gewinne neue Gäste über Clubify Alliance.',
      partnerType: 'Art des Partners *',
      venueName: 'Name der Location / Brand *',
      contactName: 'Ansprechpartner *',
      street: 'Straße & Hausnummer *',
      city: 'Stadt *',
      phone: 'Telefon (optional)',
      website: 'Website / Instagram (optional)',
      message: 'Nachricht & Kapazität',
      submit: 'Partner-Bewerbung absenden',
      receivedTitle: 'Bewerbung erhalten!',
      receivedBody: 'Unser Partner-Team prüft deine Anfrage und schaltet deinen Account innerhalb von 24 Stunden frei.',
      toHome: 'Zur Startseite',
    },
    reserve: {
      badge: 'Tisch-Reservierung',
      instantConfirm: 'Sofortige Bestätigung',
      step1: '1. Bereich & Tisch wählen (optional)',
      allZones: 'Alle Bereiche',
      autoAssign: 'Der Host weist dir vor Ort automatisch den besten freien Tisch zu.',
      noMinSpend: 'Kein Min-Spend',
      step2: '2. Datum & Kontaktdaten',
      date: 'Datum *',
      time: 'Uhrzeit *',
      guests: 'Gästeanzahl *',
      yourName: 'Dein Name *',
      wishes: 'Wünsche (optional)',
      confirmBtn: 'Jetzt verbindlich reservieren',
      confirmedBadge: 'Bestätigt',
      confirmedHint: 'Zeige diesen QR-Code beim Host oder Türsteher für sofortigen Tisch-Check-in.',
      backToVenue: 'Zur Location',
    },
    split: {
      badge: 'VIP Split the Table',
      copyLink: 'Link für Crew kopieren',
      totalAmount: 'Gesamtbetrag',
      perPerson: 'Anteil pro Person',
      paidSpots: 'Plätzen bezahlt',
      paidMembers: 'Dabei & Bezahlt',
      takeShare: 'Deinen Anteil übernehmen',
      spotsLeftHint: 'Plätze frei · sofortiger eigener VIP-QR-Pass.',
      payAndGetPass: 'jetzt zahlen & VIP-Pass erhalten',
      allPaidTitle: 'Tisch vollständig bezahlt!',
      yourVipPass: 'Dein persönlicher VIP-Einlass',
    },
    wallet: {
      header: 'Apple & Google Wallet Pass',
      holder: 'Inhaber',
      validDate: 'Datum / Gültig',
      geoFence: 'Geo-Fence aktiv: erscheint automatisch bei',
      offlineSigned: 'Offline-fähig · Signiert für PassKit / Google Pay Passes',
    },
    dashboard: {
      adminSwitch: 'Admin Dashboard-Switch',
      previewBanner: 'Admin-Vorschau aktiv: Du siehst gerade',
      backToAdmin: 'Zurück zu Admin',
      overview: 'Übersicht',
      usersCrud: 'Benutzer (CRUD)',
      liveMonitor: 'Live-Monitor',
      applications: 'Bewerbungen',
      venuesEvents: 'Locations & Events',
      moderation: 'Moderation',
      analytics: 'Analytics',
      accounting: 'Buchhaltung',
      payments: 'Zahlungen & Refunds',
      allianceAdmin: 'Alliance & Benefits',
      fraud: 'Betrug / Fraud',
      auditLog: 'Audit-Log',
      myClubStaff: 'Mein Club & Staff',
      myBarStaff: 'Meine Bar & Staff',
      tableMgmt: 'Tisch-Management',
      eventsRequests: 'Events & Anfragen',
      dealsAndHappyHour: 'Happy Hours & Flash',
      waitlist: 'Warteliste',
      bookingsRevenue: 'Buchungen & Umsatz',
      allianceBoosts: 'Alliance & Boosts',
      ticketScanner: 'Ticket-Scanner',
      allianceScanner: 'Alliance-Scanner',
      crowdMeter: 'Live Crowd-Ampel',
      affiliateLinks: 'Affiliate & Links',
    },
    multilang: {
      autoTranslate: 'Auto-Übersetzen (alle 5 Sprachen)',
      translating: 'Übersetze...',
      autoTranslated: 'Automatisch in alle 5 Sprachen übersetzt!',
      hint: 'Du kannst jede Sprache selbst bearbeiten oder per 1 Klick automatisch übersetzen lassen.',
      filledCount: 'Sprachen gepflegt',
    },
  },

  en: {
    nav: {
      home: 'Explore',
      clubs: 'Clubs',
      bars: 'Bars',
      liveMap: 'Live Map',
      alliance: 'Alliance',
      becomePartner: 'Become a Partner',
      cockpit: 'Cockpit',
      adminConsole: 'Admin Console',
      clubCockpit: 'Club Cockpit',
      barCockpit: 'Bar Cockpit',
      doorScanner: 'Door Scanner',
      backToSite: 'Back to Website',
    },
    weekdays: {
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
      sunday: 'Sunday',
    },
    crowd: {
      chill: 'Chill',
      busy: 'Lively',
      packed: 'Long Queue',
      full: 'At Capacity',
    },
    home: {
      curatedVenues: 'curated venues',
      eventsThisWeek: 'events this week',
      heroTitle1: 'Your Night.',
      heroTitle2: 'Skip the Line.',
      heroSubtitle:
        'Discover top nightclubs, cocktail bars & underground nights in Vienna, Graz & Salzburg. Live door wait times, QR tickets, split VIP tables & Clubify Alliance.',
      searchPlaceholder: 'Search clubs, bars, DJs, genres or city...',
      flashDealsTitle: 'Live Flash Deals Tonight',
      flashDealsSub: 'Time-limited club & bar specials with instant QR pass',
      claimDeal: 'Claim Deal',
      minsLeft: 'min left',
      spotsLeft: 'spots left',
      curatedLabel: 'Curated',
      curatedTitle: 'Trending Clubs & Bars',
      allClubs: 'All Clubs',
      allBars: 'All Bars',
      communityLabel: 'Live Community',
      whoIsGoing: "Who's going tonight?",
      checkInSelf: 'Check in now →',
      highlightsLabel: 'Tickets & Lineup',
      highlightsTitle: 'Upcoming Highlights',
      allEvents: 'All Events',
      fromPrice: 'from',
      splitBadge: 'New: Split the Table',
      splitTitle: 'Split a VIP Table with Your Crew',
      splitSub:
        'Book your bottle table and share the split link on WhatsApp. Each friend pays their share in 10 seconds and gets their own VIP QR ticket immediately.',
      splitDemo: 'View Live Split Demo',
      partnerBadge: 'For Clubs, Bars & Promoters',
      partnerTitle: 'List Your Venue on Clubify',
      partnerSub:
        'Table Command Center, last-minute flash deals, ticketing, live door crowd meter, and new guests via the 80/20 Clubify Alliance pool.',
      partnerCta: 'Become a Partner',
      moreAlliance: 'Explore Alliance',
    },
    venue: {
      clubLabel: 'Nightclub',
      barLabel: 'Bar / Lounge',
      alliancePartner: 'Alliance Partner',
      noWait: 'No wait',
      capacity: 'Capacity',
      report: 'Report',
      directReserve: 'Reserve Table',
      alliancePerks: 'Clubify Alliance Perks',
      getPass: 'Get Pass →',
      crewTitle: "Who's going tonight?",
      crewSub: 'Check in, rally your crew or share the current DJ track',
      imGoing: "✓ I'm going tonight",
      joinTonight: "+ I'm going tonight",
      vibePlaceholder: 'Vibe update (e.g. Mainfloor is on fire!)',
      trackPlaceholder: 'DJ Track (e.g. Anyma - Genesys)',
      postVibe: 'Post Vibe',
      helpful: 'Helpful',
      replies: 'Replies',
      writeReply: 'Write a reply...',
      replyBtn: 'Reply',
      splitCostBtn: 'Split Cost',
      bookAloneBtn: 'Book Solo',
      staffQrHint: 'For bouncers & hosts — scan on your phone to launch the door scanner.',
      djLineup: 'DJ Lineup & Acts',
      joinWaitlist: 'Join Waitlist',
    },
    profile: {
      title: 'My Clubify Profile',
      loginPrompt: 'Sign in to manage your tickets, table reservations, Alliance pass & settings.',
      overview: 'Overview',
      tickets: 'Tickets',
      tablesAndSplits: 'Tables & Splits',
      alliancePass: 'Alliance Pass',
      favorites: 'Favorites',
      notifications: 'Alerts',
      settings: 'Settings',
      walletBtn: 'Alliance → Wallet',
      businessCockpit: 'Open Business Cockpit',
      markAllRead: 'Mark all read',
      myReservations: 'My Table Reservations',
      noReservations: 'No table reservations yet.',
      mySplits: 'My VIP Table Splits',
      noFavorites: 'No favorite venues saved yet.',
      noNotifications: 'No notifications yet.',
      accountAndLang: 'Account & Language',
      openSettings: 'Open Settings →',
      offlineQrPdf: 'Offline QR, PDF & Wallet →',
      savedVenues: 'Saved Venues',
    },
    alliance: {
      badge: 'Clubify Alliance VIP Pass',
      title1: 'One Pass.',
      title2: 'Every Top Club & Bar.',
      subtitle:
        'Free entry, fast-lane access, welcome drinks, and 10% bar discounts across participating venues. 80% of your membership flows directly to the venues you visit.',
      choosePlan: 'Choose Membership',
      viewPartners: 'Browse Partner Venues',
      yourDigitalPass: 'Your Digital VIP Pass',
      chooseBelow: 'Pick your tier below and unlock your instant QR Member Pass inside the app.',
      partners: 'Partners',
      fairPool: 'Fair Pool',
      commitment: 'Lock-in',
      chooseTitle: 'Choose Your Alliance Pass',
      chooseSub: 'Cancel monthly anytime. Upgrade in 1 tap.',
      perMonth: '/ month',
      activePlan: 'Active Plan',
      switchTo: 'Switch to',
      activateNow: 'Activate Now',
      participatingTitle: 'Participating Partner Venues',
      participatingSub: 'These clubs & bars accept your Alliance Pass immediately.',
      verifiedPartners: 'Verified Partners',
      includedPerks: 'Included Perks',
      recentRedemptions: 'Your Recent Redemptions',
      redeemed: 'Redeemed',
    },
    apply: {
      badge: 'Clubify for Venues & Organizers',
      title: 'Become a Partner',
      subtitle:
        'Sell QR tickets, manage VIP tables & walk-ins in real time, and attract regulars via Clubify Alliance.',
      partnerType: 'Partner Type *',
      venueName: 'Venue / Brand Name *',
      contactName: 'Contact Name *',
      street: 'Street & Number *',
      city: 'City *',
      phone: 'Phone (optional)',
      website: 'Website / Instagram (optional)',
      message: 'Message & Capacity',
      submit: 'Submit Partner Application',
      receivedTitle: 'Application Received!',
      receivedBody: 'Our partner team will review your request and activate your account within 24 hours.',
      toHome: 'Back to Home',
    },
    reserve: {
      badge: 'Table Reservation',
      instantConfirm: 'Instant Confirmation',
      step1: '1. Choose Area & Table (optional)',
      allZones: 'All Areas',
      autoAssign: 'The host will automatically assign the best available table upon arrival.',
      noMinSpend: 'No min spend',
      step2: '2. Date & Contact Details',
      date: 'Date *',
      time: 'Time *',
      guests: 'Guests *',
      yourName: 'Your Name *',
      wishes: 'Special Requests (optional)',
      confirmBtn: 'Confirm Reservation',
      confirmedBadge: 'Confirmed',
      confirmedHint: 'Show this QR code to the host or bouncer for instant table check-in.',
      backToVenue: 'Back to Venue',
    },
    split: {
      badge: 'VIP Split the Table',
      copyLink: 'Copy Crew Link',
      totalAmount: 'Total Amount',
      perPerson: 'Share per Person',
      paidSpots: 'spots paid',
      paidMembers: 'Joined & Paid',
      takeShare: 'Claim Your Share',
      spotsLeftHint: 'spots left · instant personal VIP QR pass.',
      payAndGetPass: 'pay now & get VIP pass',
      allPaidTitle: 'Table Fully Funded!',
      yourVipPass: 'Your Personal VIP Entry Pass',
    },
    wallet: {
      header: 'Apple & Google Wallet Pass',
      holder: 'Holder',
      validDate: 'Date / Valid',
      geoFence: 'Geo-Fence active: pops up automatically at',
      offlineSigned: 'Offline ready · Signed for PassKit / Google Pay Passes',
    },
    dashboard: {
      adminSwitch: 'Admin Dashboard Switch',
      previewBanner: 'Admin Preview Active: Viewing',
      backToAdmin: 'Back to Admin',
      overview: 'Overview',
      usersCrud: 'Users (CRUD)',
      liveMonitor: 'Live Monitor',
      applications: 'Applications',
      venuesEvents: 'Venues & Events',
      moderation: 'Moderation',
      analytics: 'Analytics',
      accounting: 'Accounting',
      payments: 'Payments & Refunds',
      allianceAdmin: 'Alliance & Benefits',
      fraud: 'Fraud Logs',
      auditLog: 'Audit Log',
      myClubStaff: 'My Club & Staff',
      myBarStaff: 'My Bar & Staff',
      tableMgmt: 'Table Management',
      eventsRequests: 'Events & Requests',
      dealsAndHappyHour: 'Happy Hours & Flash',
      waitlist: 'Waitlist',
      bookingsRevenue: 'Bookings & Revenue',
      allianceBoosts: 'Alliance & Boosts',
      ticketScanner: 'Ticket Scanner',
      allianceScanner: 'Alliance Scanner',
      crowdMeter: 'Live Crowd Meter',
      affiliateLinks: 'Affiliate & Links',
    },
    multilang: {
      autoTranslate: 'Auto-Translate (all 5 languages)',
      translating: 'Translating...',
      autoTranslated: 'Auto-translated into all 5 languages!',
      hint: 'Edit any language manually or translate all 5 languages automatically in 1 click.',
      filledCount: 'languages filled',
    },
  },

  es: {
    nav: {
      home: 'Explorar',
      clubs: 'Clubs',
      bars: 'Bares',
      liveMap: 'Mapa en vivo',
      alliance: 'Alliance',
      becomePartner: 'Ser Partner',
      cockpit: 'Panel',
      adminConsole: 'Admin Console',
      clubCockpit: 'Panel Club',
      barCockpit: 'Panel Bar',
      doorScanner: 'Escáner',
      backToSite: 'Volver a la web',
    },
    weekdays: {
      monday: 'Lunes',
      tuesday: 'Martes',
      wednesday: 'Miércoles',
      thursday: 'Jueves',
      friday: 'Viernes',
      saturday: 'Sábado',
      sunday: 'Domingo',
    },
    crowd: {
      chill: 'Tranquilo',
      busy: 'Animado',
      packed: 'Mucha cola',
      full: 'Aforo completo',
    },
    home: {
      curatedVenues: 'locales seleccionados',
      eventsThisWeek: 'eventos esta semana',
      heroTitle1: 'Tu Noche.',
      heroTitle2: 'Sin Colas.',
      heroSubtitle:
        'Descubre los mejores clubs, bares de cócteles y noches underground. Aforo en vivo, entradas QR, mesas VIP compartidas y Clubify Alliance.',
      searchPlaceholder: 'Buscar club, bar, DJ, género o ciudad...',
      flashDealsTitle: 'Flash-Deals en Vivo esta Noche',
      flashDealsSub: 'Ofertas limitadas con pase QR instantáneo',
      claimDeal: 'Conseguir oferta',
      minsLeft: 'min restantes',
      spotsLeft: 'plazas libres',
      curatedLabel: 'Selección',
      curatedTitle: 'Clubs y Bares Destacados',
      allClubs: 'Todos los Clubs',
      allBars: 'Todos los Bares',
      communityLabel: 'Comunidad en Vivo',
      whoIsGoing: '¿Quién sale esta noche?',
      checkInSelf: 'Hacer check-in →',
      highlightsLabel: 'Entradas y Lineup',
      highlightsTitle: 'Próximos Destacados',
      allEvents: 'Todos los Eventos',
      fromPrice: 'desde',
      splitBadge: 'Nuevo: Divide la Mesa',
      splitTitle: 'Divide una Mesa VIP con tu Grupo',
      splitSub:
        'Reserva tu mesa con botellas y comparte el enlace por WhatsApp. Cada amigo paga su parte en 10 segundos y recibe su propio QR VIP.',
      splitDemo: 'Ver Demo en Vivo',
      partnerBadge: 'Para Clubs, Bares y Promotores',
      partnerTitle: 'Tu Local en Clubify',
      partnerSub:
        'Gestión de mesas, flash-deals de última hora, venta de entradas, semáforo de aforo en vivo y nuevos clientes con Clubify Alliance.',
      partnerCta: 'Ser Partner',
      moreAlliance: 'Más sobre Alliance',
    },
    venue: {
      clubLabel: 'Discoteca',
      barLabel: 'Bar / Lounge',
      alliancePartner: 'Partner Alliance',
      noWait: 'Sin espera',
      capacity: 'Aforo',
      report: 'Reportar',
      directReserve: 'Reservar Mesa',
      alliancePerks: 'Ventajas Clubify Alliance',
      getPass: 'Obtener Pase →',
      crewTitle: '¿Quién sale esta noche?',
      crewSub: 'Haz check-in, reúne a tu grupo o comparte el track del DJ',
      imGoing: '✓ Voy esta noche',
      joinTonight: '+ Voy esta noche',
      vibePlaceholder: 'Ambiente (ej. ¡La pista arde!)',
      trackPlaceholder: 'Track DJ (ej. Anyma - Genesys)',
      postVibe: 'Publicar',
      helpful: 'Útil',
      replies: 'Respuestas',
      writeReply: 'Escribe una respuesta...',
      replyBtn: 'Responder',
      splitCostBtn: 'Dividir coste',
      bookAloneBtn: 'Reservar solo',
      staffQrHint: 'Para porteros y hosts — escanea con el móvil para abrir el escáner.',
      djLineup: 'Lineup DJ & Artistas',
      joinWaitlist: 'Unirse a la lista de espera',
    },
    profile: {
      title: 'Mi Perfil Clubify',
      loginPrompt: 'Inicia sesión para gestionar tus entradas, reservas, pase Alliance y ajustes.',
      overview: 'Resumen',
      tickets: 'Entradas',
      tablesAndSplits: 'Mesas y Splits',
      alliancePass: 'Pase Alliance',
      favorites: 'Favoritos',
      notifications: 'Avisos',
      settings: 'Ajustes',
      walletBtn: 'Alliance → Wallet',
      businessCockpit: 'Ir al Panel Business',
      markAllRead: 'Marcar leídos',
      myReservations: 'Mis Reservas de Mesa',
      noReservations: 'Aún no tienes reservas de mesa.',
      mySplits: 'Mis Mesas Compartidas',
      noFavorites: 'Aún no tienes favoritos.',
      noNotifications: 'No tienes notificaciones.',
      accountAndLang: 'Cuenta e Idioma',
      openSettings: 'Abrir ajustes →',
      offlineQrPdf: 'QR Offline, PDF y Wallet →',
      savedVenues: 'Locales guardados',
    },
    alliance: {
      badge: 'Pase VIP Clubify Alliance',
      title1: 'Un Pase.',
      title2: 'Todos los Mejores Clubs.',
      subtitle:
        'Entrada gratis, acceso rápido sin colas, copas de bienvenida y 10% de descuento en bares asociados. El 80% va directo a los locales que visitas.',
      choosePlan: 'Elegir Membresía',
      viewPartners: 'Ver Locales Asociados',
      yourDigitalPass: 'Tu Pase VIP Digital',
      chooseBelow: 'Elige tu plan abajo y obtén tu QR personal al instante.',
      partners: 'Partners',
      fairPool: 'Pool Justo',
      commitment: 'Permanencia',
      chooseTitle: 'Elige tu Pase Alliance',
      chooseSub: 'Cancela cuando quieras. Mejora con 1 clic.',
      perMonth: '/ mes',
      activePlan: 'Plan Activo',
      switchTo: 'Cambiar a',
      activateNow: 'Activar Ahora',
      participatingTitle: 'Locales Asociados',
      participatingSub: 'Estos clubs y bares aceptan tu Pase Alliance hoy mismo.',
      verifiedPartners: 'Partners Verificados',
      includedPerks: 'Ventajas Incluidas',
      recentRedemptions: 'Tus Últimos Canjes',
      redeemed: 'Canjeado',
    },
    apply: {
      badge: 'Clubify para Locales y Promotores',
      title: 'Ser Partner',
      subtitle: 'Vende entradas QR, gestiona mesas VIP en tiempo real y atrae clientes con Clubify Alliance.',
      partnerType: 'Tipo de Partner *',
      venueName: 'Nombre del Local / Marca *',
      contactName: 'Persona de Contacto *',
      street: 'Calle y Número *',
      city: 'Ciudad *',
      phone: 'Teléfono (opcional)',
      website: 'Web / Instagram (opcional)',
      message: 'Mensaje y Aforo',
      submit: 'Enviar Solicitud',
      receivedTitle: '¡Solicitud Recibida!',
      receivedBody: 'Nuestro equipo revisará tu solicitud y activará tu cuenta en menos de 24 horas.',
      toHome: 'Volver al Inicio',
    },
    reserve: {
      badge: 'Reserva de Mesa',
      instantConfirm: 'Confirmación Instantánea',
      step1: '1. Elige Zona y Mesa (opcional)',
      allZones: 'Todas las Zonas',
      autoAssign: 'El anfitrión te asignará automáticamente la mejor mesa disponible.',
      noMinSpend: 'Sin consumo mín.',
      step2: '2. Fecha y Datos de Contacto',
      date: 'Fecha *',
      time: 'Hora *',
      guests: 'Personas *',
      yourName: 'Tu Nombre *',
      wishes: 'Peticiones (opcional)',
      confirmBtn: 'Confirmar Reserva',
      confirmedBadge: 'Confirmado',
      confirmedHint: 'Muestra este QR en la entrada para check-in inmediato.',
      backToVenue: 'Volver al Local',
    },
    split: {
      badge: 'VIP Divide la Mesa',
      copyLink: 'Copiar Enlace',
      totalAmount: 'Importe Total',
      perPerson: 'Parte por Persona',
      paidSpots: 'plazas pagadas',
      paidMembers: 'Apuntados y Pagados',
      takeShare: 'Pagar tu Parte',
      spotsLeftHint: 'plazas libres · pase QR VIP inmediato.',
      payAndGetPass: 'pagar y obtener pase VIP',
      allPaidTitle: '¡Mesa Completamente Pagada!',
      yourVipPass: 'Tu Pase VIP Personal',
    },
    wallet: {
      header: 'Apple & Google Wallet Pass',
      holder: 'Titular',
      validDate: 'Fecha / Válido',
      geoFence: 'Geo-Fence activo: aparece automáticamente en',
      offlineSigned: 'Funciona sin conexión · Compatible con PassKit / Google Wallet',
    },
    dashboard: {
      adminSwitch: 'Cambio de Panel Admin',
      previewBanner: 'Vista previa Admin:',
      backToAdmin: 'Volver a Admin',
      overview: 'Resumen',
      usersCrud: 'Usuarios (CRUD)',
      liveMonitor: 'Monitor en Vivo',
      applications: 'Solicitudes',
      venuesEvents: 'Locales y Eventos',
      moderation: 'Moderación',
      analytics: 'Analítica',
      accounting: 'Contabilidad',
      payments: 'Pagos y Reembolsos',
      allianceAdmin: 'Alliance y Beneficios',
      fraud: 'Fraude',
      auditLog: 'Auditoría',
      myClubStaff: 'Mi Club y Staff',
      myBarStaff: 'Mi Bar y Staff',
      tableMgmt: 'Gestión de Mesas',
      eventsRequests: 'Eventos y Solicitudes',
      dealsAndHappyHour: 'Happy Hours y Flash',
      waitlist: 'Lista de Espera',
      bookingsRevenue: 'Reservas e Ingresos',
      allianceBoosts: 'Alliance y Boosts',
      ticketScanner: 'Escáner Entradas',
      allianceScanner: 'Escáner Alliance',
      crowdMeter: 'Semáforo Aforo',
      affiliateLinks: 'Afiliados y Enlaces',
    },
    multilang: {
      autoTranslate: 'Auto-Traducir (5 idiomas)',
      translating: 'Traduciendo...',
      autoTranslated: '¡Traducido automáticamente a los 5 idiomas!',
      hint: 'Edita cada idioma manualmente o tradúcelos todos automáticamente con 1 clic.',
      filledCount: 'idiomas completos',
    },
  },

  it: {
    nav: {
      home: 'Esplora',
      clubs: 'Club',
      bars: 'Bar',
      liveMap: 'Mappa Live',
      alliance: 'Alliance',
      becomePartner: 'Diventa Partner',
      cockpit: 'Cockpit',
      adminConsole: 'Admin Console',
      clubCockpit: 'Club Cockpit',
      barCockpit: 'Bar Cockpit',
      doorScanner: 'Scanner',
      backToSite: 'Torna al sito',
    },
    weekdays: {
      monday: 'Lunedì',
      tuesday: 'Martedì',
      wednesday: 'Mercoledì',
      thursday: 'Giovedì',
      friday: 'Venerdì',
      saturday: 'Sabato',
      sunday: 'Domenica',
    },
    crowd: {
      chill: 'Tranquillo',
      busy: 'Affollato',
      packed: 'Lunga fila',
      full: 'Al completo',
    },
    home: {
      curatedVenues: 'locali selezionati',
      eventsThisWeek: 'eventi questa settimana',
      heroTitle1: 'La Tua Notte.',
      heroTitle2: 'Senza Fila.',
      heroSubtitle:
        'Scopri i migliori club, cocktail bar e serate underground. Affluenza in diretta, biglietti QR, tavoli VIP condivisi e Clubify Alliance.',
      searchPlaceholder: 'Cerca club, bar, DJ, genere o città...',
      flashDealsTitle: 'Flash-Deal Live Stanotte',
      flashDealsSub: 'Offerte a tempo limitato con QR pass immediato',
      claimDeal: 'Blocca offerta',
      minsLeft: 'min rimasti',
      spotsLeft: 'posti rimasti',
      curatedLabel: 'Selezionati',
      curatedTitle: 'Club e Bar di Tendenza',
      allClubs: 'Tutti i Club',
      allBars: 'Tutti i Bar',
      communityLabel: 'Community Live',
      whoIsGoing: 'Chi esce stasera?',
      checkInSelf: 'Fai check-in →',
      highlightsLabel: 'Biglietti & Lineup',
      highlightsTitle: 'Prossimi Eventi',
      allEvents: 'Tutti gli Eventi',
      fromPrice: 'da',
      splitBadge: 'Novità: Dividi il Tavolo',
      splitTitle: 'Dividi un Tavolo VIP con gli Amici',
      splitSub:
        'Prenota il tavolo e condividi il link su WhatsApp. Ogni amico paga la sua quota in 10 secondi e riceve il proprio QR VIP.',
      splitDemo: 'Vedi Demo Live',
      partnerBadge: 'Per Club, Bar e Organizzatori',
      partnerTitle: 'Il Tuo Locale su Clubify',
      partnerSub:
        'Gestione tavoli, flash-deal dell’ultimo minuto, biglietteria QR, affluenza live e nuovi clienti tramite il pool 80/20 Clubify Alliance.',
      partnerCta: 'Diventa Partner',
      moreAlliance: 'Scopri Alliance',
    },
    venue: {
      clubLabel: 'Nightclub',
      barLabel: 'Bar / Lounge',
      alliancePartner: 'Partner Alliance',
      noWait: 'Nessuna attesa',
      capacity: 'Capienza',
      report: 'Segnala',
      directReserve: 'Prenota Tavolo',
      alliancePerks: 'Vantaggi Clubify Alliance',
      getPass: 'Ottieni Pass →',
      crewTitle: 'Chi esce stasera?',
      crewSub: 'Fai check-in, organizza la crew o condividi la traccia del DJ',
      imGoing: '✓ Ci sono stasera',
      joinTonight: '+ Ci vado stasera',
      vibePlaceholder: 'Aggiornamento vibe (es. Pista pazzesca!)',
      trackPlaceholder: 'Traccia DJ (es. Anyma - Genesys)',
      postVibe: 'Pubblica',
      helpful: 'Utile',
      replies: 'Risposte',
      writeReply: 'Scrivi una risposta...',
      replyBtn: 'Rispondi',
      splitCostBtn: 'Dividi costo',
      bookAloneBtn: 'Prenota da solo',
      staffQrHint: 'Per staff e buttafuori — scansiona per aprire lo scanner ingressi.',
      djLineup: 'Lineup DJ & Artisti',
      joinWaitlist: 'Iscriviti alla lista d’attesa',
    },
    profile: {
      title: 'Il Mio Profilo Clubify',
      loginPrompt: 'Accedi per gestire biglietti, prenotazioni tavoli, pass Alliance e impostazioni.',
      overview: 'Panoramica',
      tickets: 'Biglietti',
      tablesAndSplits: 'Tavoli & Split',
      alliancePass: 'Pass Alliance',
      favorites: 'Preferiti',
      notifications: 'Avvisi',
      settings: 'Impostazioni',
      walletBtn: 'Alliance → Wallet',
      businessCockpit: 'Apri Cockpit Business',
      markAllRead: 'Segna letti',
      myReservations: 'Le Mie Prenotazioni',
      noReservations: 'Nessuna prenotazione tavolo.',
      mySplits: 'I Miei Tavoli Condivisi',
      noFavorites: 'Nessun locale preferito salvato.',
      noNotifications: 'Nessuna notifica.',
      accountAndLang: 'Account e Lingua',
      openSettings: 'Apri impostazioni →',
      offlineQrPdf: 'QR Offline, PDF e Wallet →',
      savedVenues: 'Locali salvati',
    },
    alliance: {
      badge: 'Clubify Alliance VIP Pass',
      title1: 'Un Pass.',
      title2: 'Tutti i Migliori Club.',
      subtitle:
        'Ingresso gratuito, saltafila, welcome drink e 10% di sconto nei locali partner. L’80% viene distribuito equamente ai locali che visiti.',
      choosePlan: 'Scegli Abbonamento',
      viewPartners: 'Vedi Locali Partner',
      yourDigitalPass: 'Il Tuo Pass VIP Digitale',
      chooseBelow: 'Scegli il tuo piano qui sotto e ricevi subito il QR Member Pass.',
      partners: 'Partner',
      fairPool: 'Pool Equo',
      commitment: 'Vincolo',
      chooseTitle: 'Scegli il Tuo Alliance Pass',
      chooseSub: 'Disdici quando vuoi. Upgrade in 1 clic.',
      perMonth: '/ mese',
      activePlan: 'Piano Attivo',
      switchTo: 'Passa a',
      activateNow: 'Attiva Ora',
      participatingTitle: 'Locali Partner Aderenti',
      participatingSub: 'Questi club e bar accettano subito il tuo Alliance Pass.',
      verifiedPartners: 'Partner Verificati',
      includedPerks: 'Vantaggi Inclusi',
      recentRedemptions: 'Ultimi Utilizzi',
      redeemed: 'Utilizzato',
    },
    apply: {
      badge: 'Clubify per Locali e Organizzatori',
      title: 'Diventa Partner',
      subtitle: 'Vendi biglietti QR, gestisci tavoli VIP in tempo reale e attira clienti con Clubify Alliance.',
      partnerType: 'Tipo di Partner *',
      venueName: 'Nome Locale / Brand *',
      contactName: 'Referente *',
      street: 'Via e Numero *',
      city: 'Città *',
      phone: 'Telefono (opzionale)',
      website: 'Sito / Instagram (opzionale)',
      message: 'Messaggio e Capienza',
      submit: 'Invia Candidatura',
      receivedTitle: 'Candidatura Ricevuta!',
      receivedBody: 'Il nostro team verificherà la richiesta e attiverà il tuo account entro 24 ore.',
      toHome: 'Torna alla Home',
    },
    reserve: {
      badge: 'Prenotazione Tavolo',
      instantConfirm: 'Conferma Immediata',
      step1: '1. Scegli Zona e Tavolo (opzionale)',
      allZones: 'Tutte le Zone',
      autoAssign: 'L’host ti assegnerà automaticamente il miglior tavolo disponibile.',
      noMinSpend: 'Nessun minimo',
      step2: '2. Data e Contatti',
      date: 'Data *',
      time: 'Orario *',
      guests: 'Ospiti *',
      yourName: 'Il Tuo Nome *',
      wishes: 'Richieste (opzionale)',
      confirmBtn: 'Conferma Prenotazione',
      confirmedBadge: 'Confermato',
      confirmedHint: 'Mostra questo QR all’ingresso per il check-in immediato.',
      backToVenue: 'Torna al Locale',
    },
    split: {
      badge: 'VIP Dividi il Tavolo',
      copyLink: 'Copia Link Crew',
      totalAmount: 'Totale',
      perPerson: 'Quota a Persona',
      paidSpots: 'posti pagati',
      paidMembers: 'Partecipanti Pagati',
      takeShare: 'Paga la Tua Quota',
      spotsLeftHint: 'posti liberi · pass QR VIP immediato.',
      payAndGetPass: 'paga ora e ottieni il pass VIP',
      allPaidTitle: 'Tavolo Completamente Pagato!',
      yourVipPass: 'Il Tuo Pass VIP Personale',
    },
    wallet: {
      header: 'Apple & Google Wallet Pass',
      holder: 'Titolare',
      validDate: 'Data / Valido',
      geoFence: 'Geo-Fence attivo: appare automaticamente presso',
      offlineSigned: 'Offline pronto · Firmato per PassKit / Google Wallet',
    },
    dashboard: {
      adminSwitch: 'Cambio Pannello Admin',
      previewBanner: 'Anteprima Admin attiva:',
      backToAdmin: 'Torna ad Admin',
      overview: 'Panoramica',
      usersCrud: 'Utenti (CRUD)',
      liveMonitor: 'Monitor Live',
      applications: 'Candidature',
      venuesEvents: 'Locali ed Eventi',
      moderation: 'Moderazione',
      analytics: 'Analitica',
      accounting: 'Contabilità',
      payments: 'Pagamenti e Rimborsi',
      allianceAdmin: 'Alliance e Vantaggi',
      fraud: 'Frodi',
      auditLog: 'Audit Log',
      myClubStaff: 'Il Mio Club & Staff',
      myBarStaff: 'Il Mio Bar & Staff',
      tableMgmt: 'Gestione Tavoli',
      eventsRequests: 'Eventi e Richieste',
      dealsAndHappyHour: 'Happy Hour & Flash',
      waitlist: 'Lista d’Attesa',
      bookingsRevenue: 'Prenotazioni e Ricavi',
      allianceBoosts: 'Alliance e Boost',
      ticketScanner: 'Scanner Biglietti',
      allianceScanner: 'Scanner Alliance',
      crowdMeter: 'Affluenza Live',
      affiliateLinks: 'Affiliazione e Link',
    },
    multilang: {
      autoTranslate: 'Auto-Traduci (5 lingue)',
      translating: 'Traduzione...',
      autoTranslated: 'Tradotto automaticamente in tutte le 5 lingue!',
      hint: 'Modifica ogni lingua manualmente o traduci tutte e 5 le lingue in 1 clic.',
      filledCount: 'lingue compilate',
    },
  },

  fr: {
    nav: {
      home: 'Explorer',
      clubs: 'Clubs',
      bars: 'Bars',
      liveMap: 'Carte Live',
      alliance: 'Alliance',
      becomePartner: 'Devenir Partenaire',
      cockpit: 'Cockpit',
      adminConsole: 'Admin Console',
      clubCockpit: 'Club Cockpit',
      barCockpit: 'Bar Cockpit',
      doorScanner: 'Scanner',
      backToSite: 'Retour au site',
    },
    weekdays: {
      monday: 'Lundi',
      tuesday: 'Mardi',
      wednesday: 'Mercredi',
      thursday: 'Jeudi',
      friday: 'Vendredi',
      saturday: 'Samedi',
      sunday: 'Dimanche',
    },
    crowd: {
      chill: 'Calme',
      busy: 'Animé',
      packed: 'Forte affluence',
      full: 'Complet',
    },
    home: {
      curatedVenues: 'lieux sélectionnés',
      eventsThisWeek: 'soirées cette semaine',
      heroTitle1: 'Votre Nuit.',
      heroTitle2: 'Sans Attendre.',
      heroSubtitle:
        'Découvrez les meilleurs clubs, bars à cocktails et nuits underground. Affluence en direct, billets QR, tables VIP partagées et Clubify Alliance.',
      searchPlaceholder: 'Rechercher un club, bar, DJ, genre ou ville...',
      flashDealsTitle: 'Flash-Deals Live ce Soir',
      flashDealsSub: 'Offres limitées avec pass QR instantané',
      claimDeal: 'Profiter de l’offre',
      minsLeft: 'min restantes',
      spotsLeft: 'places restantes',
      curatedLabel: 'Sélection',
      curatedTitle: 'Clubs & Bars Incontournables',
      allClubs: 'Tous les Clubs',
      allBars: 'Tous les Bars',
      communityLabel: 'Communauté Live',
      whoIsGoing: 'Qui sort ce soir ?',
      checkInSelf: 'Faire un check-in →',
      highlightsLabel: 'Billets & Lineup',
      highlightsTitle: 'Prochaines Soirées',
      allEvents: 'Toutes les Soirées',
      fromPrice: 'dès',
      splitBadge: 'Nouveau : Partage de Table',
      splitTitle: 'Partagez une Table VIP avec vos Amis',
      splitSub:
        'Réservez votre table et partagez le lien sur WhatsApp. Chaque ami règle sa part en 10 secondes et reçoit son propre QR VIP.',
      splitDemo: 'Voir la Démo Live',
      partnerBadge: 'Pour Clubs, Bars & Promoteurs',
      partnerTitle: 'Votre Lieu sur Clubify',
      partnerSub:
        'Gestion de tables, flash-deals de dernière minute, billetterie QR, affluence live et nouveaux clients via le pool 80/20 Clubify Alliance.',
      partnerCta: 'Devenir Partenaire',
      moreAlliance: 'Découvrir Alliance',
    },
    venue: {
      clubLabel: 'Nightclub',
      barLabel: 'Bar / Lounge',
      alliancePartner: 'Partenaire Alliance',
      noWait: 'Sans attente',
      capacity: 'Capacité',
      report: 'Signaler',
      directReserve: 'Réserver une Table',
      alliancePerks: 'Avantages Clubify Alliance',
      getPass: 'Obtenir le Pass →',
      crewTitle: 'Qui sort ce soir ?',
      crewSub: 'Faites check-in, rassemblez votre groupe ou partagez le son du DJ',
      imGoing: '✓ J’y vais ce soir',
      joinTonight: '+ J’y vais ce soir',
      vibePlaceholder: 'Ambiance (ex. Le dancefloor est en feu !)',
      trackPlaceholder: 'Son DJ (ex. Anyma - Genesys)',
      postVibe: 'Publier',
      helpful: 'Utile',
      replies: 'Réponses',
      writeReply: 'Écrire une réponse...',
      replyBtn: 'Répondre',
      splitCostBtn: 'Partager la note',
      bookAloneBtn: 'Réserver seul',
      staffQrHint: 'Pour portiers et hôtes — scannez pour ouvrir le scanner d’entrée.',
      djLineup: 'Lineup DJ & Artistes',
      joinWaitlist: 'Rejoindre la liste d’attente',
    },
    profile: {
      title: 'Mon Profil Clubify',
      loginPrompt: 'Connectez-vous pour gérer vos billets, réservations, pass Alliance et paramètres.',
      overview: 'Aperçu',
      tickets: 'Billets',
      tablesAndSplits: 'Tables & Splits',
      alliancePass: 'Pass Alliance',
      favorites: 'Favoris',
      notifications: 'Alertes',
      settings: 'Paramètres',
      walletBtn: 'Alliance → Wallet',
      businessCockpit: 'Ouvrir le Cockpit Pro',
      markAllRead: 'Tout marquer lu',
      myReservations: 'Mes Réservations de Table',
      noReservations: 'Aucune réservation de table.',
      mySplits: 'Mes Tables Partagées',
      noFavorites: 'Aucun favori enregistré.',
      noNotifications: 'Aucune notification.',
      accountAndLang: 'Compte & Langue',
      openSettings: 'Ouvrir les paramètres →',
      offlineQrPdf: 'QR Offline, PDF & Wallet →',
      savedVenues: 'Lieux enregistrés',
    },
    alliance: {
      badge: 'Pass VIP Clubify Alliance',
      title1: 'Un Pass.',
      title2: 'Tous les Meilleurs Clubs.',
      subtitle:
        'Entrée gratuite, coupe-file, verres de bienvenue et -10% dans les bars partenaires. 80% sont reversés équitablement aux lieux visités.',
      choosePlan: 'Choisir un Abonnement',
      viewPartners: 'Voir les Partenaires',
      yourDigitalPass: 'Votre Pass VIP Numérique',
      chooseBelow: 'Choisissez votre formule ci-dessous et obtenez votre QR Pass instantanément.',
      partners: 'Partenaires',
      fairPool: 'Pool Équitable',
      commitment: 'Engagement',
      chooseTitle: 'Choisissez votre Pass Alliance',
      chooseSub: 'Résiliable chaque mois. Évoluez en 1 clic.',
      perMonth: '/ mois',
      activePlan: 'Forfait Actif',
      switchTo: 'Passer à',
      activateNow: 'Activer Maintenant',
      participatingTitle: 'Lieux Partenaires',
      participatingSub: 'Ces clubs et bars acceptent votre Pass Alliance dès aujourd’hui.',
      verifiedPartners: 'Partenaires Vérifiés',
      includedPerks: 'Avantages Inclus',
      recentRedemptions: 'Vos Dernières Utilisations',
      redeemed: 'Utilisé',
    },
    apply: {
      badge: 'Clubify pour Établissements & Promoteurs',
      title: 'Devenir Partenaire',
      subtitle: 'Vendez des billets QR, gérez vos tables VIP en direct et attirez des clients avec Clubify Alliance.',
      partnerType: 'Type de Partenaire *',
      venueName: 'Nom du Lieu / Marque *',
      contactName: 'Interlocuteur *',
      street: 'Adresse *',
      city: 'Ville *',
      phone: 'Téléphone (optionnel)',
      website: 'Site / Instagram (optionnel)',
      message: 'Message & Capacité',
      submit: 'Envoyer la Candidature',
      receivedTitle: 'Candidature Reçue !',
      receivedBody: 'Notre équipe examinera votre demande et activera votre compte sous 24 heures.',
      toHome: 'Retour à l’Accueil',
    },
    reserve: {
      badge: 'Réservation de Table',
      instantConfirm: 'Confirmation Instantanée',
      step1: '1. Choisir Zone & Table (optionnel)',
      allZones: 'Toutes les Zones',
      autoAssign: 'L’hôte vous attribuera automatiquement la meilleure table disponible.',
      noMinSpend: 'Sans minimum',
      step2: '2. Date & Coordonnées',
      date: 'Date *',
      time: 'Heure *',
      guests: 'Invités *',
      yourName: 'Votre Nom *',
      wishes: 'Demandes spéciales (optionnel)',
      confirmBtn: 'Confirmer la Réservation',
      confirmedBadge: 'Confirmé',
      confirmedHint: 'Présentez ce QR code à l’entrée pour un check-in immédiat.',
      backToVenue: 'Retour au Lieu',
    },
    split: {
      badge: 'VIP Partage de Table',
      copyLink: 'Copier le Lien',
      totalAmount: 'Montant Total',
      perPerson: 'Part par Personne',
      paidSpots: 'places payées',
      paidMembers: 'Inscrits & Payés',
      takeShare: 'Payer Votre Part',
      spotsLeftHint: 'places libres · pass QR VIP immédiat.',
      payAndGetPass: 'payer et obtenir le pass VIP',
      allPaidTitle: 'Table Entièrement Réglée !',
      yourVipPass: 'Votre Pass VIP Personnel',
    },
    wallet: {
      header: 'Apple & Google Wallet Pass',
      holder: 'Titulaire',
      validDate: 'Date / Valide',
      geoFence: 'Geo-Fence actif : apparaît automatiquement à',
      offlineSigned: 'Hors ligne · Signé pour PassKit / Google Wallet',
    },
    dashboard: {
      adminSwitch: 'Changement de Vue Admin',
      previewBanner: 'Aperçu Admin actif :',
      backToAdmin: 'Retour Admin',
      overview: 'Aperçu',
      usersCrud: 'Utilisateurs (CRUD)',
      liveMonitor: 'Moniteur Live',
      applications: 'Candidatures',
      venuesEvents: 'Lieux & Soirées',
      moderation: 'Modération',
      analytics: 'Analytique',
      accounting: 'Comptabilité',
      payments: 'Paiements & Remb.',
      allianceAdmin: 'Alliance & Avantages',
      fraud: 'Fraude',
      auditLog: 'Audit Log',
      myClubStaff: 'Mon Club & Staff',
      myBarStaff: 'Mon Bar & Staff',
      tableMgmt: 'Gestion des Tables',
      eventsRequests: 'Soirées & Demandes',
      dealsAndHappyHour: 'Happy Hours & Flash',
      waitlist: 'Liste d’Attente',
      bookingsRevenue: 'Ventes & Revenus',
      allianceBoosts: 'Alliance & Boosts',
      ticketScanner: 'Scanner Billets',
      allianceScanner: 'Scanner Alliance',
      crowdMeter: 'Affluence Live',
      affiliateLinks: 'Affiliation & Liens',
    },
    multilang: {
      autoTranslate: 'Auto-Traduire (5 langues)',
      translating: 'Traduction...',
      autoTranslated: 'Traduit automatiquement dans les 5 langues !',
      hint: 'Modifiez chaque langue manuellement ou traduisez tout automatiquement en 1 clic.',
      filledCount: 'langues remplies',
    },
  },
};

const CLUBIFY_PHRASES: Record<string, Record<Exclude<Language, 'de'>, string>> = {
  // Venues Directory
  'Clubs & Discotheken': { en: 'Clubs & Nightclubs', es: 'Clubes y Discotecas', it: 'Club e Discoteche', fr: 'Clubs & Discothèques' },
  'Bars & Lounges': { en: 'Bars & Lounges', es: 'Bares y Lounges', it: 'Bar e Lounge', fr: 'Bars & Lounges' },
  'Nightclubs & Underground': { en: 'Nightclubs & Underground', es: 'Clubes Nocturnos y Underground', it: 'Nightclub e Underground', fr: 'Clubs Nocturnes & Underground' },
  'Cocktailbars, Lounges & Rooftops': { en: 'Cocktail Bars, Lounges & Rooftops', es: 'Coctelerías, Lounges y Azoteas', it: 'Cocktail Bar, Lounge e Rooftop', fr: 'Bars à Cocktails, Lounges & Rooftops' },
  'Auf Karte öffnen →': { en: 'Open on Map →', es: 'Abrir en el mapa →', it: 'Apri sulla mappa →', fr: 'Ouvrir sur la carte →' },
  'Alle Städte': { en: 'All Cities', es: 'Todas las ciudades', it: 'Tutte le città', fr: 'Toutes les villes' },
  'Preis: Alle': { en: 'Price: All', es: 'Precio: Todos', it: 'Prezzo: Tutti', fr: 'Prix : Tous' },
  'Tisch reservieren': { en: 'Reserve Table', es: 'Reservar mesa', it: 'Prenota tavolo', fr: 'Réserver une table' },
  'Bar, Drink oder Stadt suchen...': { en: 'Search bar, drink or city...', es: 'Buscar bar, bebida o ciudad...', it: 'Cerca bar, drink o città...', fr: 'Rechercher bar, cocktail ou ville...' },
  'Bitte zuerst anmelden.': { en: 'Please sign in first.', es: 'Por favor, inicia sesión primero.', it: 'Effettua prima l’accesso.', fr: 'Veuillez d’abord vous connecter.' },
  'Neu': { en: 'New', es: 'Nuevo', it: 'Nuovo', fr: 'Nouveau' },

  // Alliance Status, Tiers & Benefits
  'Aktiv': { en: 'Active', es: 'Activo', it: 'Attivo', fr: 'Actif' },
  'bis': { en: 'until', es: 'hasta', it: 'fino al', fr: 'jusqu’au' },
  'Unbegrenzt': { en: 'Unlimited', es: 'Ilimitado', it: 'Illimitato', fr: 'Illimité' },
  'Beim Einlass oder an der Bar vorzeigen — Staff scannt deinen Pass in 1 Sekunde.': {
    en: 'Show at the door or bar — staff scans your pass in 1 second.',
    es: 'Muéstralo en la entrada o en la barra — el personal lo escanea en 1 segundo.',
    it: 'Mostralo all’ingresso o al bar — lo staff scansiona il pass in 1 secondo.',
    fr: 'Présentez-le à l’entrée ou au bar — le staff scanne votre pass en 1 seconde.',
  },
  'Beliebt': { en: 'Popular', es: 'Popular', it: 'Popolare', fr: 'Populaire' },
  'Exklusive Member-Perks vor Ort.': { en: 'Exclusive member perks on site.', es: 'Ventajas exclusivas para miembros en el local.', it: 'Vantaggi esclusivi per i membri sul posto.', fr: 'Avantages exclusifs pour les membres sur place.' },
  'Gratis Shots & 10 % Bar-Rabatt': { en: 'Free Shots & 10% Bar Discount', es: 'Chupitos gratis y 10 % de descuento en barra', it: 'Shot gratis e 10% di sconto al bar', fr: 'Shots offerts & 10 % de réduction au bar' },
  'Bei allen Partner-Bars & Clubs': { en: 'At all partner bars & clubs', es: 'En todos los bares y clubes asociados', it: 'In tutti i bar e club partner', fr: 'Dans tous les bars & clubs partenaires' },
  'Jederzeit kündbar': { en: 'Cancel anytime', es: 'Cancela en cualquier momento', it: 'Disdici quando vuoi', fr: 'Résiliable à tout moment' },
  'Freier Club-Eintritt bei Partnern': { en: 'Free club entry at partners', es: 'Entrada gratuita en clubes asociados', it: 'Ingresso gratuito nei club partner', fr: 'Entrée club gratuite chez les partenaires' },
  'Fast Lane ohne Anstehen': { en: 'Fast Lane — skip the queue', es: 'Fast Lane sin hacer cola', it: 'Fast Lane senza fare la fila', fr: 'Fast Lane coupe-file' },
  'Gratis Welcome Drinks & Shots': { en: 'Free Welcome Drinks & Shots', es: 'Bebidas de bienvenida y chupitos gratis', it: 'Drink di benvenuto e shot gratis', fr: 'Verres de bienvenue & shots offerts' },
  'Alle Premium-Vorteile + 1 Begleitperson': { en: 'All Premium perks + 1 guest', es: 'Todas las ventajas Premium + 1 acompañante', it: 'Tutti i vantaggi Premium + 1 accompagnatore', fr: 'Tous les avantages Premium + 1 invité' },
  'Gratis Longdrinks & VIP-Lounge Zugang': { en: 'Free Longdrinks & VIP Lounge Access', es: 'Copas gratis y acceso a la zona VIP', it: 'Long drink gratis e accesso VIP Lounge', fr: 'Long drinks offerts & accès salon VIP' },
  'Priorisierte Tisch-Reservierungen': { en: 'Priority Table Reservations', es: 'Reservas de mesa prioritarias', it: 'Prenotazione tavoli prioritaria', fr: 'Réservations de tables prioritaires' },
  'Freier Eintritt': { en: 'Free Entry', es: 'Entrada Gratuita', it: 'Ingresso Gratuito', fr: 'Entrée Gratuite' },
  'Gilt für den Standard-Eintritt ohne Sonderevents': {
    en: 'Valid for standard admission excluding special events',
    es: 'Válido para entrada estándar sin eventos especiales',
    it: 'Valido per ingresso standard esclusi eventi speciali',
    fr: 'Valable pour l’entrée standard hors soirées spéciales',
  },
  'Gratis Shot': { en: 'Free Shot', es: 'Chupito Gratis', it: 'Shot Gratuito', fr: 'Shot Offert' },
  'Ein Begrüßungs-Shot nach Wahl des Hauses': {
    en: 'One complimentary welcome shot of the house',
    es: 'Un chupito de bienvenida a elección de la casa',
    it: 'Uno shot di benvenuto a scelta della casa',
    fr: 'Un shot de bienvenue au choix de la maison',
  },
  'Fast Lane': { en: 'Fast Lane', es: 'Acceso Rápido', it: 'Ingresso Rapido', fr: 'Coupe-File' },
  'Bevorzugter Einlass ohne langes Warten': {
    en: 'Priority entry without waiting in line',
    es: 'Entrada prioritaria sin largas esperas',
    it: 'Ingresso prioritario senza lunghe attese',
    fr: 'Entrée prioritaire sans attente',
  },
  'Gratis Longdrink': { en: 'Free Longdrink', es: 'Copa Gratis', it: 'Long Drink Gratis', fr: 'Long Drink Offert' },
  '10% Bar-Rabatt': { en: '10% Bar Discount', es: '10 % dto. en barra', it: '10% Sconto Bar', fr: '10 % Réduction Bar' },
  'VIP-Bereich Zugang': { en: 'VIP Area Access', es: 'Acceso Zona VIP', it: 'Accesso Area VIP', fr: 'Accès Espace VIP' },

  // VIP Table Packages
  'Direkte Tisch-Reservierung →': { en: 'Direct Table Reservation →', es: 'Reserva directa de mesa →', it: 'Prenotazione tavolo diretta →', fr: 'Réservation directe de table →' },
  'Reservierter Premium-Tisch inkl. bevorzugtem Einlass.': {
    en: 'Reserved premium table incl. priority entry.',
    es: 'Mesa premium reservada con entrada prioritaria.',
    it: 'Tavolo premium riservato con ingresso prioritario.',
    fr: 'Table premium réservée avec entrée prioritaire.',
  },
  'VIP Fast Lane für 6 Gäste': { en: 'VIP Fast Lane for 6 guests', es: 'VIP Fast Lane para 6 personas', it: 'VIP Fast Lane per 6 ospiti', fr: 'VIP Fast Lane pour 6 personnes' },
  'Exklusive Loge mit persönlichem Service & Flaschenshow.': {
    en: 'Exclusive VIP booth with personal host & bottle show.',
    es: 'Palco exclusivo con servicio personal y show de botellas.',
    it: 'Privé esclusivo con servizio dedicato e bottle show.',
    fr: 'Loge exclusive avec service dédié et spectacle de bouteilles.',
  },
  'VIP Bereich bis 10 Gäste': { en: 'VIP Area up to 10 guests', es: 'Zona VIP hasta 10 personas', it: 'Area VIP fino a 10 ospiti', fr: 'Espace VIP jusqu’à 10 personnes' },
  '2 Flaschen Beigetränke nach Wahl': { en: '2 bottles of mixers of your choice', es: '2 botellas de refrescos a elegir', it: '2 bottiglie di mixer a scelta', fr: '2 bouteilles d’accompagnements au choix' },
  'Persönlicher Host & Tischservice': { en: 'Personal host & table service', es: 'Anfitrión personal y servicio en mesa', it: 'Host personale e servizio al tavolo', fr: 'Hôte dédié & service à table' },
  'Eigene VIP-Couch in der Lounge': { en: 'Private VIP couch in the lounge', es: 'Sofá VIP privado en el lounge', it: 'Divano VIP privato nella lounge', fr: 'Canapé VIP privé dans le lounge' },

  // Operator Cockpit Quick Labels
  'Meinen Club bearbeiten': { en: 'Edit My Club', es: 'Editar mi club', it: 'Modifica il mio club', fr: 'Modifier mon club' },
  'Meine Bar bearbeiten': { en: 'Edit My Bar', es: 'Editar mi bar', it: 'Modifica il mio bar', fr: 'Modifier mon bar' },
  'Voll-Wizard (Bilder, Zeiten & VIP-Pakete) →': {
    en: 'Full Wizard (Photos, Hours & VIP Packages) →',
    es: 'Asistente completo (Fotos, horarios y VIP) →',
    it: 'Wizard completo (Foto, orari e pacchetti VIP) →',
    fr: 'Assistant complet (Photos, horaires & VIP) →',
  },
  'Beschreibung (5 Sprachen)': { en: 'Description (5 Languages)', es: 'Descripción (5 idiomas)', it: 'Descrizione (5 lingue)', fr: 'Description (5 langues)' },
  'Dresscode': { en: 'Dress Code', es: 'Código de vestimenta', it: 'Dress code', fr: 'Tenue exigée' },
  'Mindestalter': { en: 'Minimum Age', es: 'Edad mínima', it: 'Età minima', fr: 'Âge minimum' },
  'Kapazität': { en: 'Capacity', es: 'Capacidad', it: 'Capienza', fr: 'Capacité' },
  'Änderungen speichern': { en: 'Save Changes', es: 'Guardar cambios', it: 'Salva modifiche', fr: 'Enregistrer les modifications' },
  'Türsteher & Team': { en: 'Bouncers & Staff', es: 'Seguridad y Equipo', it: 'Sicurezza e Staff', fr: 'Videurs & Équipe' },
  'Zugewiesene Mitarbeiter erhalten Zugriff auf den QR-Scanner & die Live Tür-Ampel.': {
    en: 'Assigned staff get access to the QR scanner & live door crowd meter.',
    es: 'El personal asignado tiene acceso al escáner QR y al aforo en vivo.',
    it: 'Lo staff assegnato ha accesso allo scanner QR e al contatore ingressi live.',
    fr: 'Le personnel assigné accède au scanner QR et à la jauge d’affluence en direct.',
  },
  'Zuweisen': { en: 'Assign', es: 'Asignar', it: 'Assegna', fr: 'Assigner' },
  'Entfernen': { en: 'Remove', es: 'Eliminar', it: 'Rimuovi', fr: 'Retirer' },
  'Happy Hour Angebot (5 Sprachen)': { en: 'Happy Hour Offer (5 Languages)', es: 'Oferta Happy Hour (5 idiomas)', it: 'Offerta Happy Hour (5 lingue)', fr: 'Offre Happy Hour (5 langues)' },
  'Happy Hour speichern': { en: 'Save Happy Hour', es: 'Guardar Happy Hour', it: 'Salva Happy Hour', fr: 'Enregistrer Happy Hour' },
  'Flash-Deal Titel (5 Sprachen)': { en: 'Flash-Deal Title (5 Languages)', es: 'Título del Flash-Deal (5 idiomas)', it: 'Titolo Flash-Deal (5 lingue)', fr: 'Titre du Flash-Deal (5 langues)' },
  'Flash-Deal starten →': { en: 'Launch Flash-Deal →', es: 'Lanzar Flash-Deal →', it: 'Avvia Flash-Deal →', fr: 'Lancer un Flash-Deal →' },

  // Redesigned Homepage Editorial Phrases
  'Alle': { en: 'All', es: 'Todos', it: 'Tutti', fr: 'Tous' },
  'Jetzt offen': { en: 'Open Now', es: 'Abierto ahora', it: 'Aperto ora', fr: 'Ouvert' },
  'Nächstes Event': { en: 'Next Event', es: 'Próximo evento', it: 'Prossimo evento', fr: 'Prochaine soirée' },
  'Live Check-in': { en: 'Live Check-in', es: 'Check-in en vivo', it: 'Check-in live', fr: 'Check-in live' },
  'in Sekunden am Eingang': { en: 'at the door in seconds', es: 'en segundos en la entrada', it: 'in pochi secondi all’ingresso', fr: 'en quelques secondes à l’entrée' },
  'So funktioniert Clubify': { en: 'How Clubify Works', es: 'Cómo funciona Clubify', it: 'Come funziona Clubify', fr: 'Comment fonctionne Clubify' },
  'Live-Radar prüfen': { en: 'Check Live Radar', es: 'Ver radar en vivo', it: 'Controlla il radar live', fr: 'Consulter le radar live' },
  'Sieh sofort auf der Karte, welche Clubs & Bars voll sind und wie lange die Schlange ist.': {
    en: 'See live on the map which clubs & bars are buzzing and how long the queue is.',
    es: 'Mira en vivo en el mapa qué clubes y bares están llenos y cuánto dura la cola.',
    it: 'Scopri live sulla mappa quali club e bar sono pieni e quanto è lunga la fila.',
    fr: 'Voyez en direct sur la carte quels clubs & bars sont animés et le temps d’attente.',
  },
  'Ticket oder VIP-Tisch teilen': { en: 'Book Tickets or Split VIP', es: 'Entradas o mesa VIP compartida', it: 'Biglietti o tavolo VIP diviso', fr: 'Billets ou table VIP partagée' },
  'Buche Tickets, Flash-Deals oder teile VIP-Flaschenpakete fair per Link mit deiner Crew.': {
    en: 'Book tickets, flash deals or split VIP bottle tables fairly with your crew via link.',
    es: 'Reserva entradas, flash-deals o divide mesas VIP con tu grupo mediante enlace.',
    it: 'Prenota biglietti, flash-deal o dividi tavoli VIP con i tuoi amici tramite link.',
    fr: 'Réservez billets, flash-deals ou partagez une table VIP équitablement via lien.',
  },
  '1-Sekunden QR-Einlass': { en: '1-Second QR Entry', es: 'Entrada QR en 1 segundo', it: 'Ingresso QR in 1 secondo', fr: 'Entrée QR en 1 seconde' },
  'Zeig deinen QR-Code oder Alliance-Pass am Eingang — kein Ausdrucken, kein Anstehen.': {
    en: 'Show your QR ticket or Alliance Pass at the door — no printing, no waiting.',
    es: 'Muestra tu código QR o pase Alliance en la puerta — sin imprimir, sin colas.',
    it: 'Mostra il tuo QR o Alliance Pass all’ingresso — senza stampare, senza file.',
    fr: 'Présentez votre QR ou Pass Alliance à l’entrée — sans impression, sans attente.',
  },
  'Flash-Deal gesichert! QR-Pass bereit.': {
    en: 'Flash-Deal claimed! QR pass ready.',
    es: '¡Flash-Deal reservado! Pase QR listo.',
    it: 'Flash-Deal riscattato! Pass QR pronto.',
    fr: 'Flash-Deal réservé ! Pass QR prêt.',
  },

  // Cities
  'Wien': { en: 'Vienna', es: 'Viena', it: 'Vienna', fr: 'Vienne' },
  'München': { en: 'Munich', es: 'Múnich', it: 'Monaco di Baviera', fr: 'Munich' },
  'Zürich': { en: 'Zurich', es: 'Zúrich', it: 'Zurigo', fr: 'Zurich' },

  // Header, Account Menu & Notifications
  'Sprache': { en: 'Language', es: 'Idioma', it: 'Lingua', fr: 'Langue' },
  'Helles Design': { en: 'Light Theme', es: 'Tema claro', it: 'Tema chiaro', fr: 'Thème clair' },
  'Dunkles Design': { en: 'Dark Theme', es: 'Tema oscuro', it: 'Tema scuro', fr: 'Thème sombre' },
  'Club, Bar, Event oder DJ in': {
    en: 'Search club, bar, event or DJ in',
    es: 'Buscar club, bar, evento o DJ en',
    it: 'Cerca club, bar, evento o DJ a',
    fr: 'Rechercher club, bar, événement ou DJ à',
  },
  'neu': { en: 'new', es: 'nuevo', it: 'nuovi', fr: 'nouveau' },
  'Alle gelesen': { en: 'Mark all read', es: 'Marcar leídas', it: 'Segna tutte lette', fr: 'Tout marquer lu' },
  'Alle Benachrichtigungen gelesen.': {
    en: 'All notifications marked as read.',
    es: 'Todas las notificaciones marcadas como leídas.',
    it: 'Tutte le notifiche segnate come lette.',
    fr: 'Toutes les notifications marquées comme lues.',
  },
  'Alle Meldungen ansehen': {
    en: 'View all notifications',
    es: 'Ver todas las notificaciones',
    it: 'Vedi tutte le notifiche',
    fr: 'Voir toutes les notifications',
  },
  'Keine neuen Benachrichtigungen.': {
    en: 'No new notifications.',
    es: 'No hay notificaciones nuevas.',
    it: 'Nessuna nuova notifica.',
    fr: 'Aucune nouvelle notification.',
  },
  'Keine Meldungen vorhanden.': {
    en: 'No notifications yet.',
    es: 'Aún no hay notificaciones.',
    it: 'Nessuna notifica presente.',
    fr: 'Aucune notification pour le moment.',
  },

  // Profile Member Hub & Settings
  'QR-Pässe & Buchungen': { en: 'QR passes & bookings', es: 'Pases QR y reservas', it: 'Pass QR e prenotazioni', fr: 'Pass QR & réservations' },
  'Tische & Bill-Splits': { en: 'Tables & bill splits', es: 'Mesas y cuentas divididas', it: 'Tavoli e split conto', fr: 'Tables & partages' },
  'Gespeicherte Locations': { en: 'Saved venues', es: 'Locales guardados', it: 'Locali salvati', fr: 'Lieux enregistrés' },
  'Ungelesene Meldungen': { en: 'Unread alerts', es: 'Avisos sin leer', it: 'Avvisi non letti', fr: 'Alertes non lues' },
  'Deine nächsten Tickets': { en: 'Your Upcoming Tickets', es: 'Tus próximas entradas', it: 'I tuoi prossimi biglietti', fr: 'Vos prochains billets' },
  'Alle ansehen': { en: 'View all', es: 'Ver todo', it: 'Vedi tutti', fr: 'Tout voir' },
  'Noch keine aktiven Tickets': { en: 'No active tickets yet', es: 'Aún no tienes entradas activas', it: 'Nessun biglietto attivo', fr: 'Aucun billet actif' },
  'Entdecke kommende Events und sichere dir deinen QR-Pass.': {
    en: 'Discover upcoming events and grab your instant QR pass.',
    es: 'Descubre próximos eventos y consigue tu pase QR al instante.',
    it: 'Scopri i prossimi eventi e ottieni subito il tuo pass QR.',
    fr: 'Découvrez les prochains événements et obtenez votre pass QR.',
  },
  'Events entdecken': { en: 'Explore Events', es: 'Explorar eventos', it: 'Scopri eventi', fr: 'Voir les événements' },
  'Noch keine Favoriten gespeichert': { en: 'No favorites saved yet', es: 'Aún no hay favoritos', it: 'Nessun preferito salvato', fr: 'Aucun favori enregistré' },
  'Noch keine Favoriten gespeichert.': { en: 'No favorites saved yet.', es: 'Aún no hay favoritos.', it: 'Nessun preferito salvato.', fr: 'Aucun favori enregistré.' },
  'Tippe bei Clubs oder Bars auf das Herz, um sie hier schnell wiederzufinden.': {
    en: 'Tap the heart on any club or bar to find it quickly right here.',
    es: 'Toca el corazón en cualquier club o bar para encontrarlo aquí.',
    it: 'Tocca il cuore su un club o bar per ritrovarlo subito qui.',
    fr: 'Touchez le cœur sur un club ou bar pour le retrouver ici.',
  },
  'Entdecken': { en: 'Explore', es: 'Explorar', it: 'Esplora', fr: 'Explorer' },
  'Vorteile': { en: 'Benefits', es: 'Ventajas', it: 'Vantaggi', fr: 'Avantages' },
  'Pass': { en: 'Pass', es: 'Pase', it: 'Pass', fr: 'Pass' },
  'Alliance entdecken': { en: 'Explore Alliance', es: 'Descubrir Alliance', it: 'Scopri Alliance', fr: 'Découvrir Alliance' },
  'Freier Eintritt, Fast-Lane Zugang und Welcome-Drinks in 50+ Clubs & Bars mit einem digitalen QR-Pass.': {
    en: 'Free entry, fast-lane access and welcome drinks at 50+ clubs & bars with one digital QR pass.',
    es: 'Entrada libre, acceso rápido y copas de bienvenida en +50 clubes y bares con un pase QR.',
    it: 'Ingresso gratuito, fast-lane e welcome drink in 50+ club e bar con un solo pass QR.',
    fr: 'Entrée libre, accès coupe-file et verres offerts dans 50+ clubs & bars avec un pass QR.',
  },
  'Gültig bis': { en: 'Valid until', es: 'Válido hasta', it: 'Valido fino al', fr: 'Valable jusqu’au' },
  'Aktiv & bereit': { en: 'Active & ready', es: 'Activo y listo', it: 'Attivo e pronto', fr: 'Actif et prêt' },
  'Freunde einladen': { en: 'Invite Friends', es: 'Invitar amigos', it: 'Invita amici', fr: 'Inviter des amis' },
  'Teile deinen Code für VIP-Vorteile & gemeinsame Tisch-Splits.': {
    en: 'Share your code for VIP perks & shared VIP table splits.',
    es: 'Comparte tu código para ventajas VIP y mesas compartidas.',
    it: 'Condividi il tuo codice per vantaggi VIP e tavoli condivisi.',
    fr: 'Partagez votre code pour des avantages VIP & tables partagées.',
  },
  'Empfehlungscode kopiert!': { en: 'Referral code copied!', es: '¡Código copiado!', it: 'Codice copiato!', fr: 'Code copié !' },
  'Meine Tischreservierungen': { en: 'My Table Reservations', es: 'Mis reservas de mesa', it: 'Le mie prenotazioni tavolo', fr: 'Mes réservations de table' },
  'Noch keine Tischreservierungen.': { en: 'No table reservations yet.', es: 'Aún no hay reservas de mesa.', it: 'Nessuna prenotazione tavolo.', fr: 'Aucune réservation de table.' },
  'Clubs & Bars ansehen': { en: 'Browse Clubs & Bars', es: 'Ver Clubes y Bares', it: 'Esplora Club & Bar', fr: 'Voir Clubs & Bars' },
  'Gäste': { en: 'guests', es: 'personas', it: 'ospiti', fr: 'personnes' },
  'Meine VIP Table Splits': { en: 'My VIP Table Splits', es: 'Mis mesas VIP compartidas', it: 'I miei VIP Table Split', fr: 'Mes partages de table VIP' },
  'bezahlt': { en: 'paid', es: 'pagado', it: 'pagati', fr: 'payés' },
  'pro Person': { en: 'per person', es: 'por persona', it: 'a persona', fr: 'par personne' },
  'Link teilen': { en: 'Share link', es: 'Compartir enlace', it: 'Condividi link', fr: 'Partager le lien' },
  'Locations entdecken': { en: 'Discover Venues', es: 'Descubrir locales', it: 'Scopri locali', fr: 'Découvrir les lieux' },
  'Konto & Sicherheit': { en: 'Account & Security', es: 'Cuenta y seguridad', it: 'Account e sicurezza', fr: 'Compte & sécurité' },
  'Darstellung & Sprache': { en: 'Appearance & Language', es: 'Apariencia e idioma', it: 'Aspetto e lingua', fr: 'Apparence & langue' },
  'Optional — mindestens 8 Zeichen': { en: 'Optional — at least 8 characters', es: 'Opcional — mínimo 8 caracteres', it: 'Opzionale — almeno 8 caratteri', fr: 'Optionnel — 8 caractères minimum' },
  'Bitte melde dich an.': { en: 'Please sign in.', es: 'Inicia sesión.', it: 'Accedi per continuare.', fr: 'Veuillez vous connecter.' },

  // Discover, Filter & Contextual Alliance Phrases
  'Typ': { en: 'Category', es: 'Categoría', it: 'Categoria', fr: 'Catégorie' },
  'Standort & Stadt': { en: 'Location & City', es: 'Ubicación y ciudad', it: 'Posizione e città', fr: 'Lieu & ville' },
  'Filter': { en: 'Filters', es: 'Filtros', it: 'Filtri', fr: 'Filtres' },
  'Preislevel': { en: 'Price Level', es: 'Precio', it: 'Fascia prezzo', fr: 'Tarifs' },
  'Events': { en: 'Events', es: 'Eventos', it: 'Eventi', fr: 'Événements' },
  'Genre': { en: 'Genre', es: 'Género', it: 'Genere', fr: 'Genre' },
  'Dein VIP-Pass ist aktiv — QR-Code im Profil öffnen.': {
    en: 'Your VIP pass is active — open QR code in profile.',
    es: 'Tu pase VIP está activo — abre el QR en tu perfil.',
    it: 'Il tuo pass VIP è attivo — apri il QR nel profilo.',
    fr: 'Votre pass VIP est actif — ouvrez le QR dans le profil.',
  },
  'VIP-Pass aktiv — QR-Code vorzeigen': {
    en: 'VIP Pass active — show QR code',
    es: 'Pase VIP activo — muestra el código QR',
    it: 'Pass VIP attivo — mostra il codice QR',
    fr: 'Pass VIP actif — présentez le QR',
  },
  'Freier Eintritt & Drinks in': { en: 'Free entry & drinks at', es: 'Entrada libre y copas en', it: 'Ingresso libero e drink in', fr: 'Entrée libre & verres dans' },
  'Freier Eintritt & Welcome-Drinks in': { en: 'Free entry & welcome drinks at', es: 'Entrada libre y copas en', it: 'Ingresso libero e welcome drink in', fr: 'Entrée libre & verres offerts dans' },
  'Partner-Locations': { en: 'partner venues', es: 'locales asociados', it: 'locali partner', fr: 'lieux partenaires' },
  'Locations in': { en: 'venues in', es: 'locales en', it: 'locali a', fr: 'lieux à' },
  'Fast-Lane Einlass & Welcome-Drinks in 50+ Partner-Locations.': {
    en: 'Fast-lane entry & welcome drinks at 50+ partner venues.',
    es: 'Acceso rápido y copas de bienvenida en +50 locales.',
    it: 'Ingresso fast-lane e welcome drink in 50+ locali partner.',
    fr: 'Accès coupe-file & verres offerts dans 50+ lieux partenaires.',
  },
  'QR-Pass öffnen →': { en: 'Open QR Pass →', es: 'Abrir pase QR →', it: 'Apri Pass QR →', fr: 'Ouvrir le QR →' },
  'Einlass & Drinks': { en: 'Entry & Drinks', es: 'Entrada y copas', it: 'Ingresso & Drink', fr: 'Entrée & Verres' },
  'Sofort aktiv': { en: 'Active instantly', es: 'Activo al instante', it: 'Attivo subito', fr: 'Actif immédiatement' },
  'Monatlich kündbar · Keine Bindung': {
    en: 'Cancel monthly · No lock-in',
    es: 'Cancela cada mes · Sin permanencia',
    it: 'Disdici ogni mese · Senza vincoli',
    fr: 'Résiliable chaque mois · Sans engagement',
  },
  'Exklusive Member-Vorteile & Fast-Lane vor Ort': {
    en: 'Exclusive member perks & fast-lane at the venue',
    es: 'Ventajas exclusivas y acceso rápido en el local',
    it: 'Vantaggi esclusivi e fast-lane sul posto',
    fr: 'Avantages membres exclusifs & coupe-file sur place',
  },
  'Letzte Einlösungen': { en: 'Recent Redemptions', es: 'Canjes recientes', it: 'Ultimi riscatti', fr: 'Dernières utilisations' },
  'Unbegrenzt gültig': { en: 'Valid indefinitely', es: 'Validez ilimitada', it: 'Validità illimitata', fr: 'Validité illimitée' },

  // Venue Detail Tabbed Hub
  'Übersicht': { en: 'Overview', es: 'Resumen', it: 'Panoramica', fr: 'Aperçu' },
  'VIP Tische': { en: 'VIP Tables', es: 'Mesas VIP', it: 'Tavoli VIP', fr: 'Tables VIP' },
  'Live Crew': { en: 'Live Crew', es: 'Crew en vivo', it: 'Crew live', fr: 'Crew en direct' },
  'Direkt reservieren': { en: 'Reserve directly', es: 'Reservar ahora', it: 'Prenota subito', fr: 'Réserver' },
  'Keine kommenden Events geplant.': { en: 'No upcoming events scheduled.', es: 'No hay próximos eventos.', it: 'Nessun evento in programma.', fr: 'Aucun événement à venir.' },
  'Noch keine Bewertungen vorhanden.': { en: 'No reviews yet.', es: 'Aún no hay reseñas.', it: 'Nessuna recensione.', fr: 'Aucun avis pour le moment.' },
  'Noch niemand eingecheckt — sei der Erste!': { en: 'No one checked in yet — be the first!', es: 'Nadie ha hecho check-in — ¡sé el primero!', it: 'Nessuno ancora registrato — sii il primo!', fr: 'Personne encore enregistré — soyez le premier !' },
  'Inhalt melden': { en: 'Report content', es: 'Reportar contenido', it: 'Segnala contenuto', fr: 'Signaler le contenu' },
  'Meldung senden': { en: 'Send report', es: 'Enviar reporte', it: 'Invia segnalazione', fr: 'Envoyer le signalement' },
  'Datum & Ankunft': { en: 'Date & Arrival', es: 'Fecha y llegada', it: 'Data e arrivo', fr: 'Date & arrivée' },
  'Gästeanzahl': { en: 'Guests', es: 'Personas', it: 'Ospiti', fr: 'Personnes' },
  'Sonderwünsche (optional)': { en: 'Special requests (optional)', es: 'Peticiones especiales (opcional)', it: 'Richieste speciali (opzionale)', fr: 'Demandes spéciales (optionnel)' },
  'Wartezeit': { en: 'Wait time', es: 'Espera', it: 'Attesa', fr: 'Attente' },
  'Deals & VIP': { en: 'Deals & VIP', es: 'Ofertas y VIP', it: 'Offerte e VIP', fr: 'Offres & VIP' },
  'Happy Hour & Alliance VIP': { en: 'Happy Hour & Alliance VIP', es: 'Happy Hour y Alliance VIP', it: 'Happy Hour e Alliance VIP', fr: 'Happy Hour & Alliance VIP' },
  'Schließen': { en: 'Close', es: 'Cerrar', it: 'Chiudi', fr: 'Fermer' },
  'Saalplan': { en: 'Floorplan', es: 'Plano', it: 'Planimetria', fr: 'Plan de salle' },
  'Wählen': { en: 'Select', es: 'Elegir', it: 'Scegli', fr: 'Choisir' },
  'Tickets': { en: 'Tickets', es: 'Entradas', it: 'Biglietti', fr: 'Billets' },
  'Ticket oder Club suchen...': { en: 'Search ticket or club...', es: 'Buscar entrada o club...', it: 'Cerca biglietto o club...', fr: 'Rechercher billet ou club...' },
  'VIP-Tisch': { en: 'VIP Table', es: 'Mesa VIP', it: 'Tavolo VIP', fr: 'Table VIP' },
  'Einlass-Pass': { en: 'Entry Pass', es: 'Pase de entrada', it: 'Pass ingresso', fr: 'Pass entrée' },
  'VIP Tisch-Pass': { en: 'VIP Table Pass', es: 'Pase Mesa VIP', it: 'Pass Tavolo VIP', fr: 'Pass Table VIP' },
  'Clubify Digital Pass': { en: 'Clubify Digital Pass', es: 'Pase Digital Clubify', it: 'Pass Digitale Clubify', fr: 'Pass Numérique Clubify' },
  'Datum & Uhrzeit': { en: 'Date & Time', es: 'Fecha y hora', it: 'Data e ora', fr: 'Date & heure' },
  'Zugang': { en: 'Access', es: 'Acceso', it: 'Accesso', fr: 'Accès' },
  'Einlass': { en: 'Door QR', es: 'QR Entrada', it: 'QR Ingresso', fr: 'QR Entrée' },
  'Vollansicht': { en: 'Full view', es: 'Vista completa', it: 'Vista intera', fr: 'Plein écran' },
  'Code kopiert!': { en: 'Code copied!', es: '¡Código copiado!', it: 'Codice copiato!', fr: 'Code copié !' },
  'PDF-Ticket heruntergeladen!': { en: 'PDF ticket downloaded!', es: '¡Entrada PDF descargada!', it: 'Biglietto PDF scaricato!', fr: 'Billet PDF téléchargé !' },
  'Live vom Club & DJ': { en: 'Live from Club & DJ', es: 'En directo del Club & DJ', it: 'Live dal Club & DJ', fr: 'En direct du Club & DJ' },
  'Live-Update posten': { en: 'Post live update', es: 'Publicar actualización', it: 'Pubblica aggiornamento', fr: 'Publier une actu live' },
  'Offizielles Club-Update': { en: 'Official Club Update', es: 'Actualización oficial', it: 'Aggiornamento ufficiale', fr: 'Actu officielle du club' },
  'Live-Update veröffentlicht!': { en: 'Live update published!', es: '¡Actualización publicada!', it: 'Aggiornamento pubblicato!', fr: 'Actu live publiée !' },
  'Aktuelles Update (z. B. Mainfloor offen)': { en: 'Current update (e.g. Mainfloor open)', es: 'Novedad actual (ej. Pista principal abierta)', it: 'Aggiornamento (es. Mainfloor aperto)', fr: 'Actu en cours (ex. Mainfloor ouvert)' },
  'Aktueller DJ-Track': { en: 'Now playing DJ track', es: 'Canción actual del DJ', it: 'Brano DJ attuale', fr: 'Morceau DJ en cours' },
  'VIP Pakete': { en: 'VIP Packages', es: 'Paquetes VIP', it: 'Pacchetti VIP', fr: 'Packs VIP' },
  'Passwörter stimmen nicht überein.': { en: 'Passwords do not match.', es: 'Las contraseñas no coinciden.', it: 'Le password non coincidono.', fr: 'Les mots de passe ne correspondent pas.' },
  'Club Owner': { en: 'Club Owner', es: 'Propietario de Club', it: 'Proprietario Club', fr: 'Propriétaire de Club' },
  'Bar Owner': { en: 'Bar Owner', es: 'Propietario de Bar', it: 'Proprietario Bar', fr: 'Propriétaire de Bar' },
  'Event Manager': { en: 'Event Manager', es: 'Organizador de Eventos', it: 'Event Manager', fr: 'Organisateur d’événements' },
  'Suchen': { en: 'Search', es: 'Buscar', it: 'Cerca', fr: 'Rechercher' },
  'Ergebnisse anzeigen': { en: 'Show results', es: 'Ver resultados', it: 'Mostra risultati', fr: 'Voir les résultats' },
  'Sortieren': { en: 'Sort', es: 'Ordenar', it: 'Ordina', fr: 'Trier' },
  'Schnellfilter': { en: 'Quick filters', es: 'Filtros rápidos', it: 'Filtri rapidi', fr: 'Filtres rapides' },
  'Sofortiger QR-Code & PDF': { en: 'Instant QR code & PDF', es: 'Código QR y PDF al instante', it: 'QR code e PDF immediati', fr: 'QR code & PDF immédiats' },
  'Route': { en: 'Directions', es: 'Ruta', it: 'Percorso', fr: 'Itinéraire' },
  'Kasse & Zahlung': { en: 'Checkout & Payment', es: 'Pago y reserva', it: 'Cassa e pagamento', fr: 'Paiement' },
  'Bestellübersicht': { en: 'Order summary', es: 'Resumen del pedido', it: 'Riepilogo ordine', fr: 'Récapitulatif' },
  'Zahlungsart wählen': { en: 'Payment method', es: 'Método de pago', it: 'Metodo di pagamento', fr: 'Moyen de paiement' },
  'Kredit- oder Debitkarte': { en: 'Credit or debit card', es: 'Tarjeta de crédito o débito', it: 'Carta di credito o debito', fr: 'Carte bancaire' },
  'EPS-Überweisung': { en: 'EPS bank transfer', es: 'Transferencia EPS', it: 'Bonifico EPS', fr: 'Virement EPS' },
  'Empfehlungscode (optional)': { en: 'Referral code (optional)', es: 'Código de referido (opcional)', it: 'Codice referral (opzionale)', fr: 'Code parrain (optionnel)' },
  'inkl. 20 % USt.': { en: 'incl. 20% VAT', es: 'IVA 20% incl.', it: 'IVA 20% incl.', fr: 'TVA 20 % incl.' },
  'Zahlung wird autorisiert...': { en: 'Authorizing payment...', es: 'Autorizando pago...', it: 'Autorizzazione pagamento...', fr: 'Autorisation du paiement...' },
  'Jetzt kostenpflichtig bezahlen': { en: 'Pay now', es: 'Pagar ahora', it: 'Paga ora', fr: 'Payer maintenant' },
  'Kostenlos reservieren': { en: 'Reserve for free', es: 'Reservar gratis', it: 'Prenota gratis', fr: 'Réserver gratuitement' },
  'Ich akzeptiere die AGB & Stornobedingungen.': { en: 'I accept the Terms & Cancellation Policy.', es: 'Acepto los Términos y Política de cancelación.', it: 'Accetto Termini e condizioni.', fr: 'J’accepte les CGV et conditions d’annulation.' },
  'Test-Checkout aktiv (kein echtes Geld abgebucht)': { en: 'Demo checkout active (no real charge)', es: 'Modo demo activo (sin cobro real)', it: 'Modalità demo attiva (nessun addebito reale)', fr: 'Mode démo actif (aucun débit réel)' },
  'Pass als Bild speichern': { en: 'Save pass as image', es: 'Guardar pase como imagen', it: 'Salva pass come immagine', fr: 'Enregistrer en image' },
  'In Kalender speichern': { en: 'Add to Calendar', es: 'Añadir al calendario', it: 'Aggiungi al calendario', fr: 'Ajouter au calendrier' },
  'Pass-Bild gespeichert!': { en: 'Pass image saved!', es: '¡Imagen del pase guardada!', it: 'Immagine del pass salvata!', fr: 'Image du pass enregistrée !' },
  'Kalendereintrag (.ics) erstellt!': { en: 'Calendar invite (.ics) created!', es: '¡Evento de calendario (.ics) creado!', it: 'Evento calendario (.ics) creato!', fr: 'Événement calendrier (.ics) créé !' },
  'Weiter mit Google': { en: 'Continue with Google', es: 'Continuar con Google', it: 'Continua con Google', fr: 'Continuer avec Google' },
  'Weiter mit Apple': { en: 'Continue with Apple', es: 'Continuar con Apple', it: 'Continua con Apple', fr: 'Continuer avec Apple' },
  'oder mit E-Mail': { en: 'or with email', es: 'o con correo', it: 'o con email', fr: 'ou par e-mail' },
  'Passwort vergessen?': { en: 'Forgot password?', es: '¿Olvidaste tu contraseña?', it: 'Password dimenticata?', fr: 'Mot de passe oublié ?' },
  'Reset-Link senden': { en: 'Send reset link', es: 'Enviar enlace', it: 'Invia link', fr: 'Envoyer le lien' },
  'Zurück zum Login': { en: 'Back to sign in', es: 'Volver al acceso', it: 'Torna al login', fr: 'Retour à la connexion' },
  'Als Partner registrieren': { en: 'Register as venue partner', es: 'Registrarse como local', it: 'Registrati come partner', fr: 'Inscription partenaire' },
  'Als Partner bewerben': { en: 'Apply as partner', es: 'Solicitar como socio', it: 'Candidati come partner', fr: 'Devenir partenaire' },
  'Partner werden': { en: 'Partner', es: 'Partner', it: 'Partner', fr: 'Partenaire' },
  'Bewerbung absenden': { en: 'Submit application', es: 'Enviar solicitud', it: 'Invia candidatura', fr: 'Envoyer la demande' },
  'Bewerbung erhalten!': { en: 'Application received!', es: '¡Solicitud recibida!', it: 'Candidatura ricevuta!', fr: 'Demande reçue !' },
  'Als Gast registrieren': { en: 'Register as guest', es: 'Registrarse como invitado', it: 'Registrati come ospite', fr: 'Inscription invité' },
  'Demo-Zugänge': { en: 'Demo accounts', es: 'Cuentas demo', it: 'Account demo', fr: 'Comptes démo' },

  // Live Map Routing, Controls & Legend
  'Route anzeigen': { en: 'Show route', es: 'Ver ruta', it: 'Mostra percorso', fr: 'Voir itinéraire' },
  'Zu Fuß': { en: 'Walk', es: 'A pie', it: 'A piedi', fr: 'À pied' },
  'Auto': { en: 'Drive', es: 'Coche', it: 'Auto', fr: 'Voiture' },
  'Öffis': { en: 'Transit', es: 'Transporte', it: 'Mezzi', fr: 'Transports' },
  'Mein Standort': { en: 'My location', es: 'Mi ubicación', it: 'La mia posizione', fr: 'Ma position' },
  '3D-Ansicht': { en: '3D view', es: 'Vista 3D', it: 'Vista 3D', fr: 'Vue 3D' },
  'Entspannt': { en: 'Chill', es: 'Tranquilo', it: 'Tranquillo', fr: 'Calme' },
  'Gut besucht': { en: 'Lively', es: 'Animado', it: 'Affollato', fr: 'Animé' },
  'Voll': { en: 'Busy', es: 'Lleno', it: 'Pieno', fr: 'Complet' },
  'Stopp': { en: 'At capacity', es: 'Aforo máx.', it: 'Stop', fr: 'Fermé' },
  'Route wird berechnet...': { en: 'Calculating route...', es: 'Calculando ruta...', it: 'Calcolo percorso...', fr: 'Calcul en cours...' },
  'ab Zentrum': { en: 'from center', es: 'desde el centro', it: 'dal centro', fr: 'du centre' },
  'Beenden': { en: 'Exit', es: 'Salir', it: 'Esci', fr: 'Quitter' },
  'Ankunft': { en: 'Arrival', es: 'Llegada', it: 'Arrivo', fr: 'Arrivée' },
  'Danach': { en: 'Then', es: 'Después', it: 'Poi', fr: 'Ensuite' },
  'Ziel erreicht': { en: 'You have arrived', es: 'Has llegado a tu destino', it: 'Sei arrivato a destinazione', fr: 'Vous êtes arrivé' },
  'Geradeaus weiter': { en: 'Continue straight', es: 'Sigue recto', it: 'Prosegui dritto', fr: 'Continuez tout droit' },
  'Links abbiegen': { en: 'Turn left', es: 'Gira a la izquierda', it: 'Svolta a sinistra', fr: 'Tournez à gauche' },
  'Rechts abbiegen': { en: 'Turn right', es: 'Gira a la derecha', it: 'Svolta a destra', fr: 'Tournez à droite' },
  'Leicht links halten': { en: 'Keep slightly left', es: 'Mantente a la izquierda', it: 'Tieni la sinistra', fr: 'Serrez à gauche' },
  'Leicht rechts halten': { en: 'Keep slightly right', es: 'Mantente a la derecha', it: 'Tieni la destra', fr: 'Serrez à droite' },
  'Scharf links abbiegen': { en: 'Turn sharp left', es: 'Gira fuerte a la izquierda', it: 'Svolta secco a sinistra', fr: 'Tournez fort à gauche' },
  'Scharf rechts abbiegen': { en: 'Turn sharp right', es: 'Gira fuerte a la derecha', it: 'Svolta secco a destra', fr: 'Tournez fort à droite' },
  'Wenden': { en: 'Make a U-turn', es: 'Da la vuelta', it: 'Fai inversione a U', fr: 'Faites demi-tour' },
  'Kreisverkehr': { en: 'Enter roundabout', es: 'Entra en la rotonda', it: 'Entra nella rotonda', fr: 'Prenez le rond-point' },
  'Starten': { en: 'Start', es: 'Iniciar', it: 'Avvia', fr: 'Démarrer' },
  'Zentrieren': { en: 'Recenter', es: 'Centrar', it: 'Ricentra', fr: 'Recentrer' },
  'auf': { en: 'onto', es: 'hacia', it: 'su', fr: 'sur' },
  'Live-GPS aktiv': { en: 'Live GPS active', es: 'GPS en vivo activo', it: 'GPS live attivo', fr: 'GPS en direct actif' },
  'Sprachansagen': { en: 'Voice guidance', es: 'Indicaciones de voz', it: 'Guida vocale', fr: 'Guidage vocal' },
  'Lautstärke': { en: 'Volume', es: 'Volumen', it: 'Volume', fr: 'Volume' },
  'Vibrationen': { en: 'Vibrations', es: 'Vibraciones', it: 'Vibrazioni', fr: 'Vibrazioni' },
  'Fahrt': { en: 'Ride', es: 'Taxi', it: 'Taxi', fr: 'VTC' },
  'Taxi': { en: 'Ride', es: 'Taxi', it: 'Taxi', fr: 'Taxi' },
  'Fahrt buchen': { en: 'Book a ride', es: 'Pedir coche', it: 'Prenota corsa', fr: 'Commander' },
  'ETA teilen': { en: 'Share ETA', es: 'Compartir llegada', it: 'Condividi arrivo', fr: 'Partager ETA' },
  'Ankunftszeit kopiert!': { en: 'ETA copied to clipboard!', es: '¡Hora de llegada copiada!', it: 'Orario di arrivo copiato!', fr: 'Heure d’arrivée copiée !' },
  'Angekommen!': { en: 'You have arrived!', es: '¡Has llegado!', it: 'Sei arrivato!', fr: 'Vous êtes arrivé !' },
  'QR-Pass öffnen': { en: 'Open QR Pass', es: 'Abrir pase QR', it: 'Apri pass QR', fr: 'Ouvrir pass QR' },
  'Promo-Code kopiert!': { en: 'Promo code copied!', es: '¡Código promo copiado!', it: 'Codice promo copiato!', fr: 'Code promo copié !' },
  'Suche GPS-Signal...': { en: 'Searching for GPS signal...', es: 'Buscando señal GPS...', it: 'Ricerca segnale GPS...', fr: 'Recherche du signal GPS...' },
  'Standort nicht freigegeben': { en: 'Location access denied', es: 'Ubicación no permitida', it: 'Posizione non autorizzata', fr: 'Localisation refusée' },
  'Ab Zentrum planen': { en: 'Plan from city center', es: 'Calcular desde el centro', it: 'Calcola dal centro', fr: 'Calculer depuis le centre' },
  'Navigation starten': { en: 'Start navigation', es: 'Iniciar navegación', it: 'Avvia navigazione', fr: 'Démarrer la navigation' },
  'Schnellste': { en: 'Fastest', es: 'Más rápida', it: 'Più veloce', fr: 'La plus rapide' },
  'Alternative': { en: 'Alternative', es: 'Alternativa', it: 'Alternativa', fr: 'Alternative' },
  'Routen': { en: 'Routes', es: 'Rutas', it: 'Percorsi', fr: 'Itinéraires' },
  'Vorne einsteigen': { en: 'Board at front', es: 'Sube delante', it: 'Sali davanti', fr: 'Montez à l’avant' },
  'Mittig einsteigen': { en: 'Board in middle', es: 'Sube en el centro', it: 'Sali al centro', fr: 'Montez au milieu' },
  'Hinten einsteigen': { en: 'Board at back', es: 'Sube atrás', it: 'Sali dietro', fr: 'Montez à l’arrière' },
  'Aussteigen bei': { en: 'Get off at', es: 'Baja en', it: 'Scendi a', fr: 'Descendez à' },
  'Richtung': { en: 'Towards', es: 'Dirección', it: 'Direzione', fr: 'Direction' },
  'Bahnsteig': { en: 'Platform', es: 'Andén', it: 'Binario', fr: 'Quai' },
  'Stationen': { en: 'stops', es: 'paradas', it: 'fermate', fr: 'arrêts' },
  'Ausgang': { en: 'Exit via', es: 'Salida', it: 'Uscita', fr: 'Sortie' },
  'Nächste Abfahrten': { en: 'Next departures', es: 'Próximas salidas', it: 'Prossime partenze', fr: 'Prochains départs' },
  'Mehr Details': { en: 'More details', es: 'Más detalles', it: 'Più dettagli', fr: 'Plus de détails' },
  'Weniger': { en: 'Less', es: 'Menos', it: 'Meno', fr: 'Moins' },
};

const DYNAMIC_PREFIX_REPLACEMENTS: Array<[string, Record<Exclude<Language, 'de'>, string>]> = [
  ['Ticket bestätigt:', { en: 'Ticket confirmed:', es: 'Entrada confirmada:', it: 'Biglietto confermato:', fr: 'Billet confirmé :' }],
  ['Tischreservierung bestätigt:', { en: 'Table reservation confirmed:', es: 'Reserva confirmada:', it: 'Prenotazione confermata:', fr: 'Réservation confirmée :' }],
  ['Dein QR-Code liegt bereit.', { en: 'Your QR code is ready.', es: 'Tu código QR está listo.', it: 'Il tuo codice QR è pronto.', fr: 'Votre code QR est prêt.' }],
  ['Willkommen bei Clubify!', { en: 'Welcome to Clubify!', es: '¡Bienvenido a Clubify!', it: 'Benvenuto su Clubify!', fr: 'Bienvenue sur Clubify !' }],
];

export function localizeClubifyPhrase(text: string | null | undefined, lang: Language): string {
  const s = (text || '').trim();
  if (!s || lang === 'de') return s;
  const direct = CLUBIFY_PHRASES[s]?.[lang];
  if (direct) return direct;
  let out = s;
  for (const [deFrag, map] of DYNAMIC_PREFIX_REPLACEMENTS) {
    if (out.includes(deFrag)) {
      out = out.replace(deFrag, map[lang]);
    }
  }
  return out;
}
