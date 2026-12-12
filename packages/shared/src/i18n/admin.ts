import type { Language } from '../types.js';

export interface AdminTranslations {
  common: {
    search: string;
    all: string;
    resetFilters: string;
    exportCsv: string;
    refresh: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    close: string;
    actions: string;
    status: string;
    date: string;
    city: string;
    type: string;
    role: string;
    details: string;
    selectRowHint: string;
    noResults: string;
    showing: string;
    of: string;
    prev: string;
    next: string;
    sortBy: string;
    newest: string;
    highestValue: string;
    nameAZ: string;
    allCities: string;
    allStatuses: string;
    allTypes: string;
    allRoles: string;
    active: string;
    pending: string;
    approved: string;
    rejected: string;
    suspended: string;
    banned: string;
    open: string;
    resolved: string;
    dismissed: string;
    paid: string;
    scanned: string;
    refunded: string;
    payoutCompleted: string;
    visible: string;
    hidden: string;
    yes: string;
    no: string;
    bulkSelected: string;
    systemSettings: string;
    adminOnly: string;
    signIn: string;
  };
  overview: {
    title: string;
    subtitle: string;
    onlineNow: string;
    totalUsers: string;
    grossRevenue: string;
    alliancePool: string;
    pendingApps: string;
    avgSession: string;
    revenueChart: string;
    revenueSplitTitle: string;
    revenueSplitHint: string;
    organizerShare: string;
    platformFee: string;
    saveSplit: string;
    recentApps: string;
    recentUsers: string;
    inspectAll: string;
    manageAll: string;
    liveMonitorBanner: string;
    liveMonitorSub: string;
    quickActions: string;
  };
  liveMonitor: {
    title: string;
    subtitle: string;
    liveNow: string;
    active24h: string;
    gpsPins: string;
    activeVenues: string;
    flashDeals: string;
    layerUsers: string;
    layerClubs: string;
    layerBars: string;
    layerPacked: string;
    tabUsers: string;
    tabVenues: string;
    tabCheckins: string;
    allRegions: string;
    openDossier: string;
    openVenue: string;
    waitTime: string;
    noWait: string;
    autoRefresh: string;
  };
  users: {
    title: string;
    subtitle: string;
    addUser: string;
    user: string;
    activity: string;
    alliance: string;
    dossier: string;
    ltv: string;
    scanRate: string;
    bookingsTables: string;
    fraudReports: string;
    tabProfile: string;
    tabActivity: string;
    tabSecurity: string;
    phone: string;
    lastLocation: string;
    editProfile: string;
    giftAlliance: string;
    cancelAlliance: string;
    banUser: string;
    unbanUser: string;
    deleteUser: string;
  };
  applications: {
    title: string;
    subtitle: string;
    applicant: string;
    venueAndCity: string;
    checklistTitle: string;
    chkIdentity: string;
    chkLocation: string;
    chkLinks: string;
    chkType: string;
    notesPlaceholder: string;
    approveLog: string;
    rejectBtn: string;
    reviewLog: string;
    contact: string;
    onlinePresence: string;
    noWebsite: string;
    reviewedBy: string;
  };
  venues: {
    title: string;
    subtitle: string;
    newVenue: string;
    clubs: string;
    bars: string;
    events: string;
    totalVenues: string;
    totalEvents: string;
    suspendedCount: string;
    alliancePartners: string;
    owner: string;
    views: string;
    languages: string;
    crowd: string;
    capacity: string;
    openPublic: string;
    editWizard: string;
    featured: string;
    bulkApprove: string;
  };
  moderation: {
    title: string;
    subtitle: string;
    tabReports: string;
    tabReviews: string;
    tabComments: string;
    openReports: string;
    hiddenReviews: string;
    totalComments: string;
    reporter: string;
    target: string;
    reason: string;
    editHistory: string;
    resolve: string;
    dismiss: string;
    show: string;
    hide: string;
    minRating: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    totalUsage: string;
    avgSession: string;
    activeUsers: string;
    pageViews: string;
    avgBasket: string;
    conversionFunnel: string;
    peakHours: string;
    osDist: string;
    deviceDist: string;
    browserDist: string;
    topCities: string;
    topUsers: string;
    topLocations: string;
    funnelViews: string;
    funnelBookings: string;
    funnelPaid: string;
    funnelScanned: string;
  };
  finance: {
    accountingTitle: string;
    accountingSubtitle: string;
    paymentsTitle: string;
    paymentsSubtitle: string;
    gross: string;
    net: string;
    vat20: string;
    platformRevenue: string;
    pendingPayouts: string;
    tabLedger: string;
    tabPayouts: string;
    invoiceNo: string;
    customer: string;
    description: string;
    csvPreview: string;
    exportBmd: string;
    markPaidOut: string;
    settled: string;
    refund: string;
    moneyFlow: string;
    partnerShare: string;
    promoterComm: string;
    stripeRef: string;
    qrToken: string;
    fullYear: string;
  };
  alliance: {
    title: string;
    subtitle: string;
    tabOverview: string;
    tabSettlements: string;
    tabConfig: string;
    settleMonth: string;
    newBenefit: string;
    activeMembers: string;
    totalMrr: string;
    venuePool: string;
    valuePerPoint: string;
    payoutProjection: string;
    payoutProtection: string;
    settlementId: string;
    period: string;
    points: string;
    settledBy: string;
    benefitLibrary: string;
    partnerTable: string;
    multiplier: string;
    assignBenefit: string;
    activeBenefits: string;
    redemptions: string;
  };
  security: {
    fraudTitle: string;
    fraudSubtitle: string;
    auditTitle: string;
    auditSubtitle: string;
    totalIncidents: string;
    duplicateScans: string;
    invalidSigs: string;
    uniqueIps: string;
    staffReporter: string;
    ipAddress: string;
    incidentInspector: string;
    dismissFalsePositive: string;
    action: string;
    actor: string;
    entity: string;
    changesDiff: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabGeneral: string;
    tabFlags: string;
    tabIntegrations: string;
    tabBroadcast: string;
    platformName: string;
    supportEmail: string;
    organizerSplitPct: string;
    alliancePoolPct: string;
    vatRatePct: string;
    flagRegistrations: string;
    flagFlashDeals: string;
    flagAutoTranslate: string;
    flagAlliance: string;
    flagMaintenance: string;
    saveSettings: string;
    broadcastTitle: string;
    broadcastSub: string;
    targetAudience: string;
    subject: string;
    message: string;
    sendBroadcast: string;
    broadcastHistory: string;
    recipients: string;
  };
  globalSearch: {
    triggerPlaceholder: string;
    modalPlaceholder: string;
    shortcutHint: string;
    modules: string;
    users: string;
    venues: string;
    events: string;
    applications: string;
    payments: string;
    noMatches: string;
    hintKeys: string;
  };
  inlineEdit: {
    quickEditBtn: string;
    fullWizardBtn: string;
    drawerTitle: string;
    drawerSub: string;
    address: string;
    dresscode: string;
    minAge: string;
    priceLevel: string;
    waitMinutes: string;
    phone: string;
    website: string;
    coverImage: string;
    description: string;
    alliancePartner: string;
    saveChanges: string;
    saving: string;
    backToAdmin: string;
  };
  promo: {
    title: string;
    promoted: string;
    notPromoted: string;
    boostNow: string;
    stopBoost: string;
    tierLabel: string;
    tierSpotlight: string;
    tierTopList: string;
    tierMap: string;
    durationLabel: string;
    days: string;
    activeUntil: string;
    promotedKpi: string;
    eventBoostLabel: string;
    eventBoostHint: string;
  };
}

export const ADMIN_TRANSLATIONS: Record<Language, AdminTranslations> = {
  de: {
    common: {
      search: 'Suchen...',
      all: 'Alle',
      resetFilters: 'Filter zurücksetzen',
      exportCsv: 'CSV Export',
      refresh: 'Aktualisieren',
      save: 'Speichern',
      cancel: 'Abbrechen',
      delete: 'Löschen',
      edit: 'Bearbeiten',
      create: 'Neu anlegen',
      close: 'Schließen',
      actions: 'Aktionen',
      status: 'Status',
      date: 'Datum',
      city: 'Stadt',
      type: 'Typ',
      role: 'Rolle',
      details: 'Details',
      selectRowHint: 'Wähle links einen Eintrag aus, um alle Details & Aktionen zu sehen.',
      noResults: 'Keine Einträge für diese Filter gefunden.',
      showing: 'Zeige',
      of: 'von',
      prev: 'Zurück',
      next: 'Weiter',
      sortBy: 'Sortieren',
      newest: 'Neueste zuerst',
      highestValue: 'Höchster Wert',
      nameAZ: 'Name A–Z',
      allCities: 'Alle Städte',
      allStatuses: 'Alle Status',
      allTypes: 'Alle Typen',
      allRoles: 'Alle Rollen',
      active: 'Aktiv',
      pending: 'Ausstehend',
      approved: 'Genehmigt',
      rejected: 'Abgelehnt',
      suspended: 'Gesperrt',
      banned: 'Gesperrt',
      open: 'Offen',
      resolved: 'Erledigt',
      dismissed: 'Verworfen',
      paid: 'Bezahlt',
      scanned: 'Gescannt',
      refunded: 'Erstattet',
      payoutCompleted: 'Ausgezahlt',
      visible: 'Sichtbar',
      hidden: 'Ausgeblendet',
      yes: 'Ja',
      no: 'Nein',
      bulkSelected: 'ausgewählt',
      systemSettings: 'System & Settings',
      adminOnly: 'Nur für Administratoren & Moderatoren zugänglich.',
      signIn: 'Anmelden',
    },
    overview: {
      title: 'Admin Command Center',
      subtitle: 'Echtzeit-Steuerung für Benutzer, Locations, Finanzen, Alliance & Sicherheit',
      onlineNow: 'Gerade Online',
      totalUsers: 'Benutzer gesamt',
      grossRevenue: 'Brutto-Umsatz',
      alliancePool: 'Alliance Pool',
      pendingApps: 'Offene Bewerbungen',
      avgSession: 'Ø Sitzung',
      revenueChart: 'Umsatz & Plattform-Fee (14 Tage)',
      revenueSplitTitle: 'Globaler Revenue Split',
      revenueSplitHint: 'Anteil des Ticket- & Bottle-Umsatzes, der direkt an Club/Bar-Betreiber geht.',
      organizerShare: 'Veranstalter',
      platformFee: 'Clubify Fee',
      saveSplit: 'Split speichern',
      recentApps: 'Neueste Bewerbungen',
      recentUsers: 'Neueste Benutzer',
      inspectAll: 'Alle prüfen →',
      manageAll: 'Alle verwalten →',
      liveMonitorBanner: 'Operations Live-Monitor',
      liveMonitorSub: 'Echtzeit-Karte mit Zoom-Clustern, Tür-Ampeln & Live-Check-ins in ganz DACH.',
      quickActions: 'Schnellzugriff',
    },
    liveMonitor: {
      title: 'Operations Live-Monitor',
      subtitle: 'Geclusterte Echtzeit-Karte für aktive Nutzer, Locations, Auslastung & Check-in-Stream',
      liveNow: 'Live (<15m)',
      active24h: 'Aktiv (24h)',
      gpsPins: 'GPS-Pins',
      activeVenues: 'Aktive Venues',
      flashDeals: 'Flash-Deals',
      layerUsers: 'Nutzer',
      layerClubs: 'Clubs',
      layerBars: 'Bars',
      layerPacked: 'Nur Voll/Stopp',
      tabUsers: 'Live Nutzer',
      tabVenues: 'Venues',
      tabCheckins: 'Check-ins',
      allRegions: 'Alle Städte',
      openDossier: 'Nutzer-Akte öffnen',
      openVenue: 'Location öffnen',
      waitTime: 'Wartezeit',
      noWait: 'Keine Wartezeit',
      autoRefresh: 'Auto-Sync 15s',
    },
    users: {
      title: 'Benutzerverwaltung',
      subtitle: 'Einheitliche Master-Detail-Ansicht für Konten, LTV, Rollen, Sperren & Alliance-Pässe',
      addUser: 'Nutzer anlegen',
      user: 'Benutzer',
      activity: 'Aktivität',
      alliance: 'Alliance',
      dossier: 'Benutzer-Inspector',
      ltv: 'Customer LTV',
      scanRate: 'Scan-Quote',
      bookingsTables: 'Buchungen / Tische',
      fraudReports: 'Betrug / Meldungen',
      tabProfile: 'Profil',
      tabActivity: 'Aktivität',
      tabSecurity: 'Sicherheit',
      phone: 'Telefon',
      lastLocation: 'Letzter Standort',
      editProfile: 'Stammdaten bearbeiten',
      giftAlliance: 'Alliance schenken',
      cancelAlliance: 'Abo beenden',
      banUser: 'Account sperren',
      unbanUser: 'Sperre aufheben',
      deleteUser: 'Endgültig löschen',
    },
    applications: {
      title: 'Partner-Bewerbungen',
      subtitle: 'Strukturierte Prüfung eingehender Club-, Bar- & Event-Anfragen mit 4-Punkte-Checkliste',
      applicant: 'Ansprechpartner',
      venueAndCity: 'Location & Stadt',
      checklistTitle: '4-Punkte Verifizierungs-Checkliste',
      chkIdentity: 'Identität verifiziert',
      chkLocation: 'Standort & Adresse plausibel',
      chkLinks: 'Website & Socials geprüft',
      chkType: 'Venue-Typ korrekt zugeordnet',
      notesPlaceholder: 'Interne Prüf-Notizen oder Ablehnungsgrund...',
      approveLog: 'Genehmigen & Protokollieren',
      rejectBtn: 'Ablehnen',
      reviewLog: 'Prüfprotokoll',
      contact: 'Kontaktdaten',
      onlinePresence: 'Online-Präsenz & Nachricht',
      noWebsite: 'Keine Website hinterlegt',
      reviewedBy: 'Geprüft von',
    },
    venues: {
      title: 'Locations & Events Setup',
      subtitle: 'Filterbare Steuerung aller Clubs, Bars & Events inkl. 5-Sprachen-Status & Inhaber-Zuweisung',
      newVenue: 'Neue Location',
      clubs: 'Clubs',
      bars: 'Bars',
      events: 'Events',
      totalVenues: 'Locations gesamt',
      totalEvents: 'Geplante Events',
      suspendedCount: 'Gesperrt / Ausstehend',
      alliancePartners: 'Alliance Partner',
      owner: 'Verantwortlicher',
      views: 'Aufrufe',
      languages: 'Sprachen',
      crowd: 'Auslastung',
      capacity: 'Kapazität',
      openPublic: 'Öffentlich ansehen',
      editWizard: 'Im Voll-Wizard bearbeiten',
      featured: 'Highlight / Featured',
      bulkApprove: 'Ausgewählte aktivieren',
    },
    moderation: {
      title: 'Moderation Center',
      subtitle: 'Zentrale Prüfung von Meldungen, Bewertungen inkl. Edit-Historie & Kommentaren',
      tabReports: 'Meldungen',
      tabReviews: 'Bewertungen',
      tabComments: 'Kommentare',
      openReports: 'Offene Meldungen',
      hiddenReviews: 'Versteckte Reviews',
      totalComments: 'Kommentare',
      reporter: 'Melder',
      target: 'Zielobjekt',
      reason: 'Grund',
      editHistory: 'Bearbeitungs-Historie',
      resolve: 'Als erledigt markieren',
      dismiss: 'Verwerfen',
      show: 'Einblenden',
      hide: 'Ausblenden',
      minRating: 'Sterne',
    },
    analytics: {
      title: 'Analytics & Nutzungs-Insights',
      subtitle: 'Conversion-Funnel, Peak-Hours-Heatmap, Städte-Traffic, Hardware & aktivste Nutzer',
      totalUsage: 'Gesamt-Nutzung',
      avgSession: 'Ø Sitzungsdauer',
      activeUsers: 'Aktive Nutzer',
      pageViews: 'Location-Aufrufe',
      avgBasket: 'Ø Warenkorb',
      conversionFunnel: 'Conversion-Funnel',
      peakHours: 'Peak-Hours Heatmap (Auslastung nach Tag & Uhrzeit)',
      osDist: 'Betriebssysteme',
      deviceDist: 'Geräte-Verteilung',
      browserDist: 'Browser / App',
      topCities: 'Top Städte nach Traffic',
      topUsers: 'Aktivste Nutzer',
      topLocations: 'Top Locations nach Aufrufen',
      funnelViews: 'Location-Aufrufe',
      funnelBookings: 'Gestartete Buchungen',
      funnelPaid: 'Bezahlte Tickets',
      funnelScanned: 'Am Eingang gescannt',
    },
    finance: {
      accountingTitle: 'Buchhaltung & Steuer-Export (AT 20% USt)',
      accountingSubtitle: 'Einzelbelege, Quartals-Filter, MwSt-Aufschlüsselung, Partner-Auszahlungen & BMD/DATEV',
      paymentsTitle: 'Zahlungen & Erstattungen',
      paymentsSubtitle: 'Alle Ticket-, Tisch- & Bottle-Transaktionen mit vollständigem Gebühren-Split',
      gross: 'Brutto',
      net: 'Netto',
      vat20: 'USt (20%)',
      platformRevenue: 'Plattform-Einnahmen',
      pendingPayouts: 'Offene Auszahlungen',
      tabLedger: 'Einzelbelege',
      tabPayouts: 'Partner-Auszahlungen',
      invoiceNo: 'Beleg-Nr.',
      customer: 'Kunde',
      description: 'Beschreibung',
      csvPreview: 'CSV-Vorschau',
      exportBmd: 'BMD/DATEV CSV',
      markPaidOut: 'Als ausgezahlt markieren',
      settled: 'Ausgeglichen',
      refund: 'Erstatten',
      moneyFlow: 'Geldfluss & Aufteilung',
      partnerShare: 'Partner-Anteil',
      promoterComm: 'Promoter-Provision',
      stripeRef: 'Stripe-Referenz',
      qrToken: 'QR-Token',
      fullYear: 'Gesamtes Jahr',
    },
    alliance: {
      title: 'Clubify Alliance 80/20 Command Suite',
      subtitle: 'Live-Pool, archivierte Monatsabrechnungen, Partner-Multiplikatoren & Benefit-Library',
      tabOverview: 'Übersicht & Pool',
      tabSettlements: 'Monatsabrechnungen',
      tabConfig: 'Partner & Benefits',
      settleMonth: 'Monat abschließen',
      newBenefit: 'Neuer Benefit-Typ',
      activeMembers: 'Aktive Mitglieder',
      totalMrr: 'MRR gesamt (100%)',
      venuePool: 'Venue-Pool',
      valuePerPoint: 'Wert pro Punkt',
      payoutProjection: 'Live Auszahlungsprognose pro Partner',
      payoutProtection: 'Auszahlungsschutz aktiv ✓',
      settlementId: 'Abrechnungs-ID',
      period: 'Periode',
      points: 'Punkte',
      settledBy: 'Abgeschlossen von',
      benefitLibrary: 'Globale Benefit-Library',
      partnerTable: 'Partner-Locations',
      multiplier: 'Multiplikator',
      assignBenefit: 'Benefit hinzufügen',
      activeBenefits: 'Aktive Benefits',
      redemptions: 'Einlösungen',
    },
    security: {
      fraudTitle: 'Betrug & Doppel-Scan Monitor',
      fraudSubtitle: 'Echtzeit-Protokoll verdächtiger QR-Scans, IP-Analyse & Vorfall-Inspector',
      auditTitle: 'System Audit-Log',
      auditSubtitle: 'Lückenlose Nachvollziehbarkeit aller Admin-, Finanz- & Systemänderungen inkl. JSON-Diff',
      totalIncidents: 'Vorfälle gesamt',
      duplicateScans: 'Doppel-Scans',
      invalidSigs: 'Ungültige Signaturen',
      uniqueIps: 'Eindeutige IPs',
      staffReporter: 'Gemeldet von',
      ipAddress: 'IP-Adresse',
      incidentInspector: 'Vorfall-Inspector',
      dismissFalsePositive: 'Als geprüft markieren',
      action: 'Aktion',
      actor: 'Akteur',
      entity: 'Objekt',
      changesDiff: 'Änderungen / Payload',
    },
    settings: {
      title: 'System & Plattform-Einstellungen',
      subtitle: 'Gebühren-Parameter, Feature-Flags, Infrastruktur-Health & Push-Broadcasts',
      tabGeneral: 'Allgemein & Gebühren',
      tabFlags: 'Feature-Flags',
      tabIntegrations: 'Integrationen & Health',
      tabBroadcast: 'Broadcasts & Historie',
      platformName: 'Plattform-Name',
      supportEmail: 'Support E-Mail',
      organizerSplitPct: 'Veranstalter Split (%)',
      alliancePoolPct: 'Alliance Pool (%)',
      vatRatePct: 'USt-Satz (%)',
      flagRegistrations: 'Neue Benutzer-Registrierungen offen',
      flagFlashDeals: 'Last-Minute Flash-Deals & Geo-Push aktiv',
      flagAutoTranslate: '5-Sprachen Auto-Übersetzung aktiv',
      flagAlliance: 'Clubify Alliance Mitgliedschaften aktiv',
      flagMaintenance: 'Wartungsmodus (nur Admins)',
      saveSettings: 'Einstellungen speichern',
      broadcastTitle: 'Globaler Push-Broadcast',
      broadcastSub: 'Sende sofortige In-App-Benachrichtigungen an alle Nutzer oder einzelne Rollen.',
      targetAudience: 'Zielgruppe',
      subject: 'Titel',
      message: 'Nachricht',
      sendBroadcast: 'Broadcast jetzt senden',
      broadcastHistory: 'Gesendete Broadcasts',
      recipients: 'Empfänger',
    },
    globalSearch: {
      triggerPlaceholder: 'Nutzer, Venues, Events oder Module suchen...',
      modalPlaceholder: 'Suche nach Nutzern, Clubs, Bars, Events, Bewerbungen, Zahlungen oder Modulen...',
      shortcutHint: 'Strg+K',
      modules: 'Admin Module',
      users: 'Benutzer',
      venues: 'Clubs & Bars',
      events: 'Events',
      applications: 'Bewerbungen',
      payments: 'Zahlungen',
      noMatches: 'Keine Treffer gefunden.',
      hintKeys: '↑↓ Navigieren · Enter Öffnen · Esc Schließen',
    },
    inlineEdit: {
      quickEditBtn: 'Schnell bearbeiten (Inline)',
      fullWizardBtn: 'Voll-Wizard (Fotos, VIP, Zeiten)',
      drawerTitle: 'Location bearbeiten',
      drawerSub: 'Direkt im Admin speichern — ohne die Seite zu verlassen',
      address: 'Adresse',
      dresscode: 'Dresscode',
      minAge: 'Mindestalter',
      priceLevel: 'Preislevel',
      waitMinutes: 'Wartezeit (Min.)',
      phone: 'Telefon',
      website: 'Website',
      coverImage: 'Cover-Bild URL',
      description: 'Beschreibung (5 Sprachen)',
      alliancePartner: 'Clubify Alliance Partner',
      saveChanges: 'Änderungen speichern',
      saving: 'Speichere...',
      backToAdmin: 'Zurück',
    },
    promo: {
      title: 'Promotion & Sponsored Boost',
      promoted: 'Promoted',
      notPromoted: 'Standard',
      boostNow: 'Jetzt promoten / Boost aktivieren',
      stopBoost: 'Promotion beenden',
      tierLabel: 'Boost-Paket',
      tierSpotlight: 'Spotlight (Top-Banner + Liste + Karte)',
      tierTopList: 'Top-Platzierung (Empfohlen-Badge)',
      tierMap: 'Karten-Highlight (Pulsierender Pin)',
      durationLabel: 'Laufzeit',
      days: 'Tage',
      activeUntil: 'Aktiv bis',
      promotedKpi: 'Promoted Boosts',
      eventBoostLabel: 'Event promoten (Sponsored / Top-Pick)',
      eventBoostHint: 'Erscheint ganz oben in der Events-Timeline & im Entdecken-Spotlight',
    },
  },
  en: {
    common: {
      search: 'Search...',
      all: 'All',
      resetFilters: 'Reset Filters',
      exportCsv: 'CSV Export',
      refresh: 'Refresh',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      create: 'Create New',
      close: 'Close',
      actions: 'Actions',
      status: 'Status',
      date: 'Date',
      city: 'City',
      type: 'Type',
      role: 'Role',
      details: 'Details',
      selectRowHint: 'Select a row on the left to inspect all details and quick actions.',
      noResults: 'No records match your current filters.',
      showing: 'Showing',
      of: 'of',
      prev: 'Prev',
      next: 'Next',
      sortBy: 'Sort by',
      newest: 'Newest first',
      highestValue: 'Highest value',
      nameAZ: 'Name A–Z',
      allCities: 'All Cities',
      allStatuses: 'All Statuses',
      allTypes: 'All Types',
      allRoles: 'All Roles',
      active: 'Active',
      pending: 'Pending',
      approved: 'Approved',
      rejected: 'Rejected',
      suspended: 'Suspended',
      banned: 'Banned',
      open: 'Open',
      resolved: 'Resolved',
      dismissed: 'Dismissed',
      paid: 'Paid',
      scanned: 'Scanned',
      refunded: 'Refunded',
      payoutCompleted: 'Paid Out',
      visible: 'Visible',
      hidden: 'Hidden',
      yes: 'Yes',
      no: 'No',
      bulkSelected: 'selected',
      systemSettings: 'System & Settings',
      adminOnly: 'Accessible to administrators and moderators only.',
      signIn: 'Sign In',
    },
    overview: {
      title: 'Admin Command Center',
      subtitle: 'Real-time operations for users, venues, finance, Alliance & security',
      onlineNow: 'Online Now',
      totalUsers: 'Total Users',
      grossRevenue: 'Gross Revenue',
      alliancePool: 'Alliance Pool',
      pendingApps: 'Pending Apps',
      avgSession: 'Avg Session',
      revenueChart: 'Revenue & Platform Fee (14 Days)',
      revenueSplitTitle: 'Global Revenue Split',
      revenueSplitHint: 'Share of ticket & bottle revenue paid out directly to club/bar operators.',
      organizerShare: 'Operator',
      platformFee: 'Clubify Fee',
      saveSplit: 'Save Split',
      recentApps: 'Latest Applications',
      recentUsers: 'Newest Users',
      inspectAll: 'Review all →',
      manageAll: 'Manage all →',
      liveMonitorBanner: 'Operations Live Monitor',
      liveMonitorSub: 'Clustered live map with active users, door crowd meters & check-ins across DACH.',
      quickActions: 'Quick Actions',
    },
    liveMonitor: {
      title: 'Operations Live Monitor',
      subtitle: 'Clustered real-time map for active users, venues, crowd levels & check-in stream',
      liveNow: 'Live (<15m)',
      active24h: 'Active (24h)',
      gpsPins: 'GPS Pins',
      activeVenues: 'Active Venues',
      flashDeals: 'Flash Deals',
      layerUsers: 'Users',
      layerClubs: 'Clubs',
      layerBars: 'Bars',
      layerPacked: 'Packed/Full Only',
      tabUsers: 'Live Users',
      tabVenues: 'Venues',
      tabCheckins: 'Check-ins',
      allRegions: 'All Cities',
      openDossier: 'Open User Dossier',
      openVenue: 'Open Venue',
      waitTime: 'Wait Time',
      noWait: 'No wait',
      autoRefresh: 'Auto-Sync 15s',
    },
    users: {
      title: 'User Management',
      subtitle: 'Unified master-detail view for accounts, LTV, roles, bans & Alliance passes',
      addUser: 'Add User',
      user: 'User',
      activity: 'Activity',
      alliance: 'Alliance',
      dossier: 'User Inspector',
      ltv: 'Customer LTV',
      scanRate: 'Scan Rate',
      bookingsTables: 'Bookings / Tables',
      fraudReports: 'Fraud / Reports',
      tabProfile: 'Profile',
      tabActivity: 'Activity',
      tabSecurity: 'Security',
      phone: 'Phone',
      lastLocation: 'Last Location',
      editProfile: 'Edit Account',
      giftAlliance: 'Gift Alliance',
      cancelAlliance: 'Cancel Pass',
      banUser: 'Ban Account',
      unbanUser: 'Unban Account',
      deleteUser: 'Delete Permanently',
    },
    applications: {
      title: 'Partner Applications',
      subtitle: 'Structured verification of incoming club, bar & event organizer requests with 4-point checklist',
      applicant: 'Contact',
      venueAndCity: 'Venue & City',
      checklistTitle: '4-Point Verification Checklist',
      chkIdentity: 'Identity verified',
      chkLocation: 'Location & address plausible',
      chkLinks: 'Website & socials checked',
      chkType: 'Venue type accurate',
      notesPlaceholder: 'Internal verification notes or rejection reason...',
      approveLog: 'Approve & Log',
      rejectBtn: 'Reject',
      reviewLog: 'Verification Log',
      contact: 'Contact Details',
      onlinePresence: 'Online Presence & Message',
      noWebsite: 'No website provided',
      reviewedBy: 'Reviewed by',
    },
    venues: {
      title: 'Venues & Events Setup',
      subtitle: 'Filterable directory of all clubs, bars & events with 5-language status & owner assignment',
      newVenue: 'New Venue',
      clubs: 'Clubs',
      bars: 'Bars',
      events: 'Events',
      totalVenues: 'Total Venues',
      totalEvents: 'Scheduled Events',
      suspendedCount: 'Suspended / Pending',
      alliancePartners: 'Alliance Partners',
      owner: 'Owner',
      views: 'Views',
      languages: 'Languages',
      crowd: 'Crowd',
      capacity: 'Capacity',
      openPublic: 'View Public Page',
      editWizard: 'Edit in Full Wizard',
      featured: 'Featured Highlight',
      bulkApprove: 'Activate Selected',
    },
    moderation: {
      title: 'Moderation Center',
      subtitle: 'Unified queue for user reports, reviews with edit history & comments',
      tabReports: 'Reports',
      tabReviews: 'Reviews',
      tabComments: 'Comments',
      openReports: 'Open Reports',
      hiddenReviews: 'Hidden Reviews',
      totalComments: 'Comments',
      reporter: 'Reporter',
      target: 'Target',
      reason: 'Reason',
      editHistory: 'Edit History',
      resolve: 'Mark Resolved',
      dismiss: 'Dismiss',
      show: 'Show',
      hide: 'Hide',
      minRating: 'Stars',
    },
    analytics: {
      title: 'Analytics & Usage Insights',
      subtitle: 'Conversion funnel, peak-hours heatmap, city traffic, hardware & most active users',
      totalUsage: 'Total Usage',
      avgSession: 'Avg Session',
      activeUsers: 'Active Users',
      pageViews: 'Venue Page Views',
      avgBasket: 'Avg Order Value',
      conversionFunnel: 'Conversion Funnel',
      peakHours: 'Peak-Hours Heatmap (Activity by Day & Hour)',
      osDist: 'Operating Systems',
      deviceDist: 'Device Breakdown',
      browserDist: 'Browsers / App',
      topCities: 'Top Cities by Traffic',
      topUsers: 'Most Active Users',
      topLocations: 'Top Venues by Views',
      funnelViews: 'Venue Views',
      funnelBookings: 'Bookings Started',
      funnelPaid: 'Paid Tickets',
      funnelScanned: 'Scanned at Door',
    },
    finance: {
      accountingTitle: 'Accounting & Tax Export (AT 20% VAT)',
      accountingSubtitle: 'Receipts ledger, quarterly filters, VAT breakdown, partner payouts & BMD/DATEV export',
      paymentsTitle: 'Payments & Refunds',
      paymentsSubtitle: 'All ticket, table & bottle transactions with full revenue split breakdown',
      gross: 'Gross',
      net: 'Net',
      vat20: 'VAT (20%)',
      platformRevenue: 'Platform Revenue',
      pendingPayouts: 'Pending Payouts',
      tabLedger: 'Receipts Ledger',
      tabPayouts: 'Partner Payouts',
      invoiceNo: 'Invoice #',
      customer: 'Customer',
      description: 'Description',
      csvPreview: 'CSV Preview',
      exportBmd: 'BMD/DATEV CSV',
      markPaidOut: 'Mark Paid Out',
      settled: 'Settled',
      refund: 'Refund',
      moneyFlow: 'Money Flow & Split',
      partnerShare: 'Partner Share',
      promoterComm: 'Promoter Commission',
      stripeRef: 'Stripe Reference',
      qrToken: 'QR Token',
      fullYear: 'Full Year',
    },
    alliance: {
      title: 'Clubify Alliance 80/20 Command Suite',
      subtitle: 'Live pool, archived monthly settlements, partner multipliers & benefit library',
      tabOverview: 'Overview & Pool',
      tabSettlements: 'Settlements',
      tabConfig: 'Partners & Benefits',
      settleMonth: 'Finalize Month',
      newBenefit: 'New Benefit Type',
      activeMembers: 'Active Members',
      totalMrr: 'Total MRR (100%)',
      venuePool: 'Venue Pool',
      valuePerPoint: 'Value per Point',
      payoutProjection: 'Live Partner Payout Projection',
      payoutProtection: 'Payout protection active ✓',
      settlementId: 'Settlement ID',
      period: 'Period',
      points: 'Points',
      settledBy: 'Finalized by',
      benefitLibrary: 'Global Benefit Library',
      partnerTable: 'Partner Venues',
      multiplier: 'Multiplier',
      assignBenefit: 'Add Benefit',
      activeBenefits: 'Active Benefits',
      redemptions: 'Redemptions',
    },
    security: {
      fraudTitle: 'Fraud & Double-Scan Monitor',
      fraudSubtitle: 'Real-time log of suspicious QR scans, IP diagnostics & incident inspector',
      auditTitle: 'System Audit Log',
      auditSubtitle: 'Complete traceability of all admin, financial & system changes with JSON diff',
      totalIncidents: 'Total Incidents',
      duplicateScans: 'Duplicate Scans',
      invalidSigs: 'Invalid Signatures',
      uniqueIps: 'Unique IPs',
      staffReporter: 'Reported by',
      ipAddress: 'IP Address',
      incidentInspector: 'Incident Inspector',
      dismissFalsePositive: 'Mark Reviewed',
      action: 'Action',
      actor: 'Actor',
      entity: 'Entity',
      changesDiff: 'Changes / Payload',
    },
    settings: {
      title: 'System & Platform Settings',
      subtitle: 'Fee parameters, feature flags, infrastructure health & push broadcasts',
      tabGeneral: 'General & Fees',
      tabFlags: 'Feature Flags',
      tabIntegrations: 'Integrations & Health',
      tabBroadcast: 'Broadcasts & History',
      platformName: 'Platform Name',
      supportEmail: 'Support Email',
      organizerSplitPct: 'Operator Split (%)',
      alliancePoolPct: 'Alliance Pool (%)',
      vatRatePct: 'VAT Rate (%)',
      flagRegistrations: 'New user registrations open',
      flagFlashDeals: 'Last-minute Flash-Deals & Geo-Push enabled',
      flagAutoTranslate: '5-Language Auto-Translate enabled',
      flagAlliance: 'Clubify Alliance memberships enabled',
      flagMaintenance: 'Maintenance mode (Admins only)',
      saveSettings: 'Save Settings',
      broadcastTitle: 'Global Push Broadcast',
      broadcastSub: 'Deliver instant in-app notifications to all users or specific roles.',
      targetAudience: 'Target Audience',
      subject: 'Title',
      message: 'Message',
      sendBroadcast: 'Send Broadcast Now',
      broadcastHistory: 'Sent Broadcasts',
      recipients: 'Recipients',
    },
    globalSearch: {
      triggerPlaceholder: 'Search users, venues, events or modules...',
      modalPlaceholder: 'Search users, clubs, bars, events, applications, payments or modules...',
      shortcutHint: 'Ctrl+K',
      modules: 'Admin Modules',
      users: 'Users',
      venues: 'Clubs & Bars',
      events: 'Events',
      applications: 'Applications',
      payments: 'Payments',
      noMatches: 'No matching results found.',
      hintKeys: '↑↓ Navigate · Enter Open · Esc Close',
    },
    inlineEdit: {
      quickEditBtn: 'Quick Edit (Inline)',
      fullWizardBtn: 'Full Wizard (Photos, VIP, Hours)',
      drawerTitle: 'Edit Venue',
      drawerSub: 'Save directly inside Admin without leaving the page',
      address: 'Address',
      dresscode: 'Dress Code',
      minAge: 'Min Age',
      priceLevel: 'Price Level',
      waitMinutes: 'Wait Time (min)',
      phone: 'Phone',
      website: 'Website',
      coverImage: 'Cover Image URL',
      description: 'Description (5 Languages)',
      alliancePartner: 'Clubify Alliance Partner',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      backToAdmin: 'Back',
    },
    promo: {
      title: 'Promotion & Sponsored Boost',
      promoted: 'Promoted',
      notPromoted: 'Standard',
      boostNow: 'Activate Promotion Boost',
      stopBoost: 'Stop Promotion',
      tierLabel: 'Boost Package',
      tierSpotlight: 'Spotlight (Hero + Top List + Map)',
      tierTopList: 'Top Listing (Promoted Badge)',
      tierMap: 'Map Highlight (Featured Pin)',
      durationLabel: 'Duration',
      days: 'Days',
      activeUntil: 'Active until',
      promotedKpi: 'Promoted Boosts',
      eventBoostLabel: 'Promote Event (Sponsored / Top Pick)',
      eventBoostHint: 'Appears at the top of the Events Timeline & Discover Spotlight',
    },
  },
  es: {
    common: {
      search: 'Buscar...',
      all: 'Todos',
      resetFilters: 'Restablecer filtros',
      exportCsv: 'Exportar CSV',
      refresh: 'Actualizar',
      save: 'Guardar',
      cancel: 'Cancelar',
      delete: 'Eliminar',
      edit: 'Editar',
      create: 'Crear nuevo',
      close: 'Cerrar',
      actions: 'Acciones',
      status: 'Estado',
      date: 'Fecha',
      city: 'Ciudad',
      type: 'Tipo',
      role: 'Rol',
      details: 'Detalles',
      selectRowHint: 'Selecciona una fila a la izquierda para ver todos los detalles y acciones.',
      noResults: 'No se encontraron registros con estos filtros.',
      showing: 'Mostrando',
      of: 'de',
      prev: 'Anterior',
      next: 'Siguiente',
      sortBy: 'Ordenar',
      newest: 'Más recientes',
      highestValue: 'Mayor valor',
      nameAZ: 'Nombre A–Z',
      allCities: 'Todas las ciudades',
      allStatuses: 'Todos los estados',
      allTypes: 'Todos los tipos',
      allRoles: 'Todos los roles',
      active: 'Activo',
      pending: 'Pendiente',
      approved: 'Aprobado',
      rejected: 'Rechazado',
      suspended: 'Suspendido',
      banned: 'Bloqueado',
      open: 'Abierto',
      resolved: 'Resuelto',
      dismissed: 'Descartado',
      paid: 'Pagado',
      scanned: 'Escaneado',
      refunded: 'Reembolsado',
      payoutCompleted: 'Liquidado',
      visible: 'Visible',
      hidden: 'Oculto',
      yes: 'Sí',
      no: 'No',
      bulkSelected: 'seleccionados',
      systemSettings: 'Sistema y Ajustes',
      adminOnly: 'Solo accesible para administradores y moderadores.',
      signIn: 'Iniciar sesión',
    },
    overview: {
      title: 'Centro de Control Admin',
      subtitle: 'Operaciones en tiempo real para usuarios, locales, finanzas, Alliance y seguridad',
      onlineNow: 'En línea ahora',
      totalUsers: 'Usuarios totales',
      grossRevenue: 'Ingresos brutos',
      alliancePool: 'Fondo Alliance',
      pendingApps: 'Solicitudes pendientes',
      avgSession: 'Sesión media',
      revenueChart: 'Ingresos y comisión (14 días)',
      revenueSplitTitle: 'Reparto de ingresos global',
      revenueSplitHint: 'Porcentaje de ingresos pagado directamente a clubes y bares.',
      organizerShare: 'Operador',
      platformFee: 'Comisión Clubify',
      saveSplit: 'Guardar reparto',
      recentApps: 'Últimas solicitudes',
      recentUsers: 'Nuevos usuarios',
      inspectAll: 'Revisar todas →',
      manageAll: 'Gestionar todos →',
      liveMonitorBanner: 'Monitor en Vivo',
      liveMonitorSub: 'Mapa agrupado en vivo con usuarios activos, aforo y check-ins en DACH.',
      quickActions: 'Accesos rápidos',
    },
    liveMonitor: {
      title: 'Monitor de Operaciones en Vivo',
      subtitle: 'Mapa agrupado en tiempo real de usuarios activos, locales, aforo y check-ins',
      liveNow: 'En vivo (<15m)',
      active24h: 'Activos (24h)',
      gpsPins: 'Pines GPS',
      activeVenues: 'Locales activos',
      flashDeals: 'Flash-Deals',
      layerUsers: 'Usuarios',
      layerClubs: 'Clubes',
      layerBars: 'Bares',
      layerPacked: 'Solo llenos',
      tabUsers: 'Usuarios',
      tabVenues: 'Locales',
      tabCheckins: 'Check-ins',
      allRegions: 'Todas las ciudades',
      openDossier: 'Abrir expediente',
      openVenue: 'Abrir local',
      waitTime: 'Espera',
      noWait: 'Sin espera',
      autoRefresh: 'Auto-Sync 15s',
    },
    users: {
      title: 'Gestión de Usuarios',
      subtitle: 'Vista unificada de cuentas, LTV, roles, bloqueos y pases Alliance',
      addUser: 'Añadir usuario',
      user: 'Usuario',
      activity: 'Actividad',
      alliance: 'Alliance',
      dossier: 'Inspector de Usuario',
      ltv: 'LTV Cliente',
      scanRate: 'Tasa de escaneo',
      bookingsTables: 'Reservas / Mesas',
      fraudReports: 'Fraude / Reportes',
      tabProfile: 'Perfil',
      tabActivity: 'Actividad',
      tabSecurity: 'Seguridad',
      phone: 'Teléfono',
      lastLocation: 'Última ubicación',
      editProfile: 'Editar datos',
      giftAlliance: 'Regalar Alliance',
      cancelAlliance: 'Cancelar pase',
      banUser: 'Bloquear cuenta',
      unbanUser: 'Desbloquear',
      deleteUser: 'Eliminar permanentemente',
    },
    applications: {
      title: 'Solicitudes de Socios',
      subtitle: 'Verificación estructurada de clubes, bares y promotores con lista de 4 puntos',
      applicant: 'Contacto',
      venueAndCity: 'Local y Ciudad',
      checklistTitle: 'Lista de verificación (4 puntos)',
      chkIdentity: 'Identidad verificada',
      chkLocation: 'Ubicación verificada',
      chkLinks: 'Web y redes revisadas',
      chkType: 'Tipo de local correcto',
      notesPlaceholder: 'Notas internas o motivo de rechazo...',
      approveLog: 'Aprobar y registrar',
      rejectBtn: 'Rechazar',
      reviewLog: 'Registro de revisión',
      contact: 'Datos de contacto',
      onlinePresence: 'Presencia online y mensaje',
      noWebsite: 'Sin sitio web',
      reviewedBy: 'Revisado por',
    },
    venues: {
      title: 'Locales y Eventos',
      subtitle: 'Control completo de clubes, bares y eventos con estado de 5 idiomas y propietarios',
      newVenue: 'Nuevo local',
      clubs: 'Clubes',
      bars: 'Bares',
      events: 'Eventos',
      totalVenues: 'Locales totales',
      totalEvents: 'Eventos programados',
      suspendedCount: 'Suspendidos / Pend.',
      alliancePartners: 'Socios Alliance',
      owner: 'Propietario',
      views: 'Vistas',
      languages: 'Idiomas',
      crowd: 'Aforo',
      capacity: 'Capacidad',
      openPublic: 'Ver página pública',
      editWizard: 'Editar completo',
      featured: 'Destacado',
      bulkApprove: 'Activar seleccionados',
    },
    moderation: {
      title: 'Centro de Moderación',
      subtitle: 'Cola unificada de reportes, reseñas con historial de cambios y comentarios',
      tabReports: 'Reportes',
      tabReviews: 'Reseñas',
      tabComments: 'Comentarios',
      openReports: 'Reportes abiertos',
      hiddenReviews: 'Reseñas ocultas',
      totalComments: 'Comentarios',
      reporter: 'Reportado por',
      target: 'Objetivo',
      reason: 'Motivo',
      editHistory: 'Historial de edición',
      resolve: 'Marcar resuelto',
      dismiss: 'Descartar',
      show: 'Mostrar',
      hide: 'Ocultar',
      minRating: 'Estrellas',
    },
    analytics: {
      title: 'Analítica e Insights',
      subtitle: 'Embudo de conversión, mapa de horas punta, tráfico por ciudad y usuarios activos',
      totalUsage: 'Uso total',
      avgSession: 'Sesión media',
      activeUsers: 'Usuarios activos',
      pageViews: 'Vistas de locales',
      avgBasket: 'Ticket medio',
      conversionFunnel: 'Embudo de conversión',
      peakHours: 'Mapa de horas punta (Actividad por día y hora)',
      osDist: 'Sistemas operativos',
      deviceDist: 'Dispositivos',
      browserDist: 'Navegadores / App',
      topCities: 'Ciudades principales',
      topUsers: 'Usuarios más activos',
      topLocations: 'Locales más vistos',
      funnelViews: 'Vistas de local',
      funnelBookings: 'Reservas iniciadas',
      funnelPaid: 'Entradas pagadas',
      funnelScanned: 'Escaneadas en puerta',
    },
    finance: {
      accountingTitle: 'Contabilidad y Exportación Fiscal (20% IVA)',
      accountingSubtitle: 'Libro de facturas, filtros trimestrales, desglose IVA y liquidaciones',
      paymentsTitle: 'Pagos y Reembolsos',
      paymentsSubtitle: 'Todas las transacciones con desglose completo de comisiones',
      gross: 'Bruto',
      net: 'Neto',
      vat20: 'IVA (20%)',
      platformRevenue: 'Ingresos plataforma',
      pendingPayouts: 'Pagos pendientes',
      tabLedger: 'Facturas',
      tabPayouts: 'Liquidaciones',
      invoiceNo: 'Factura #',
      customer: 'Cliente',
      description: 'Descripción',
      csvPreview: 'Vista CSV',
      exportBmd: 'BMD/DATEV CSV',
      markPaidOut: 'Marcar pagado',
      settled: 'Liquidado',
      refund: 'Reembolsar',
      moneyFlow: 'Flujo de dinero y reparto',
      partnerShare: 'Parte del socio',
      promoterComm: 'Comisión promotor',
      stripeRef: 'Referencia Stripe',
      qrToken: 'Token QR',
      fullYear: 'Todo el año',
    },
    alliance: {
      title: 'Clubify Alliance 80/20 Suite',
      subtitle: 'Fondo en vivo, liquidaciones mensuales, multiplicadores y biblioteca de beneficios',
      tabOverview: 'Resumen y Fondo',
      tabSettlements: 'Liquidaciones',
      tabConfig: 'Socios y Beneficios',
      settleMonth: 'Cerrar mes',
      newBenefit: 'Nuevo beneficio',
      activeMembers: 'Miembros activos',
      totalMrr: 'MRR total (100%)',
      venuePool: 'Fondo socios',
      valuePerPoint: 'Valor por punto',
      payoutProjection: 'Proyección de pago por socio',
      payoutProtection: 'Protección de pago activa ✓',
      settlementId: 'ID Liquidación',
      period: 'Período',
      points: 'Puntos',
      settledBy: 'Cerrado por',
      benefitLibrary: 'Biblioteca de beneficios',
      partnerTable: 'Locales socios',
      multiplier: 'Multiplicador',
      assignBenefit: 'Añadir beneficio',
      activeBenefits: 'Beneficios activos',
      redemptions: 'Canjes',
    },
    security: {
      fraudTitle: 'Monitor de Fraude y Doble Escaneo',
      fraudSubtitle: 'Registro en tiempo real de escaneos QR sospechosos e inspector de incidentes',
      auditTitle: 'Registro de Auditoría',
      auditSubtitle: 'Trazabilidad completa de cambios de administración y sistema con JSON',
      totalIncidents: 'Incidentes totales',
      duplicateScans: 'Escaneos duplicados',
      invalidSigs: 'Firmas inválidas',
      uniqueIps: 'IPs únicas',
      staffReporter: 'Reportado por',
      ipAddress: 'Dirección IP',
      incidentInspector: 'Inspector de incidente',
      dismissFalsePositive: 'Marcar revisado',
      action: 'Acción',
      actor: 'Actor',
      entity: 'Entidad',
      changesDiff: 'Cambios / Datos',
    },
    settings: {
      title: 'Sistema y Configuración',
      subtitle: 'Parámetros de comisiones, flags de funciones, integraciones y avisos globales',
      tabGeneral: 'General y Tarifas',
      tabFlags: 'Feature Flags',
      tabIntegrations: 'Integraciones',
      tabBroadcast: 'Avisos e Historial',
      platformName: 'Nombre de plataforma',
      supportEmail: 'Email de soporte',
      organizerSplitPct: 'Reparto operador (%)',
      alliancePoolPct: 'Fondo Alliance (%)',
      vatRatePct: 'Tipo de IVA (%)',
      flagRegistrations: 'Registros de nuevos usuarios abiertos',
      flagFlashDeals: 'Flash-Deals y Geo-Push activos',
      flagAutoTranslate: 'Traducción automática en 5 idiomas activa',
      flagAlliance: 'Membresías Clubify Alliance activas',
      flagMaintenance: 'Modo mantenimiento (solo admins)',
      saveSettings: 'Guardar ajustes',
      broadcastTitle: 'Aviso Push Global',
      broadcastSub: 'Envía notificaciones instantáneas a todos los usuarios o por rol.',
      targetAudience: 'Destinatarios',
      subject: 'Título',
      message: 'Mensaje',
      sendBroadcast: 'Enviar aviso ahora',
      broadcastHistory: 'Avisos enviados',
      recipients: 'Destinatarios',
    },
    globalSearch: {
      triggerPlaceholder: 'Buscar usuarios, locales, eventos o módulos...',
      modalPlaceholder: 'Buscar usuarios, clubes, bares, eventos, solicitudes, pagos o módulos...',
      shortcutHint: 'Ctrl+K',
      modules: 'Módulos Admin',
      users: 'Usuarios',
      venues: 'Clubes y Bares',
      events: 'Eventos',
      applications: 'Solicitudes',
      payments: 'Pagos',
      noMatches: 'No se encontraron resultados.',
      hintKeys: '↑↓ Navegar · Enter Abrir · Esc Cerrar',
    },
    inlineEdit: {
      quickEditBtn: 'Edición rápida (Inline)',
      fullWizardBtn: 'Asistente completo (Fotos, VIP, Horarios)',
      drawerTitle: 'Editar local',
      drawerSub: 'Guarda directamente en Admin sin salir de la página',
      address: 'Dirección',
      dresscode: 'Dresscode',
      minAge: 'Edad mínima',
      priceLevel: 'Nivel de precio',
      waitMinutes: 'Espera (min)',
      phone: 'Teléfono',
      website: 'Sitio web',
      coverImage: 'URL de portada',
      description: 'Descripción (5 idiomas)',
      alliancePartner: 'Socio Clubify Alliance',
      saveChanges: 'Guardar cambios',
      saving: 'Guardando...',
      backToAdmin: 'Volver',
    },
    promo: {
      title: 'Promoción y Boost Patrocinado',
      promoted: 'Promocionado',
      notPromoted: 'Estándar',
      boostNow: 'Activar promoción',
      stopBoost: 'Detener promoción',
      tierLabel: 'Paquete Boost',
      tierSpotlight: 'Spotlight (Destacado + Lista + Mapa)',
      tierTopList: 'Posición Top (Insignia Destacado)',
      tierMap: 'Destacado en Mapa',
      durationLabel: 'Duración',
      days: 'Días',
      activeUntil: 'Activo hasta',
      promotedKpi: 'Boosts activos',
      eventBoostLabel: 'Promocionar evento (Destacado)',
      eventBoostHint: 'Aparece arriba en el calendario de eventos y en Explorar',
    },
  },
  it: {
    common: {
      search: 'Cerca...',
      all: 'Tutti',
      resetFilters: 'Azzera filtri',
      exportCsv: 'Esporta CSV',
      refresh: 'Aggiorna',
      save: 'Salva',
      cancel: 'Annulla',
      delete: 'Elimina',
      edit: 'Modifica',
      create: 'Crea nuovo',
      close: 'Chiudi',
      actions: 'Azioni',
      status: 'Stato',
      date: 'Data',
      city: 'Città',
      type: 'Tipo',
      role: 'Ruolo',
      details: 'Dettagli',
      selectRowHint: 'Seleziona una riga a sinistra per vedere tutti i dettagli e le azioni.',
      noResults: 'Nessun risultato trovato per questi filtri.',
      showing: 'Mostrati',
      of: 'di',
      prev: 'Prec.',
      next: 'Succ.',
      sortBy: 'Ordina',
      newest: 'Più recenti',
      highestValue: 'Valore più alto',
      nameAZ: 'Nome A–Z',
      allCities: 'Tutte le città',
      allStatuses: 'Tutti gli stati',
      allTypes: 'Tutti i tipi',
      allRoles: 'Tutti i ruoli',
      active: 'Attivo',
      pending: 'In attesa',
      approved: 'Approvato',
      rejected: 'Rifiutato',
      suspended: 'Sospeso',
      banned: 'Bloccato',
      open: 'Aperto',
      resolved: 'Risolto',
      dismissed: 'Archiviato',
      paid: 'Pagato',
      scanned: 'Scansionato',
      refunded: 'Rimborsato',
      payoutCompleted: 'Liquidato',
      visible: 'Visibile',
      hidden: 'Nascosto',
      yes: 'Sì',
      no: 'No',
      bulkSelected: 'selezionati',
      systemSettings: 'Sistema e Impostazioni',
      adminOnly: 'Accessibile solo ad amministratori e moderatori.',
      signIn: 'Accedi',
    },
    overview: {
      title: 'Admin Command Center',
      subtitle: 'Controllo in tempo reale di utenti, locali, finanza, Alliance e sicurezza',
      onlineNow: 'Online ora',
      totalUsers: 'Utenti totali',
      grossRevenue: 'Ricavi lordi',
      alliancePool: 'Pool Alliance',
      pendingApps: 'Richieste aperte',
      avgSession: 'Sessione media',
      revenueChart: 'Ricavi e commissioni (14 giorni)',
      revenueSplitTitle: 'Revenue Split globale',
      revenueSplitHint: 'Quota dei ricavi pagata direttamente ai gestori di club e bar.',
      organizerShare: 'Gestore',
      platformFee: 'Quota Clubify',
      saveSplit: 'Salva split',
      recentApps: 'Ultime richieste',
      recentUsers: 'Nuovi utenti',
      inspectAll: 'Verifica tutte →',
      manageAll: 'Gestisci tutti →',
      liveMonitorBanner: 'Live Monitor Operativo',
      liveMonitorSub: 'Mappa con cluster live di utenti, affluenza e check-in in tutta l’area DACH.',
      quickActions: 'Azioni rapide',
    },
    liveMonitor: {
      title: 'Live Monitor Operativo',
      subtitle: 'Mappa in tempo reale con cluster per utenti attivi, locali, affluenza e check-in',
      liveNow: 'Live (<15m)',
      active24h: 'Attivi (24h)',
      gpsPins: 'Pin GPS',
      activeVenues: 'Locali attivi',
      flashDeals: 'Flash-Deals',
      layerUsers: 'Utenti',
      layerClubs: 'Club',
      layerBars: 'Bar',
      layerPacked: 'Solo pieni',
      tabUsers: 'Utenti Live',
      tabVenues: 'Locali',
      tabCheckins: 'Check-in',
      allRegions: 'Tutte le città',
      openDossier: 'Apri fascicolo',
      openVenue: 'Apri locale',
      waitTime: 'Attesa',
      noWait: 'Nessuna attesa',
      autoRefresh: 'Auto-Sync 15s',
    },
    users: {
      title: 'Gestione Utenti',
      subtitle: 'Vista Master-Detail per account, LTV, ruoli, blocchi e pass Alliance',
      addUser: 'Aggiungi utente',
      user: 'Utente',
      activity: 'Attività',
      alliance: 'Alliance',
      dossier: 'Inspector Utente',
      ltv: 'Customer LTV',
      scanRate: 'Tasso scansione',
      bookingsTables: 'Prenotazioni / Tavoli',
      fraudReports: 'Frodi / Segnalazioni',
      tabProfile: 'Profilo',
      tabActivity: 'Attività',
      tabSecurity: 'Sicurezza',
      phone: 'Telefono',
      lastLocation: 'Ultima posizione',
      editProfile: 'Modifica dati',
      giftAlliance: 'Regala Alliance',
      cancelAlliance: 'Disdici pass',
      banUser: 'Blocca account',
      unbanUser: 'Sblocca',
      deleteUser: 'Elimina definitivamente',
    },
    applications: {
      title: 'Richieste Partner',
      subtitle: 'Verifica strutturata di club, bar e organizzatori con checklist a 4 punti',
      applicant: 'Referente',
      venueAndCity: 'Locale e Città',
      checklistTitle: 'Checklist di verifica (4 punti)',
      chkIdentity: 'Identità verificata',
      chkLocation: 'Indirizzo verificato',
      chkLinks: 'Sito e social controllati',
      chkType: 'Tipo locale corretto',
      notesPlaceholder: 'Note interne o motivo del rifiuto...',
      approveLog: 'Approva e registra',
      rejectBtn: 'Rifiuta',
      reviewLog: 'Registro verifica',
      contact: 'Contatti',
      onlinePresence: 'Presenza online e messaggio',
      noWebsite: 'Nessun sito web',
      reviewedBy: 'Verificato da',
    },
    venues: {
      title: 'Locali ed Eventi',
      subtitle: 'Gestione completa di club, bar ed eventi con stato 5 lingue e proprietari',
      newVenue: 'Nuovo locale',
      clubs: 'Club',
      bars: 'Bar',
      events: 'Eventi',
      totalVenues: 'Locali totali',
      totalEvents: 'Eventi in programma',
      suspendedCount: 'Sospesi / In attesa',
      alliancePartners: 'Partner Alliance',
      owner: 'Proprietario',
      views: 'Visite',
      languages: 'Lingue',
      crowd: 'Affluenza',
      capacity: 'Capienza',
      openPublic: 'Apri pagina pubblica',
      editWizard: 'Modifica completa',
      featured: 'In evidenza',
      bulkApprove: 'Attiva selezionati',
    },
    moderation: {
      title: 'Centro Moderazione',
      subtitle: 'Coda unificata di segnalazioni, recensioni con cronologia e commenti',
      tabReports: 'Segnalazioni',
      tabReviews: 'Recensioni',
      tabComments: 'Commenti',
      openReports: 'Segnalazioni aperte',
      hiddenReviews: 'Recensioni nascoste',
      totalComments: 'Commenti',
      reporter: 'Segnalato da',
      target: 'Oggetto',
      reason: 'Motivo',
      editHistory: 'Cronologia modifiche',
      resolve: 'Segna risolto',
      dismiss: 'Archivia',
      show: 'Mostra',
      hide: 'Nascondi',
      minRating: 'Stelle',
    },
    analytics: {
      title: 'Analytics e Insights',
      subtitle: 'Funnel di conversione, heatmap ore di punta, traffico per città e utenti attivi',
      totalUsage: 'Utilizzo totale',
      avgSession: 'Sessione media',
      activeUsers: 'Utenti attivi',
      pageViews: 'Visite locali',
      avgBasket: 'Scontrino medio',
      conversionFunnel: 'Funnel di conversione',
      peakHours: 'Heatmap Ore di Punta',
      osDist: 'Sistemi operativi',
      deviceDist: 'Dispositivi',
      browserDist: 'Browser / App',
      topCities: 'Top Città',
      topUsers: 'Utenti più attivi',
      topLocations: 'Locali più visitati',
      funnelViews: 'Visite locale',
      funnelBookings: 'Prenotazioni avviate',
      funnelPaid: 'Biglietti pagati',
      funnelScanned: 'Scansionati all’ingresso',
    },
    finance: {
      accountingTitle: 'Contabilità & Export Fiscale (20% IVA)',
      accountingSubtitle: 'Registro ricevute, filtri trimestrali, IVA, pagamenti partner & BMD/DATEV',
      paymentsTitle: 'Pagamenti e Rimborsi',
      paymentsSubtitle: 'Tutte le transazioni con ripartizione completa delle commissioni',
      gross: 'Lordo',
      net: 'Netto',
      vat20: 'IVA (20%)',
      platformRevenue: 'Ricavi piattaforma',
      pendingPayouts: 'Pagamenti in sospeso',
      tabLedger: 'Ricevute',
      tabPayouts: 'Pagamenti Partner',
      invoiceNo: 'Ricevuta #',
      customer: 'Cliente',
      description: 'Descrizione',
      csvPreview: 'Anteprima CSV',
      exportBmd: 'BMD/DATEV CSV',
      markPaidOut: 'Segna liquidato',
      settled: 'Liquidato',
      refund: 'Rimborsa',
      moneyFlow: 'Flusso finanziario e riparto',
      partnerShare: 'Quota partner',
      promoterComm: 'Commissione promoter',
      stripeRef: 'Riferimento Stripe',
      qrToken: 'Token QR',
      fullYear: 'Anno intero',
    },
    alliance: {
      title: 'Clubify Alliance 80/20 Suite',
      subtitle: 'Pool live, chiusure mensili archiviate, moltiplicatori partner e libreria benefit',
      tabOverview: 'Panoramica e Pool',
      tabSettlements: 'Chiusure mensili',
      tabConfig: 'Partner e Benefit',
      settleMonth: 'Chiudi mese',
      newBenefit: 'Nuovo benefit',
      activeMembers: 'Membri attivi',
      totalMrr: 'MRR totale (100%)',
      venuePool: 'Pool locali',
      valuePerPoint: 'Valore per punto',
      payoutProjection: 'Proiezione pagamenti partner',
      payoutProtection: 'Protezione pagamenti attiva ✓',
      settlementId: 'ID Chiusura',
      period: 'Periodo',
      points: 'Punti',
      settledBy: 'Chiuso da',
      benefitLibrary: 'Libreria benefit',
      partnerTable: 'Locali partner',
      multiplier: 'Moltiplicatore',
      assignBenefit: 'Aggiungi benefit',
      activeBenefits: 'Benefit attivi',
      redemptions: 'Riscatti',
    },
    security: {
      fraudTitle: 'Monitor Frodi e Doppie Scansioni',
      fraudSubtitle: 'Log in tempo reale di scansioni QR sospette, analisi IP e inspector',
      auditTitle: 'Audit Log di Sistema',
      auditSubtitle: 'Tracciabilità completa delle modifiche admin e di sistema con JSON',
      totalIncidents: 'Incidenti totali',
      duplicateScans: 'Doppie scansioni',
      invalidSigs: 'Firme non valide',
      uniqueIps: 'IP unici',
      staffReporter: 'Segnalato da',
      ipAddress: 'Indirizzo IP',
      incidentInspector: 'Inspector incidente',
      dismissFalsePositive: 'Segna verificato',
      action: 'Azione',
      actor: 'Autore',
      entity: 'Entità',
      changesDiff: 'Modifiche / Payload',
    },
    settings: {
      title: 'Sistema e Impostazioni',
      subtitle: 'Parametri commissioni, feature flags, stato integrazioni e broadcast',
      tabGeneral: 'Generale e Tariffe',
      tabFlags: 'Feature Flags',
      tabIntegrations: 'Integrazioni',
      tabBroadcast: 'Broadcast e Storico',
      platformName: 'Nome piattaforma',
      supportEmail: 'Email supporto',
      organizerSplitPct: 'Split gestore (%)',
      alliancePoolPct: 'Pool Alliance (%)',
      vatRatePct: 'Aliquota IVA (%)',
      flagRegistrations: 'Nuove registrazioni aperte',
      flagFlashDeals: 'Flash-Deals e Geo-Push attivi',
      flagAutoTranslate: 'Traduzione automatica 5 lingue attiva',
      flagAlliance: 'Abbonamenti Clubify Alliance attivi',
      flagMaintenance: 'Modalità manutenzione (solo admin)',
      saveSettings: 'Salva impostazioni',
      broadcastTitle: 'Push Broadcast Globale',
      broadcastSub: 'Invia notifiche istantanee a tutti gli utenti o a ruoli specifici.',
      targetAudience: 'Destinatari',
      subject: 'Titolo',
      message: 'Messaggio',
      sendBroadcast: 'Invia broadcast ora',
      broadcastHistory: 'Broadcast inviati',
      recipients: 'Destinatari',
    },
    globalSearch: {
      triggerPlaceholder: 'Cerca utenti, locali, eventi o moduli...',
      modalPlaceholder: 'Cerca utenti, club, bar, eventi, candidature, pagamenti o moduli...',
      shortcutHint: 'Ctrl+K',
      modules: 'Moduli Admin',
      users: 'Utenti',
      venues: 'Club e Bar',
      events: 'Eventi',
      applications: 'Candidature',
      payments: 'Pagamenti',
      noMatches: 'Nessun risultato trovato.',
      hintKeys: '↑↓ Naviga · Invio Apri · Esc Chiudi',
    },
    inlineEdit: {
      quickEditBtn: 'Modifica rapida (Inline)',
      fullWizardBtn: 'Wizard completo (Foto, VIP, Orari)',
      drawerTitle: 'Modifica locale',
      drawerSub: 'Salva direttamente in Admin senza lasciare la pagina',
      address: 'Indirizzo',
      dresscode: 'Dresscode',
      minAge: 'Età minima',
      priceLevel: 'Fascia di prezzo',
      waitMinutes: 'Attesa (min)',
      phone: 'Telefono',
      website: 'Sito web',
      coverImage: 'URL immagine copertina',
      description: 'Descrizione (5 lingue)',
      alliancePartner: 'Partner Clubify Alliance',
      saveChanges: 'Salva modifiche',
      saving: 'Salvataggio...',
      backToAdmin: 'Indietro',
    },
    promo: {
      title: 'Promozione & Boost Sponsorizzato',
      promoted: 'Promosso',
      notPromoted: 'Standard',
      boostNow: 'Attiva promozione',
      stopBoost: 'Termina promozione',
      tierLabel: 'Pacchetto Boost',
      tierSpotlight: 'Spotlight (Evidenza + Lista + Mappa)',
      tierTopList: 'Top Lista (Badge Consigliato)',
      tierMap: 'Evidenza Mappa',
      durationLabel: 'Durata',
      days: 'Giorni',
      activeUntil: 'Attivo fino al',
      promotedKpi: 'Boost attivi',
      eventBoostLabel: 'Promuovi evento (In evidenza)',
      eventBoostHint: 'Appare in cima alla timeline eventi e in Esplora',
    },
  },
  fr: {
    common: {
      search: 'Rechercher...',
      all: 'Tous',
      resetFilters: 'Réinitialiser',
      exportCsv: 'Export CSV',
      refresh: 'Actualiser',
      save: 'Enregistrer',
      cancel: 'Annuler',
      delete: 'Supprimer',
      edit: 'Modifier',
      create: 'Créer',
      close: 'Fermer',
      actions: 'Actions',
      status: 'Statut',
      date: 'Date',
      city: 'Ville',
      type: 'Type',
      role: 'Rôle',
      details: 'Détails',
      selectRowHint: 'Sélectionnez une ligne à gauche pour inspecter tous les détails et actions.',
      noResults: 'Aucun résultat pour ces filtres.',
      showing: 'Affichage',
      of: 'sur',
      prev: 'Préc.',
      next: 'Suiv.',
      sortBy: 'Trier',
      newest: 'Plus récents',
      highestValue: 'Valeur la plus haute',
      nameAZ: 'Nom A–Z',
      allCities: 'Toutes les villes',
      allStatuses: 'Tous les statuts',
      allTypes: 'Tous les types',
      allRoles: 'Tous les rôles',
      active: 'Actif',
      pending: 'En attente',
      approved: 'Approuvé',
      rejected: 'Refusé',
      suspended: 'Suspendu',
      banned: 'Banni',
      open: 'Ouvert',
      resolved: 'Résolu',
      dismissed: 'Rejeté',
      paid: 'Payé',
      scanned: 'Scanné',
      refunded: 'Remboursé',
      payoutCompleted: 'Versé',
      visible: 'Visible',
      hidden: 'Masqué',
      yes: 'Oui',
      no: 'Non',
      bulkSelected: 'sélectionnés',
      systemSettings: 'Système & Paramètres',
      adminOnly: 'Réservé aux administrateurs et modérateurs.',
      signIn: 'Se connecter',
    },
    overview: {
      title: 'Centre de Commande Admin',
      subtitle: 'Pilotage temps réel des utilisateurs, lieux, finances, Alliance et sécurité',
      onlineNow: 'En ligne',
      totalUsers: 'Utilisateurs',
      grossRevenue: 'Chiffre brut',
      alliancePool: 'Pool Alliance',
      pendingApps: 'Candidatures',
      avgSession: 'Session moy.',
      revenueChart: 'Revenus & Commission (14 jours)',
      revenueSplitTitle: 'Répartition globale',
      revenueSplitHint: 'Part des revenus versée directement aux exploitants de clubs et bars.',
      organizerShare: 'Exploitant',
      platformFee: 'Frais Clubify',
      saveSplit: 'Enregistrer',
      recentApps: 'Dernières candidatures',
      recentUsers: 'Nouveaux utilisateurs',
      inspectAll: 'Tout examiner →',
      manageAll: 'Tout gérer →',
      liveMonitorBanner: 'Moniteur Opérations Live',
      liveMonitorSub: 'Carte temps réel groupée : utilisateurs, affluence et check-ins en DACH.',
      quickActions: 'Accès rapides',
    },
    liveMonitor: {
      title: 'Moniteur Opérations Live',
      subtitle: 'Carte groupée temps réel des utilisateurs actifs, lieux, affluence et check-ins',
      liveNow: 'Live (<15m)',
      active24h: 'Actifs (24h)',
      gpsPins: 'Points GPS',
      activeVenues: 'Lieux actifs',
      flashDeals: 'Flash-Deals',
      layerUsers: 'Utilisateurs',
      layerClubs: 'Clubs',
      layerBars: 'Bars',
      layerPacked: 'Complets uniq.',
      tabUsers: 'Utilisateurs',
      tabVenues: 'Lieux',
      tabCheckins: 'Check-ins',
      allRegions: 'Toutes les villes',
      openDossier: 'Ouvrir dossier',
      openVenue: 'Ouvrir lieu',
      waitTime: 'Attente',
      noWait: 'Sans attente',
      autoRefresh: 'Auto-Sync 15s',
    },
    users: {
      title: 'Gestion des Utilisateurs',
      subtitle: 'Vue Master-Detail unifiée : comptes, LTV, rôles, blocages et pass Alliance',
      addUser: 'Ajouter',
      user: 'Utilisateur',
      activity: 'Activité',
      alliance: 'Alliance',
      dossier: 'Inspecteur Utilisateur',
      ltv: 'LTV Client',
      scanRate: 'Taux scan',
      bookingsTables: 'Billets / Tables',
      fraudReports: 'Fraude / Signal.',
      tabProfile: 'Profil',
      tabActivity: 'Activité',
      tabSecurity: 'Sécurité',
      phone: 'Téléphone',
      lastLocation: 'Dernière position',
      editProfile: 'Modifier le compte',
      giftAlliance: 'Offrir Alliance',
      cancelAlliance: 'Arrêter pass',
      banUser: 'Bannir le compte',
      unbanUser: 'Débloquer',
      deleteUser: 'Supprimer définitivement',
    },
    applications: {
      title: 'Candidatures Partenaires',
      subtitle: 'Vérification structurée des demandes clubs/bars avec checklist en 4 points',
      applicant: 'Contact',
      venueAndCity: 'Lieu & Ville',
      checklistTitle: 'Checklist de vérification (4 points)',
      chkIdentity: 'Identité vérifiée',
      chkLocation: 'Adresse plausible',
      chkLinks: 'Site & réseaux vérifiés',
      chkType: 'Type de lieu correct',
      notesPlaceholder: 'Notes internes ou motif de refus...',
      approveLog: 'Approuver & Journaliser',
      rejectBtn: 'Refuser',
      reviewLog: 'Journal de vérification',
      contact: 'Coordonnées',
      onlinePresence: 'Présence en ligne & message',
      noWebsite: 'Aucun site web',
      reviewedBy: 'Vérifié par',
    },
    venues: {
      title: 'Lieux & Soirées',
      subtitle: 'Pilotage complet des clubs, bars et soirées avec statut 5 langues et propriétaires',
      newVenue: 'Nouveau lieu',
      clubs: 'Clubs',
      bars: 'Bars',
      events: 'Soirées',
      totalVenues: 'Total lieux',
      totalEvents: 'Soirées prévues',
      suspendedCount: 'Suspendus / Attente',
      alliancePartners: 'Partenaires Alliance',
      owner: 'Responsable',
      views: 'Vues',
      languages: 'Langues',
      crowd: 'Affluence',
      capacity: 'Capacité',
      openPublic: 'Voir page publique',
      editWizard: 'Édition complète',
      featured: 'Mis en avant',
      bulkApprove: 'Activer sélection',
    },
    moderation: {
      title: 'Centre de Modération',
      subtitle: 'File unifiée des signalements, avis avec historique d’édition et commentaires',
      tabReports: 'Signalements',
      tabReviews: 'Avis',
      tabComments: 'Commentaires',
      openReports: 'Signalements ouverts',
      hiddenReviews: 'Avis masqués',
      totalComments: 'Commentaires',
      reporter: 'Signalé par',
      target: 'Cible',
      reason: 'Motif',
      editHistory: 'Historique d’édition',
      resolve: 'Marquer résolu',
      dismiss: 'Rejeter',
      show: 'Afficher',
      hide: 'Masquer',
      minRating: 'Étoiles',
    },
    analytics: {
      title: 'Analytique & Insights',
      subtitle: 'Entonnoir de conversion, heatmap heures de pointe, trafic par ville et top utilisateurs',
      totalUsage: 'Utilisation totale',
      avgSession: 'Session moy.',
      activeUsers: 'Utilisateurs actifs',
      pageViews: 'Vues lieux',
      avgBasket: 'Panier moyen',
      conversionFunnel: 'Entonnoir de conversion',
      peakHours: 'Heatmap Heures de Pointe',
      osDist: 'Systèmes OS',
      deviceDist: 'Appareils',
      browserDist: 'Navigateurs / App',
      topCities: 'Top Villes',
      topUsers: 'Utilisateurs les plus actifs',
      topLocations: 'Lieux les plus vus',
      funnelViews: 'Vues des lieux',
      funnelBookings: 'Commandes lancées',
      funnelPaid: 'Billets payés',
      funnelScanned: 'Scannés à l’entrée',
    },
    finance: {
      accountingTitle: 'Comptabilité & Export Fiscal (TVA 20%)',
      accountingSubtitle: 'Grand livre des reçus, filtres trimestriels, TVA et versements partenaires',
      paymentsTitle: 'Paiements & Remboursements',
      paymentsSubtitle: 'Toutes les transactions avec détail complet des commissions',
      gross: 'Brut',
      net: 'Net',
      vat20: 'TVA (20%)',
      platformRevenue: 'Revenus plateforme',
      pendingPayouts: 'Versements dus',
      tabLedger: 'Reçus',
      tabPayouts: 'Versements',
      invoiceNo: 'Reçu #',
      customer: 'Client',
      description: 'Description',
      csvPreview: 'Aperçu CSV',
      exportBmd: 'BMD/DATEV CSV',
      markPaidOut: 'Marquer versé',
      settled: 'Réglé',
      refund: 'Rembourser',
      moneyFlow: 'Flux financier & répartition',
      partnerShare: 'Part partenaire',
      promoterComm: 'Commission promoteur',
      stripeRef: 'Référence Stripe',
      qrToken: 'Jeton QR',
      fullYear: 'Toute l’année',
    },
    alliance: {
      title: 'Clubify Alliance 80/20 Suite',
      subtitle: 'Pool temps réel, clôtures mensuelles, multiplicateurs et bibliothèque d’avantages',
      tabOverview: 'Aperçu & Pool',
      tabSettlements: 'Clôtures mensuelles',
      tabConfig: 'Partenaires & Avantages',
      settleMonth: 'Clôturer le mois',
      newBenefit: 'Nouvel avantage',
      activeMembers: 'Membres actifs',
      totalMrr: 'MRR total (100%)',
      venuePool: 'Pool partenaires',
      valuePerPoint: 'Valeur par point',
      payoutProjection: 'Projection des versements',
      payoutProtection: 'Protection active ✓',
      settlementId: 'ID Clôture',
      period: 'Période',
      points: 'Points',
      settledBy: 'Clôturé par',
      benefitLibrary: 'Bibliothèque d’avantages',
      partnerTable: 'Lieux partenaires',
      multiplier: 'Multiplicateur',
      assignBenefit: 'Ajouter avantage',
      activeBenefits: 'Avantages actifs',
      redemptions: 'Utilisations',
    },
    security: {
      fraudTitle: 'Moniteur Fraude & Doubles Scans',
      fraudSubtitle: 'Journal temps réel des scans QR suspects, analyse IP et inspecteur d’incidents',
      auditTitle: 'Journal d’Audit Système',
      auditSubtitle: 'Traçabilité complète des actions admin et système avec diff JSON',
      totalIncidents: 'Total incidents',
      duplicateScans: 'Doubles scans',
      invalidSigs: 'Signatures invalides',
      uniqueIps: 'IPs uniques',
      staffReporter: 'Signalé par',
      ipAddress: 'Adresse IP',
      incidentInspector: 'Inspecteur d’incident',
      dismissFalsePositive: 'Marquer vérifié',
      action: 'Action',
      actor: 'Acteur',
      entity: 'Entité',
      changesDiff: 'Modifications / Payload',
    },
    settings: {
      title: 'Système & Paramètres',
      subtitle: 'Paramètres de frais, feature flags, état des intégrations et diffusions push',
      tabGeneral: 'Général & Frais',
      tabFlags: 'Feature Flags',
      tabIntegrations: 'Intégrations',
      tabBroadcast: 'Diffusions & Historique',
      platformName: 'Nom de la plateforme',
      supportEmail: 'Email support',
      organizerSplitPct: 'Part exploitant (%)',
      alliancePoolPct: 'Pool Alliance (%)',
      vatRatePct: 'Taux TVA (%)',
      flagRegistrations: 'Nouvelles inscriptions ouvertes',
      flagFlashDeals: 'Flash-Deals & Geo-Push actifs',
      flagAutoTranslate: 'Auto-traduction 5 langues active',
      flagAlliance: 'Abonnements Clubify Alliance actifs',
      flagMaintenance: 'Mode maintenance (admins uniquement)',
      saveSettings: 'Enregistrer',
      broadcastTitle: 'Diffusion Push Globale',
      broadcastSub: 'Envoyez des notifications instantanées à tous les utilisateurs ou par rôle.',
      targetAudience: 'Cible',
      subject: 'Titre',
      message: 'Message',
      sendBroadcast: 'Envoyer maintenant',
      broadcastHistory: 'Diffusions envoyées',
      recipients: 'Destinataires',
    },
    globalSearch: {
      triggerPlaceholder: 'Rechercher utilisateurs, lieux, événements ou modules...',
      modalPlaceholder: 'Rechercher utilisateurs, clubs, bars, événements, candidatures, paiements ou modules...',
      shortcutHint: 'Ctrl+K',
      modules: 'Modules Admin',
      users: 'Utilisateurs',
      venues: 'Clubs & Bars',
      events: 'Événements',
      applications: 'Candidatures',
      payments: 'Paiements',
      noMatches: 'Aucun résultat trouvé.',
      hintKeys: '↑↓ Naviguer · Entrée Ouvrir · Échap Fermer',
    },
    inlineEdit: {
      quickEditBtn: 'Modification rapide (Inline)',
      fullWizardBtn: 'Assistant complet (Photos, VIP, Horaires)',
      drawerTitle: 'Modifier le lieu',
      drawerSub: 'Enregistrez directement dans Admin sans quitter la page',
      address: 'Adresse',
      dresscode: 'Dresscode',
      minAge: 'Âge min.',
      priceLevel: 'Gamme de prix',
      waitMinutes: 'Attente (min)',
      phone: 'Téléphone',
      website: 'Site web',
      coverImage: 'URL image de couverture',
      description: 'Description (5 langues)',
      alliancePartner: 'Partenaire Clubify Alliance',
      saveChanges: 'Enregistrer',
      saving: 'Enregistrement...',
      backToAdmin: 'Retour',
    },
    promo: {
      title: 'Promotion & Boost Sponsorisé',
      promoted: 'Sponsorisé',
      notPromoted: 'Standard',
      boostNow: 'Activer la promotion',
      stopBoost: 'Arrêter la promotion',
      tierLabel: 'Pack Boost',
      tierSpotlight: 'Spotlight (Bannière + Top Liste + Carte)',
      tierTopList: 'Top Classement (Badge Recommandé)',
      tierMap: 'Mise en avant Carte',
      durationLabel: 'Durée',
      days: 'Jours',
      activeUntil: 'Actif jusqu’au',
      promotedKpi: 'Boosts actifs',
      eventBoostLabel: 'Promouvoir l’événement (À la une)',
      eventBoostHint: 'Apparaît en haut du programme d’événements et dans Explorer',
    },
  },
};
