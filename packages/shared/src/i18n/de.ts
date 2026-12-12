export interface Translations {
  common: {
    appName: string;
    tagline: string;
    search: string;
    loading: string;
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    back: string;
    next: string;
    submit: string;
    free: string;
    guestlist: string;
    soldOut: string;
    openNow: string;
    closed: string;
    all: string;
    details: string;
    noResults: string;
    offlineBadge: string;
    tonight: string;
    weekend: string;
    mapView: string;
    listView: string;
    promoted: string;
  };
  nav: {
    discover: string;
    events: string;
    tickets: string;
    scanner: string;
    studio: string;
    promoter: string;
    admin: string;
    profile: string;
    settings: string;
    login: string;
    register: string;
    logout: string;
  };
  auth: {
    welcomeBack: string;
    createAccount: string;
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    remember: string;
    role: string;
    roleUser: string;
    roleOrganizer: string;
    rolePromoter: string;
    passwordStrength: string;
    weak: string;
    medium: string;
    strong: string;
    noAccount: string;
    hasAccount: string;
    demoAccounts: string;
  };
  venues: {
    title: string;
    subtitle: string;
    cityPlaceholder: string;
    priceLevel: string;
    minAge: string;
    dresscode: string;
    openingHours: string;
    happyHour: string;
    about: string;
    bottlePackages: string;
    reserveTable: string;
    reviews: string;
    writeReview: string;
    yourReview: string;
    rating: string;
    upcomingEvents: string;
    location: string;
    openDirections: string;
    staffCheckinQr: string;
    createVenue: string;
    editVenue: string;
    favoritesOnly: string;
    minSpend: string;
    maxGuests: string;
  };
  events: {
    title: string;
    subtitle: string;
    createEvent: string;
    ticketCategories: string;
    selectTicket: string;
    quantity: string;
    remaining: string;
    almostSoldOut: string;
    buyNow: string;
    total: string;
    freeOnly: string;
    hot: string;
    aboutEvent: string;
    entry: string;
  };
  tickets: {
    title: string;
    subtitle: string;
    valid: string;
    scanned: string;
    pending: string;
    refunded: string;
    showAtDoor: string;
    brightMode: string;
    offlineReady: string;
    bookingConfirmed: string;
    noTickets: string;
    discoverEvents: string;
    scannedAt: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    startCamera: string;
    stopCamera: string;
    manualEntry: string;
    validateCode: string;
    validAccess: string;
    deniedAccess: string;
    recentScans: string;
  };
  organizer: {
    title: string;
    revenue: string;
    netPayout: string;
    ticketsSold: string;
    upcomingEvents: string;
    checkinRate: string;
    myVenues: string;
    revenueChart: string;
    subscriptions: string;
    manageStaff: string;
    addEvent: string;
    plansTitle: string;
    plansSubtitle: string;
    currentPlan: string;
    selectPlan: string;
    boostTitle: string;
    topList: string;
    mapHighlight: string;
    activateBoost: string;
  };
  promoter: {
    title: string;
    subtitle: string;
    yourLink: string;
    copyLink: string;
    copied: string;
    referredBookings: string;
    referredGuests: string;
    commissionEarned: string;
    recentReferrals: string;
  };
  admin: {
    title: string;
    totalBookings: string;
    paidBookings: string;
    grossRevenue: string;
    platformFee: string;
    revenueSplit: string;
    revenueSplitDesc: string;
    organizerShare: string;
    platformShare: string;
    pendingVenues: string;
    approve: string;
    reject: string;
    reviewsMod: string;
    users: string;
    auditLogs: string;
    ban: string;
    unban: string;
  };
  settings: {
    title: string;
    profile: string;
    appearance: string;
    language: string;
    darkMode: string;
    lightMode: string;
    newPassword: string;
    lastLogin: string;
  };
}

export const de: Translations = {
  common: {
    appName: 'CLUBIFY',
    tagline: 'Dein Zugang zur Nacht.',
    search: 'Clubs, Events oder Stadt suchen...',
    loading: 'Lädt...',
    save: 'Speichern',
    saved: 'Gespeichert!',
    cancel: 'Abbrechen',
    delete: 'Löschen',
    edit: 'Bearbeiten',
    create: 'Erstellen',
    back: 'Zurück',
    next: 'Weiter',
    submit: 'Absenden',
    free: 'Kostenlos',
    guestlist: 'Gästeliste',
    soldOut: 'Ausverkauft',
    openNow: 'Jetzt geöffnet',
    closed: 'Geschlossen',
    all: 'Alle',
    details: 'Details',
    noResults: 'Keine Einträge gefunden.',
    offlineBadge: 'Offline verfügbar',
    tonight: 'Heute Nacht',
    weekend: 'Wochenende',
    mapView: 'Karte',
    listView: 'Liste',
    promoted: 'Empfohlen',
  },
  nav: {
    discover: 'Clubs',
    events: 'Events',
    tickets: 'Tickets',
    scanner: 'Scanner',
    studio: 'Studio',
    promoter: 'Promoter',
    admin: 'Admin',
    profile: 'Profil',
    settings: 'Einstellungen',
    login: 'Anmelden',
    register: 'Registrieren',
    logout: 'Abmelden',
  },
  auth: {
    welcomeBack: 'Willkommen zurück',
    createAccount: 'Konto erstellen',
    name: 'Name',
    email: 'E-Mail-Adresse',
    password: 'Passwort',
    confirmPassword: 'Passwort bestätigen',
    remember: 'Angemeldet bleiben',
    role: 'Account-Typ',
    roleUser: 'Gast / Partygänger',
    roleOrganizer: 'Club / Veranstalter',
    rolePromoter: 'Promoter / Ambassador',
    passwordStrength: 'Passwortstärke',
    weak: 'Schwach',
    medium: 'Mittel',
    strong: 'Stark',
    noAccount: 'Noch kein Konto?',
    hasAccount: 'Bereits registriert?',
    demoAccounts: 'Demo-Zugänge (Passwort: password)',
  },
  venues: {
    title: 'Clubs & Locations',
    subtitle: 'Entdecke die angesagtesten Nächte, VIP-Tische und Live-Events.',
    cityPlaceholder: 'Stadt (z.B. Wien)',
    priceLevel: 'Preisniveau',
    minAge: 'Mindestalter',
    dresscode: 'Dresscode',
    openingHours: 'Öffnungszeiten',
    happyHour: 'Happy Hour',
    about: 'Über die Location',
    bottlePackages: 'VIP Tische & Bottle Packages',
    reserveTable: 'Reservieren',
    reviews: 'Bewertungen',
    writeReview: 'Bewertung schreiben',
    yourReview: 'Wie war deine Nacht hier?',
    rating: 'Sterne',
    upcomingEvents: 'Nächste Events',
    location: 'Standort',
    openDirections: 'Route öffnen',
    staffCheckinQr: 'Staff Check-in QR',
    createVenue: 'Neue Location erstellen',
    editVenue: 'Location bearbeiten',
    favoritesOnly: 'Favoriten',
    minSpend: 'Mindestkonsum',
    maxGuests: 'Max. Gäste',
  },
  events: {
    title: 'Events & Partys',
    subtitle: 'Sichere dir Early-Bird-Tickets, VIP Fast Lane oder Gästeliste.',
    createEvent: 'Event erstellen',
    ticketCategories: 'Ticket-Kategorien',
    selectTicket: 'Kategorie wählen',
    quantity: 'Anzahl',
    remaining: 'verfügbar',
    almostSoldOut: 'Fast ausverkauft!',
    buyNow: 'Jetzt sichern',
    total: 'Gesamt',
    freeOnly: 'Gästeliste / Gratis',
    hot: 'HOT',
    aboutEvent: 'Über das Event',
    entry: 'Einlass',
  },
  tickets: {
    title: 'Meine Tickets & Tische',
    subtitle: 'Alle QR-Codes funktionieren am Eingang auch komplett offline.',
    valid: 'GÜLTIG',
    scanned: 'EINGELÖST',
    pending: 'AUSSTEHEND',
    refunded: 'ERSTATTET',
    showAtDoor: 'QR-Code am Einlass vorzeigen',
    brightMode: 'Hell-Modus',
    offlineReady: 'Offline im Wallet gespeichert',
    bookingConfirmed: 'Buchung bestätigt!',
    noTickets: 'Noch keine Tickets oder Tischreservierungen.',
    discoverEvents: 'Events entdecken',
    scannedAt: 'Eingelöst am',
  },
  scanner: {
    title: 'Einlass QR-Scanner',
    subtitle: 'Kamera auf Gast-Ticket richten oder Code manuell prüfen.',
    startCamera: 'Kamera starten',
    stopCamera: 'Kamera stoppen',
    manualEntry: 'Ticket-Code manuell eingeben...',
    validateCode: 'Prüfen',
    validAccess: 'EINLASS GÜLTIG',
    deniedAccess: 'ABGELEHNT',
    recentScans: 'Letzte Scans',
  },
  organizer: {
    title: 'Organizer Studio',
    revenue: 'Brutto-Umsatz',
    netPayout: 'Deine Auszahlung',
    ticketsSold: 'Verkaufte Tickets',
    upcomingEvents: 'Anstehende Events',
    checkinRate: 'Check-in Quote',
    myVenues: 'Meine Locations',
    revenueChart: 'Umsatzverlauf (14 Tage)',
    subscriptions: 'Abos & Boosts',
    manageStaff: 'Personal',
    addEvent: '+ Event',
    plansTitle: 'Monetarisierung & Sichtbarkeit',
    plansSubtitle: 'Mehr Reichweite, Top-Platzierungen und detaillierte Analytics.',
    currentPlan: 'Aktiver Plan',
    selectPlan: 'Plan wählen',
    boostTitle: 'Sichtbarkeits-Boosts (7 Tage)',
    topList: 'Top-Liste Pin',
    mapHighlight: 'Karten-Highlight',
    activateBoost: 'Boost aktivieren',
  },
  promoter: {
    title: 'Promoter Dashboard',
    subtitle: 'Teile deinen persönlichen Link und verdiene 5 % Provision pro Buchung.',
    yourLink: 'Dein persönlicher Invite-Link',
    copyLink: 'Link kopieren',
    copied: 'Kopiert!',
    referredBookings: 'Vermittelte Buchungen',
    referredGuests: 'Gebrachte Gäste',
    commissionEarned: 'Provision verdient',
    recentReferrals: 'Letzte Vermittlungen',
  },
  admin: {
    title: 'Superadmin & Moderation',
    totalBookings: 'Buchungen gesamt',
    paidBookings: 'Bezahlt / Aktiv',
    grossRevenue: 'Gesamtumsatz',
    platformFee: 'Plattform-Fee',
    revenueSplit: 'Revenue Split',
    revenueSplitDesc: 'Anteil der Ticket- & Bottle-Umsätze für Veranstalter vs. Plattform-Fee.',
    organizerShare: 'Veranstalter',
    platformShare: 'Plattform',
    pendingVenues: 'Venue-Freigaben',
    approve: 'Freigeben',
    reject: 'Ablehnen',
    reviewsMod: 'Reviews',
    users: 'Benutzer',
    auditLogs: 'Audit-Log',
    ban: 'Sperren',
    unban: 'Entsperren',
  },
  settings: {
    title: 'Einstellungen',
    profile: 'Profil',
    appearance: 'Design',
    language: 'Sprache',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    newPassword: 'Neues Passwort (optional)',
    lastLogin: 'Letzter Login',
  },
};
