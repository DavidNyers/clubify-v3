import type { Language } from '../types.js';

export interface HomeExperienceTranslations {
  hero: {
    eyebrow: string;
    headline: string;
    headlineAccent: string;
    subline: string;
    cityAll: string;
    searchPlaceholder: string;
    searchCta: string;
    mapCta: string;
    allianceCta: string;
    benefit1Title: string;
    benefit1Sub: string;
    benefit2Title: string;
    benefit2Sub: string;
    benefit3Title: string;
    benefit3Sub: string;
    phoneBadge: string;
    phoneLiveNow: string;
    phoneQrReady: string;
    phoneFastLane: string;
  };
  whereSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    tabClubs: string;
    tabBars: string;
    tabEvents: string;
    openDetails: string;
    exploreAll: string;
    noWait: string;
    freeEntry: string;
    fromPrice: string;
    noResults: string;
    mapHint: string;
  };
  valueSection: {
    eyebrow: string;
    title: string;
    subtitle: string;
    card1Tag: string;
    card1Title: string;
    card1Body: string;
    card2Tag: string;
    card2Title: string;
    card2Body: string;
    card3Tag: string;
    card3Title: string;
    card3Body: string;
  };
  tonightSection: {
    eyebrow: string;
    title: string;
    dealsTitle: string;
    eventsTitle: string;
    viewAllEvents: string;
    claimDeal: string;
  };
  appBanner: {
    eyebrow: string;
    title: string;
    body: string;
    ctaExplore: string;
    ctaPartner: string;
  };
  discover: {
    navStart: string;
    navDiscover: string;
    navMap: string;
    navAlliance: string;
    tabAll: string;
    tabClubs: string;
    tabBars: string;
    tabEvents: string;
    searchPlaceholder: string;
    showMap: string;
    hideMap: string;
    sortPopular: string;
    sortWait: string;
    sortRating: string;
    results: string;
    reserveTable: string;
    happyHour: string;
    allianceOnly: string;
    favorites: string;
    allPrices: string;
    resetFilters: string;
    allGenres: string;
    tonight: string;
    weekend: string;
    freeOnly: string;
    hotOnly: string;
    noResults: string;
    viewCards: string;
    viewList: string;
    sponsoredBadge: string;
    promotedSpotlight: string;
    promotedEventsTitle: string;
    allInCity: string;
    timelineToday: string;
    timelineTomorrow: string;
    timelineUpcoming: string;
    detailsBtn: string;
    ticketsBtn: string;
    promoteYourVenue: string;
    nearMe: string;
    locating: string;
    sortDistance: string;
    yourLocation: string;
    cityCenter: string;
    ticketsLeft: string;
    soldOut: string;
    openHours: string;
    closedToday: string;
    eventsCount: string;
    noWaitShort: string;
    allClubsLink: string;
    allBarsLink: string;
    locationFallback: string;
  };
}

export const HOME_EXPERIENCE_TRANSLATIONS: Record<Language, HomeExperienceTranslations> = {
  de: {
    hero: {
      eyebrow: 'NIGHTLIFE · EVENTS · VIP · LIVE IN 8 STÄDTEN',
      headline: 'Dein perfekter Abend.',
      headlineAccent: 'Ohne Anstehen. Ohne Rätselraten.',
      subline: 'Sieh live auf der Karte, wo heute die beste Stimmung herrscht, vergleiche echte Wartezeiten und sichere dir QR-Tickets, VIP-Tische oder freien Eintritt direkt am Handy.',
      cityAll: 'Alle Städte',
      searchPlaceholder: 'Club, Bar, Musik oder Stadt suchen...',
      searchCta: 'Entdecken',
      mapCta: 'Live-Karte öffnen',
      allianceCta: 'Alliance Vorteile',
      benefit1Title: 'Echtzeit-Crowd & Karte',
      benefit1Sub: 'Live-Auslastung & Wartezeit vor der Tür',
      benefit2Title: 'QR-Tickets & VIP-Tische',
      benefit2Sub: 'In 10 Sek. gebucht, direkt im Wallet',
      benefit3Title: 'Clubify Alliance Pass',
      benefit3Sub: 'Freier Eintritt & Drinks in 50+ Venues',
      phoneBadge: 'LIVE IN DEINER STADT',
      phoneLiveNow: 'Gerade angesagt',
      phoneQrReady: 'VIP Fast-Lane Pass bereit',
      phoneFastLane: 'Kein Anstehen · Sofort-Scan',
    },
    whereSection: {
      eyebrow: 'LIVE ENTDECKEN',
      title: 'Wo ist heute was los?',
      subtitle: 'Wähle deine Stadt, tippe auf einen Pin auf der Karte und sieh sofort Stimmung, Wartezeit & Tickets.',
      tabClubs: 'Clubs',
      tabBars: 'Bars & Lounges',
      tabEvents: 'Events',
      openDetails: 'Ansehen & Buchen',
      exploreAll: 'Alle Locations entdecken',
      noWait: 'Kein Anstehen',
      freeEntry: 'Freier Eintritt',
      fromPrice: 'Ab',
      noResults: 'Keine Locations für diese Auswahl gefunden.',
      mapHint: 'Tippe auf einen Pin oder eine Location',
    },
    valueSection: {
      eyebrow: 'WARUM CLUBIFY',
      title: 'Das Erlebnis einer ganzen Nacht — in einer App.',
      subtitle: 'Kein langes Suchen, keine endlosen Schlangen vor der falschen Tür.',
      card1Tag: '01 · LIVE RADAR',
      card1Title: 'Immer wissen, wo Stimmung ist',
      card1Body: 'Echtzeit-Status direkt von Clubs & Bars: sieh vor dem Losgehen, ob es entspannt, gut besucht oder voll ist – inklusive aktueller Wartezeit.',
      card2Tag: '02 · 1-TAP ZUGANG',
      card2Title: 'Tickets & VIP-Tische ohne Umwege',
      card2Body: 'Sichere dir Gästeliste, Early-Bird-Tickets oder deinen Bottle-Service-Tisch in Sekunden – direkt als QR-Pass auf iPhone & Android.',
      card3Tag: '03 · ALLIANCE PASS',
      card3Title: 'Ein Pass für über 50 Clubs & Bars',
      card3Body: 'Mit der Clubify Alliance bekommst du priorisierten Einlass, Welcome-Drinks und exklusive Last-Minute Flash-Deals per Push.',
    },
    tonightSection: {
      eyebrow: 'HEUTE ABEND',
      title: 'Highlights & Last-Minute Deals',
      dealsTitle: 'Sofort-Deals (limitiert)',
      eventsTitle: 'Kommende Events',
      viewAllEvents: 'Alle Events',
      claimDeal: 'Deal sichern',
    },
    appBanner: {
      eyebrow: 'FÜR GÄSTE & BETREIBER',
      title: 'Bereit für deine nächste Nacht?',
      body: 'Starte direkt im Browser oder als App auf iOS & Android – oder bringe deinen eigenen Club bzw. deine Bar live auf Clubify.',
      ctaExplore: 'Alle Clubs & Bars ansehen',
      ctaPartner: 'Club oder Bar eintragen',
    },
    discover: {
      navStart: 'Start',
      navDiscover: 'Entdecken',
      navMap: 'Live-Karte',
      navAlliance: 'Alliance',
      tabAll: 'Alle',
      tabClubs: 'Clubs',
      tabBars: 'Bars',
      tabEvents: 'Events',
      searchPlaceholder: 'Club, Bar, Event, DJ oder Stadt suchen...',
      showMap: 'Karte',
      hideMap: 'Karte aus',
      sortPopular: 'Beliebt',
      sortWait: 'Kürzeste Wartezeit',
      sortRating: 'Top bewertet',
      results: 'Treffer',
      reserveTable: 'Tisch',
      happyHour: 'Happy Hour',
      allianceOnly: 'Alliance',
      favorites: 'Favoriten',
      allPrices: 'Alle Preise',
      resetFilters: 'Zurücksetzen',
      allGenres: 'Alle Genres',
      tonight: 'Heute',
      weekend: 'Wochenende',
      freeOnly: 'Gratis',
      hotOnly: 'Hot',
      noResults: 'Keine Einträge für diese Filter gefunden.',
      viewCards: 'Raster',
      viewList: 'Liste',
      sponsoredBadge: 'Empfohlen',
      promotedSpotlight: 'Gesponserte Highlights',
      promotedEventsTitle: 'Promoted Events & Top Picks',
      allInCity: 'Alle ansehen',
      timelineToday: 'Heute Abend',
      timelineTomorrow: 'Morgen',
      timelineUpcoming: 'Kommende Tage',
      detailsBtn: 'Details',
      ticketsBtn: 'Tickets',
      promoteYourVenue: 'Hier werben',
      nearMe: 'In meiner Nähe',
      locating: 'Standort...',
      sortDistance: 'Nächste zuerst',
      yourLocation: 'Dein Standort',
      cityCenter: 'Zentrum',
      ticketsLeft: 'Tickets frei',
      soldOut: 'Ausverkauft',
      openHours: 'Heute',
      closedToday: 'Heute geschlossen',
      eventsCount: 'Events',
      noWaitShort: 'Kein Anstehen',
      allClubsLink: 'Alle Clubs',
      allBarsLink: 'Alle Bars',
      locationFallback: 'Standort nicht freigegeben — zeige Entfernungen ab Stadtzentrum.',
    },
  },
  en: {
    hero: {
      eyebrow: 'NIGHTLIFE · EVENTS · VIP · LIVE IN 8 CITIES',
      headline: 'Your perfect night out.',
      headlineAccent: 'No queues. No guesswork.',
      subline: 'See live on the map where the vibe is peaking tonight, check real wait times at the door, and book QR tickets, VIP tables or free entry straight from your phone.',
      cityAll: 'All Cities',
      searchPlaceholder: 'Search club, bar, genre or city...',
      searchCta: 'Explore',
      mapCta: 'Open Live Map',
      allianceCta: 'Alliance Benefits',
      benefit1Title: 'Real-Time Crowd & Map',
      benefit1Sub: 'Live capacity & queue time at the door',
      benefit2Title: 'QR Tickets & VIP Tables',
      benefit2Sub: 'Booked in 10 sec, ready in your wallet',
      benefit3Title: 'Clubify Alliance Pass',
      benefit3Sub: 'Free entry & drinks at 50+ venues',
      phoneBadge: 'LIVE IN YOUR CITY',
      phoneLiveNow: 'Trending right now',
      phoneQrReady: 'VIP Fast-Lane Pass ready',
      phoneFastLane: 'Skip the line · Instant scan',
    },
    whereSection: {
      eyebrow: 'LIVE DISCOVERY',
      title: 'Where is the vibe tonight?',
      subtitle: 'Pick your city, tap any pin on the map, and instantly check live crowd levels, queue times & tickets.',
      tabClubs: 'Clubs',
      tabBars: 'Bars & Lounges',
      tabEvents: 'Events',
      openDetails: 'View & Book',
      exploreAll: 'Explore all venues',
      noWait: 'No queue',
      freeEntry: 'Free entry',
      fromPrice: 'From',
      noResults: 'No venues found for this selection.',
      mapHint: 'Tap a map pin or venue card',
    },
    valueSection: {
      eyebrow: 'WHY CLUBIFY',
      title: 'A whole night out — inside one app.',
      subtitle: 'No endless searching, no 45-minute lines outside the wrong door.',
      card1Tag: '01 · LIVE RADAR',
      card1Title: 'Know the vibe before you go',
      card1Body: 'Real-time updates from clubs & bars: see whether it is chill, busy or packed — including live wait times at the entrance.',
      card2Tag: '02 · 1-TAP ACCESS',
      card2Title: 'Tickets & VIP tables in seconds',
      card2Body: 'Book guestlist spots, early-bird tickets or bottle-service tables instantly — delivered as a QR pass on iPhone & Android.',
      card3Tag: '03 · ALLIANCE PASS',
      card3Title: 'One pass for 50+ clubs & bars',
      card3Body: 'Clubify Alliance unlocks priority fast-lane entry, welcome drinks and exclusive last-minute Flash-Deals straight to your phone.',
    },
    tonightSection: {
      eyebrow: 'TONIGHT',
      title: 'Highlights & Last-Minute Deals',
      dealsTitle: 'Instant Flash-Deals',
      eventsTitle: 'Upcoming Events',
      viewAllEvents: 'All events',
      claimDeal: 'Claim Deal',
    },
    appBanner: {
      eyebrow: 'FOR GUESTS & VENUES',
      title: 'Ready for your next night out?',
      body: 'Jump right in on web, iOS or Android — or list your own club or cocktail bar on Clubify in minutes.',
      ctaExplore: 'Browse all Clubs & Bars',
      ctaPartner: 'List your Club or Bar',
    },
    discover: {
      navStart: 'Home',
      navDiscover: 'Explore',
      navMap: 'Live Map',
      navAlliance: 'Alliance',
      tabAll: 'All',
      tabClubs: 'Clubs',
      tabBars: 'Bars',
      tabEvents: 'Events',
      searchPlaceholder: 'Search club, bar, event, DJ or city...',
      showMap: 'Map',
      hideMap: 'Hide Map',
      sortPopular: 'Popular',
      sortWait: 'Shortest Wait',
      sortRating: 'Top Rated',
      results: 'results',
      reserveTable: 'Table',
      happyHour: 'Happy Hour',
      allianceOnly: 'Alliance',
      favorites: 'Favorites',
      allPrices: 'All Prices',
      resetFilters: 'Reset',
      allGenres: 'All Genres',
      tonight: 'Tonight',
      weekend: 'Weekend',
      freeOnly: 'Free',
      hotOnly: 'Hot',
      noResults: 'No venues or events match these filters.',
      viewCards: 'Grid',
      viewList: 'List',
      sponsoredBadge: 'Featured',
      promotedSpotlight: 'Promoted Highlights',
      promotedEventsTitle: 'Promoted Events & Top Picks',
      allInCity: 'View all',
      timelineToday: 'Tonight',
      timelineTomorrow: 'Tomorrow',
      timelineUpcoming: 'Upcoming Days',
      detailsBtn: 'Details',
      ticketsBtn: 'Tickets',
      promoteYourVenue: 'Promote here',
      nearMe: 'Near Me',
      locating: 'Locating...',
      sortDistance: 'Nearest First',
      yourLocation: 'Your Location',
      cityCenter: 'Center',
      ticketsLeft: 'tickets left',
      soldOut: 'Sold out',
      openHours: 'Today',
      closedToday: 'Closed today',
      eventsCount: 'Events',
      noWaitShort: 'No queue',
      allClubsLink: 'All Clubs',
      allBarsLink: 'All Bars',
      locationFallback: 'Location unavailable — showing distances from city center.',
    },
  },
  es: {
    hero: {
      eyebrow: 'NIGHTLIFE · EVENTOS · VIP · EN VIVO EN 8 CIUDADES',
      headline: 'Tu noche perfecta.',
      headlineAccent: 'Sin colas. Sin adivinar.',
      subline: 'Mira en vivo en el mapa dónde está el mejor ambiente, compara tiempos de espera reales y reserva entradas QR, mesas VIP o entrada libre desde tu móvil.',
      cityAll: 'Todas las ciudades',
      searchPlaceholder: 'Buscar club, bar, música o ciudad...',
      searchCta: 'Explorar',
      mapCta: 'Abrir mapa en vivo',
      allianceCta: 'Ventajas Alliance',
      benefit1Title: 'Aforo y mapa en vivo',
      benefit1Sub: 'Ambiente real y espera en puerta',
      benefit2Title: 'Entradas QR y mesas VIP',
      benefit2Sub: 'Reserva en 10 s, listo en tu móvil',
      benefit3Title: 'Pase Clubify Alliance',
      benefit3Sub: 'Entrada libre y copas en +50 locales',
      phoneBadge: 'EN VIVO EN TU CIUDAD',
      phoneLiveNow: 'Tendencia ahora',
      phoneQrReady: 'Pase VIP Fast-Lane listo',
      phoneFastLane: 'Sin colas · Escaneo inmediato',
    },
    whereSection: {
      eyebrow: 'DESCUBRE EN VIVO',
      title: '¿Dónde está el ambiente esta noche?',
      subtitle: 'Elige tu ciudad, toca cualquier pin del mapa y consulta ambiente, cola y entradas al instante.',
      tabClubs: 'Clubes',
      tabBars: 'Bares y Lounges',
      tabEvents: 'Eventos',
      openDetails: 'Ver y reservar',
      exploreAll: 'Explorar todos los locales',
      noWait: 'Sin cola',
      freeEntry: 'Entrada gratis',
      fromPrice: 'Desde',
      noResults: 'No se encontraron locales.',
      mapHint: 'Toca un pin o una tarjeta',
    },
    valueSection: {
      eyebrow: 'POR QUÉ CLUBIFY',
      title: 'Toda la experiencia de la noche — en una app.',
      subtitle: 'Sin búsquedas eternas ni colas interminables en la puerta equivocada.',
      card1Tag: '01 · RADAR EN VIVO',
      card1Title: 'Sabe el ambiente antes de salir',
      card1Body: 'Estado real de clubes y bares: comprueba si está tranquilo, animado o lleno, con minutos de espera actualizados.',
      card2Tag: '02 · ACCESO EN 1 TOQUE',
      card2Title: 'Entradas y mesas VIP al instante',
      card2Body: 'Reserva listas, entradas o mesas VIP en segundos — directo como pase QR en iPhone y Android.',
      card3Tag: '03 · PASE ALLIANCE',
      card3Title: 'Un pase para más de 50 clubes y bares',
      card3Body: 'Clubify Alliance te da acceso prioritario, cócteles de bienvenida y ofertas Flash exclusivas.',
    },
    tonightSection: {
      eyebrow: 'ESTA NOCHE',
      title: 'Destacados y Ofertas Flash',
      dealsTitle: 'Ofertas de última hora',
      eventsTitle: 'Próximos eventos',
      viewAllEvents: 'Ver eventos',
      claimDeal: 'Obtener oferta',
    },
    appBanner: {
      eyebrow: 'PARA INVITADOS Y LOCALES',
      title: '¿Listo para tu próxima noche?',
      body: 'Empieza ahora en web, iOS o Android — o registra tu propio club o bar en Clubify.',
      ctaExplore: 'Ver todos los Clubes y Bares',
      ctaPartner: 'Registra tu Club o Bar',
    },
    discover: {
      navStart: 'Inicio',
      navDiscover: 'Explorar',
      navMap: 'Mapa Live',
      navAlliance: 'Alliance',
      tabAll: 'Todos',
      tabClubs: 'Clubes',
      tabBars: 'Bares',
      tabEvents: 'Eventos',
      searchPlaceholder: 'Buscar club, bar, evento, DJ o ciudad...',
      showMap: 'Mapa',
      hideMap: 'Ocultar mapa',
      sortPopular: 'Populares',
      sortWait: 'Menor espera',
      sortRating: 'Mejor valorados',
      results: 'resultados',
      reserveTable: 'Mesa',
      happyHour: 'Happy Hour',
      allianceOnly: 'Alliance',
      favorites: 'Favoritos',
      allPrices: 'Todos los precios',
      resetFilters: 'Restablecer',
      allGenres: 'Todos los géneros',
      tonight: 'Hoy',
      weekend: 'Fin de semana',
      freeOnly: 'Gratis',
      hotOnly: 'Destacados',
      noResults: 'No hay resultados para estos filtros.',
      viewCards: 'Cuadrícula',
      viewList: 'Lista',
      sponsoredBadge: 'Destacado',
      promotedSpotlight: 'Destacados patrocinados',
      promotedEventsTitle: 'Eventos promocionados',
      allInCity: 'Ver todos',
      timelineToday: 'Esta noche',
      timelineTomorrow: 'Mañana',
      timelineUpcoming: 'Próximos días',
      detailsBtn: 'Detalles',
      ticketsBtn: 'Entradas',
      promoteYourVenue: 'Promocionar aquí',
      nearMe: 'Cerca de mí',
      locating: 'Ubicando...',
      sortDistance: 'Más cercanos',
      yourLocation: 'Tu ubicación',
      cityCenter: 'Centro',
      ticketsLeft: 'entradas',
      soldOut: 'Agotado',
      openHours: 'Hoy',
      closedToday: 'Cerrado hoy',
      eventsCount: 'Eventos',
      noWaitShort: 'Sin cola',
      allClubsLink: 'Todos los Clubes',
      allBarsLink: 'Todos los Bares',
      locationFallback: 'Ubicación no disponible — mostrando distancias desde el centro.',
    },
  },
  it: {
    hero: {
      eyebrow: 'NIGHTLIFE · EVENTI · VIP · LIVE IN 8 CITTÀ',
      headline: 'La tua serata perfetta.',
      headlineAccent: 'Niente code. Niente sorprese.',
      subline: 'Guarda dal vivo sulla mappa dov’è l’atmosfera migliore, controlla i tempi di attesa reali e prenota biglietti QR, tavoli VIP o ingresso libero dallo smartphone.',
      cityAll: 'Tutte le città',
      searchPlaceholder: 'Cerca club, bar, musica o città...',
      searchCta: 'Scopri',
      mapCta: 'Apri mappa live',
      allianceCta: 'Vantaggi Alliance',
      benefit1Title: 'Affluenza e mappa live',
      benefit1Sub: 'Stato in tempo reale e coda all’ingresso',
      benefit2Title: 'Biglietti QR e tavoli VIP',
      benefit2Sub: 'Prenotati in 10 sec nel tuo wallet',
      benefit3Title: 'Clubify Alliance Pass',
      benefit3Sub: 'Ingresso libero e drink in 50+ locali',
      phoneBadge: 'LIVE NELLA TUA CITTÀ',
      phoneLiveNow: 'Di tendenza adesso',
      phoneQrReady: 'Pass VIP Fast-Lane pronto',
      phoneFastLane: 'Salta la fila · Scansione immediata',
    },
    whereSection: {
      eyebrow: 'SCOPRI LIVE',
      title: 'Dove si va stasera?',
      subtitle: 'Scegli la tua città, tocca un pin sulla mappa e scopri subito affluenza, attesa e biglietti.',
      tabClubs: 'Club',
      tabBars: 'Bar & Lounge',
      tabEvents: 'Eventi',
      openDetails: 'Scopri & Prenota',
      exploreAll: 'Esplora tutti i locali',
      noWait: 'Nessuna coda',
      freeEntry: 'Ingresso gratuito',
      fromPrice: 'Da',
      noResults: 'Nessun locale trovato.',
      mapHint: 'Tocca un pin o un locale',
    },
    valueSection: {
      eyebrow: 'PERCHÉ CLUBIFY',
      title: 'L’esperienza di un’intera serata — in una sola app.',
      subtitle: 'Basta ricerche infinite o file lunghissime davanti al locale sbagliato.',
      card1Tag: '01 · RADAR LIVE',
      card1Title: 'Conosci l’atmosfera prima di uscire',
      card1Body: 'Aggiornamenti in diretta da club e bar: vedi se è rilassato, pieno o sold-out, con i minuti di attesa reali.',
      card2Tag: '02 · ACCESSO 1-TAP',
      card2Title: 'Biglietti e tavoli VIP senza attese',
      card2Body: 'Prenota lista, prevendite o tavoli bottle-service in pochi secondi — subito come pass QR su iPhone e Android.',
      card3Tag: '03 · ALLIANCE PASS',
      card3Title: 'Un solo pass per 50+ club e bar',
      card3Body: 'Clubify Alliance offre ingresso prioritario, welcome drink e Flash-Deals esclusivi sul tuo telefono.',
    },
    tonightSection: {
      eyebrow: 'STASERA',
      title: 'In evidenza & Flash-Deals',
      dealsTitle: 'Offerte last-minute',
      eventsTitle: 'Prossimi eventi',
      viewAllEvents: 'Tutti gli eventi',
      claimDeal: 'Blocca offerta',
    },
    appBanner: {
      eyebrow: 'PER OSPITI & GESTORI',
      title: 'Pronto per la tua prossima serata?',
      body: 'Usa Clubify su web, iOS e Android — oppure porta il tuo club o cocktail bar live sulla piattaforma.',
      ctaExplore: 'Esplora tutti i Club & Bar',
      ctaPartner: 'Registra il tuo Club o Bar',
    },
    discover: {
      navStart: 'Home',
      navDiscover: 'Esplora',
      navMap: 'Mappa Live',
      navAlliance: 'Alliance',
      tabAll: 'Tutti',
      tabClubs: 'Club',
      tabBars: 'Bar',
      tabEvents: 'Eventi',
      searchPlaceholder: 'Cerca club, bar, evento, DJ o città...',
      showMap: 'Mappa',
      hideMap: 'Nascondi mappa',
      sortPopular: 'Popolari',
      sortWait: 'Meno attesa',
      sortRating: 'Più votati',
      results: 'risultati',
      reserveTable: 'Tavolo',
      happyHour: 'Happy Hour',
      allianceOnly: 'Alliance',
      favorites: 'Preferiti',
      allPrices: 'Tutti i prezzi',
      resetFilters: 'Azzera',
      allGenres: 'Tutti i generi',
      tonight: 'Stasera',
      weekend: 'Weekend',
      freeOnly: 'Gratis',
      hotOnly: 'Hot',
      noResults: 'Nessun risultato trovato per questi filtri.',
      viewCards: 'Griglia',
      viewList: 'Lista',
      sponsoredBadge: 'In evidenza',
      promotedSpotlight: 'In evidenza sponsorizzati',
      promotedEventsTitle: 'Eventi promossi & Top Picks',
      allInCity: 'Vedi tutti',
      timelineToday: 'Stasera',
      timelineTomorrow: 'Domani',
      timelineUpcoming: 'Prossimi giorni',
      detailsBtn: 'Dettagli',
      ticketsBtn: 'Biglietti',
      promoteYourVenue: 'Promuovi qui',
      nearMe: 'Vicino a me',
      locating: 'Posizione...',
      sortDistance: 'Più vicini',
      yourLocation: 'La tua posizione',
      cityCenter: 'Centro',
      ticketsLeft: 'biglietti',
      soldOut: 'Esaurito',
      openHours: 'Oggi',
      closedToday: 'Chiuso oggi',
      eventsCount: 'Eventi',
      noWaitShort: 'Nessuna coda',
      allClubsLink: 'Tutti i Club',
      allBarsLink: 'Tutti i Bar',
      locationFallback: 'Posizione non attiva — distanze calcolate dal centro città.',
    },
  },
  fr: {
    hero: {
      eyebrow: 'NIGHTLIFE · ÉVÉNEMENTS · VIP · EN DIRECT DANS 8 VILLES',
      headline: 'Votre soirée parfaite.',
      headlineAccent: 'Sans file. Sans hasard.',
      subline: 'Voyez en direct sur la carte où bat le cœur de la nuit, comparez les temps d’attente réels et réservez billets QR, tables VIP ou entrée libre depuis votre smartphone.',
      cityAll: 'Toutes les villes',
      searchPlaceholder: 'Rechercher un club, bar, style ou ville...',
      searchCta: 'Explorer',
      mapCta: 'Ouvrir la carte live',
      allianceCta: 'Avantages Alliance',
      benefit1Title: 'Affluence & carte live',
      benefit1Sub: 'Ambiance réelle & attente à l’entrée',
      benefit2Title: 'Billets QR & tables VIP',
      benefit2Sub: 'Réservés en 10 s dans votre wallet',
      benefit3Title: 'Pass Clubify Alliance',
      benefit3Sub: 'Entrée libre & verres dans 50+ lieux',
      phoneBadge: 'EN DIRECT DANS VOTRE VILLE',
      phoneLiveNow: 'Tendance ce soir',
      phoneQrReady: 'Pass VIP Coupe-File prêt',
      phoneFastLane: 'Sans attente · Scan instantané',
    },
    whereSection: {
      eyebrow: 'DÉCOUVERTE EN DIRECT',
      title: 'Où sortir ce soir ?',
      subtitle: 'Choisissez votre ville, touchez un repère sur la carte et vérifiez immédiatement affluence, attente et billets.',
      tabClubs: 'Clubs',
      tabBars: 'Bars & Lounges',
      tabEvents: 'Événements',
      openDetails: 'Voir & Réserver',
      exploreAll: 'Explorer tous les lieux',
      noWait: 'Sans attente',
      freeEntry: 'Entrée libre',
      fromPrice: 'Dès',
      noResults: 'Aucun lieu trouvé.',
      mapHint: 'Touchez un repère ou un lieu',
    },
    valueSection: {
      eyebrow: 'POURQUOI CLUBIFY',
      title: 'Toute l’expérience de la nuit — dans une seule app.',
      subtitle: 'Fini les recherches interminables et les files devant la mauvaise porte.',
      card1Tag: '01 · RADAR EN DIRECT',
      card1Title: 'Connaissez l’ambiance avant de partir',
      card1Body: 'Statut en temps réel des clubs et bars : vérifiez si c’est calme, animé ou complet, avec le temps d’attente exact.',
      card2Tag: '02 · ACCÈS 1-TAP',
      card2Title: 'Billets & tables VIP en quelques secondes',
      card2Body: 'Réservez guestlist, billets ou tables VIP instantanément — directement en pass QR sur iPhone & Android.',
      card3Tag: '03 · PASS ALLIANCE',
      card3Title: 'Un pass pour plus de 50 clubs & bars',
      card3Body: 'Clubify Alliance débloque l’accès coupe-file, des verres offerts et des Flash-Deals exclusifs.',
    },
    tonightSection: {
      eyebrow: 'CE SOIR',
      title: 'Temps forts & Flash-Deals',
      dealsTitle: 'Offres de dernière minute',
      eventsTitle: 'Prochains événements',
      viewAllEvents: 'Tous les événements',
      claimDeal: 'Profiter du deal',
    },
    appBanner: {
      eyebrow: 'POUR INVITÉS & LIEUX',
      title: 'Prêt pour votre prochaine soirée ?',
      body: 'Commencez sur le web, iOS ou Android — ou inscrivez votre club ou bar à cocktails sur Clubify.',
      ctaExplore: 'Voir tous les Clubs & Bars',
      ctaPartner: 'Inscrire votre Club ou Bar',
    },
    discover: {
      navStart: 'Accueil',
      navDiscover: 'Explorer',
      navMap: 'Carte Live',
      navAlliance: 'Alliance',
      tabAll: 'Tous',
      tabClubs: 'Clubs',
      tabBars: 'Bars',
      tabEvents: 'Événements',
      searchPlaceholder: 'Rechercher club, bar, événement, DJ ou ville...',
      showMap: 'Carte',
      hideMap: 'Masquer carte',
      sortPopular: 'Populaires',
      sortWait: 'Moins d’attente',
      sortRating: 'Mieux notés',
      results: 'résultats',
      reserveTable: 'Table',
      happyHour: 'Happy Hour',
      allianceOnly: 'Alliance',
      favorites: 'Favoris',
      allPrices: 'Tous les prix',
      resetFilters: 'Réinitialiser',
      allGenres: 'Tous les genres',
      tonight: 'Ce soir',
      weekend: 'Week-end',
      freeOnly: 'Gratuit',
      hotOnly: 'Tendances',
      noResults: 'Aucun résultat pour ces filtres.',
      viewCards: 'Grille',
      viewList: 'Liste',
      sponsoredBadge: 'Sponsorisé',
      promotedSpotlight: 'Sélection sponsorisée',
      promotedEventsTitle: 'Événements sponsorisés',
      allInCity: 'Tout voir',
      timelineToday: 'Ce soir',
      timelineTomorrow: 'Demain',
      timelineUpcoming: 'Prochains jours',
      detailsBtn: 'Détails',
      ticketsBtn: 'Billets',
      promoteYourVenue: 'Promouvoir ici',
      nearMe: 'Près de moi',
      locating: 'Position...',
      sortDistance: 'Les plus proches',
      yourLocation: 'Votre position',
      cityCenter: 'Centre',
      ticketsLeft: 'billets',
      soldOut: 'Complet',
      openHours: 'Aujourd’hui',
      closedToday: 'Fermé aujourd’hui',
      eventsCount: 'Événements',
      noWaitShort: 'Sans attente',
      allClubsLink: 'Tous les Clubs',
      allBarsLink: 'Tous les Bars',
      locationFallback: 'Position indisponible — distances calculées depuis le centre.',
    },
  },
};
