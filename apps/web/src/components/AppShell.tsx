import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Home,
  Compass,
  LayoutDashboard,
  User,
  Sparkles,
  Sun,
  Moon,
  Globe,
  Bell,
  Search,
  MapPin,
  ChevronDown,
  Navigation,
  Loader2,
  X,
  Zap,
  Ticket,
  Heart,
  LogOut,
  Check,
  CheckCheck,
  ArrowRight,
} from 'lucide-react';
import {
  LANGUAGE_META,
  LANGUAGES,
  localizeClubifyPhrase,
  type NotificationDTO,
} from '@clubify/shared';
import { KNOWN_CITIES, useApp } from '../lib/context';
import { apiFetch } from '../lib/api';
import { hapticTap } from '../lib/native';
import { ClubifyLogo } from './ClubifyLogo';

export function getRoleDashboardPath(role?: string | null): string {
  switch (role) {
    case 'admin':
      return '/dashboard/admin';
    case 'club_owner':
      return '/dashboard/club-owner';
    case 'bar_owner':
      return '/dashboard/bar-owner';
    case 'event_manager':
      return '/dashboard/event-manager';
    case 'bouncer':
      return '/dashboard/bouncer';
    case 'promoter':
      return '/dashboard/promoter';
    case 'moderator':
      return '/dashboard/moderator';
    default:
      return '/profile';
  }
}

export function isStaffOrPartnerRole(role?: string | null): boolean {
  return Boolean(
    role &&
      ['admin', 'club_owner', 'bar_owner', 'event_manager', 'bouncer', 'promoter', 'moderator'].includes(role)
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    logout,
    theme,
    toggleTheme,
    language,
    setLanguage,
    t,
    locale,
    toast,
    selectedCity,
    setSelectedCity,
    locating,
    detectNearMe,
    globalSearch,
    setGlobalSearch,
  } = useApp();
  const L = (s: string | null | undefined) => localizeClubifyPhrase(s, language);
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [guestLangOpen, setGuestLangOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [heroSearchPassed, setHeroSearchPassed] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const isDashboard = location.pathname.startsWith('/dashboard');
  const isHome = location.pathname === '/';
  const isMapFullscreen = location.pathname === '/map';
  const isDiscoverRoute =
    location.pathname === '/discover' ||
    location.pathname === '/venues' ||
    location.pathname === '/clubs' ||
    location.pathname === '/bars' ||
    location.pathname === '/events';
  const isVenueDetailRoute =
    location.pathname.startsWith('/venues/') ||
    location.pathname.startsWith('/clubs/') ||
    location.pathname.startsWith('/bars/');
  const isAuthRoute =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/apply';
  const isFullBleedPage = isMapFullscreen || isHome || isDiscoverRoute || isVenueDetailRoute;

  // Transparent header over Home Hero until user scrolls; fade in header search once past Hero search pill
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setHeroSearchPassed(window.scrollY > 280);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // Global Ctrl+K / Cmd+K focuses the unified command search bar
  useEffect(() => {
    if (isDashboard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDashboard]);

  // Close popovers on route change
  useEffect(() => {
    setCityMenuOpen(false);
    setNotifMenuOpen(false);
    setAccountMenuOpen(false);
    setGuestLangOpen(false);
  }, [location.pathname, location.search]);

  const { data: notifData } = useQuery({
    queryKey: ['notifications-count'],
    queryFn: () =>
      apiFetch<{ notifications: NotificationDTO[]; unreadCount: number }>('/api/v1/public/notifications'),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/public/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications-count'] });
      qc.invalidateQueries({ queryKey: ['profile-notifications'] });
      toast(L('Alle Benachrichtigungen gelesen.'), 'success');
    },
  });

  if (isDashboard) {
    return <>{children}</>;
  }

  const hasDash = isStaffOrPartnerRole(user?.role);
  const hasActiveAlliance = Boolean(user && user.allianceStatus === 'active' && user.allianceTier !== 'none');
  const accountPath = user ? (hasDash ? getRoleDashboardPath(user.role) : '/profile') : '/login';
  const unread = notifData?.unreadCount || 0;
  const dc = t.homeExp.discover;

  const isHeroTransparent = isHome && !scrolled;

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    hapticTap('light');
    if (!isDiscoverRoute) {
      navigate('/venues');
    }
  };

  const isEventsRoute = location.pathname === '/events';
  const isDealsActive =
    (location.pathname === '/venues' || location.pathname === '/discover') &&
    new URLSearchParams(location.search).get('deals') === '1';

  const mobileTabs: Array<{
    to: string;
    label: string;
    icon: typeof Home;
    exact?: boolean;
    matchDiscover?: boolean;
    matchDeals?: boolean;
  }> = [
    { to: '/', label: dc.navStart, icon: Home, exact: true },
    { to: '/venues', label: dc.navDiscover, icon: Compass, matchDiscover: true },
    user
      ? { to: '/tickets', label: L('Tickets'), icon: Ticket }
      : { to: '/venues?deals=1', label: L('Deals & VIP'), icon: Sparkles, matchDeals: true },
    {
      to: accountPath,
      label: user ? (hasDash ? t.ui.nav.cockpit : t.nav.profile) : t.nav.login,
      icon: user ? (hasDash ? LayoutDashboard : User) : User,
    },
  ];

  const navItems = [
    { to: '/', label: dc.navStart, active: isHome },
    {
      to: '/venues',
      label: dc.navDiscover,
      active: (isDiscoverRoute && !isEventsRoute && !isDealsActive) || isMapFullscreen,
    },
    { to: '/events', label: t.nav.events, active: isEventsRoute },
    { to: '/venues?deals=1', label: L('Deals & VIP'), active: isDealsActive, gold: true },
  ];

  const activeCityDisplay = selectedCity || t.homeExp.hero.cityAll;

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip pb-[calc(5rem+var(--safe-bottom))] md:pb-0 bg-[#F8F8FC] dark:bg-[#050508]">
      {/* Unified Editorial Command Header — Transparent over Home Hero, Obsidian Glass on scroll & subpages */}
      <header
        className={`${
          isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } z-[60] pt-[var(--safe-top)] transition-all duration-300 ${
          isHeroTransparent
            ? 'bg-gradient-to-b from-[#050508]/85 via-[#050508]/45 to-transparent border-b border-transparent text-white'
            : 'bg-white/90 dark:bg-[#07070D]/90 backdrop-blur-2xl border-b border-black/[0.06] dark:border-white/[0.06]'
        }`}
      >
        <div className="w-full px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left Zone: Brand + Global City Selector + Borderless Editorial Nav Links */}
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-5 shrink-0 min-w-0">
            <Link to="/" onClick={() => hapticTap('light')} className="inline-flex items-center shrink-0">
              <span className="sm:hidden">
                <ClubifyLogo size="sm" forceLightText={isHeroTransparent} />
              </span>
              <span className="hidden sm:inline-flex">
                <ClubifyLogo size="md" forceLightText={isHeroTransparent} />
              </span>
            </Link>

            {/* Global City Selector Pill (Desktop md+ — Mobile uses Home Hero & Discover Filter!) */}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setCityMenuOpen((v) => !v);
                  setNotifMenuOpen(false);
                  setAccountMenuOpen(false);
                  setGuestLangOpen(false);
                }}
                aria-label="Stadt wählen"
                className={`h-8 sm:h-9 px-2.5 sm:px-3 rounded-full text-xs font-medium inline-flex items-center gap-1 sm:gap-1.5 border transition-colors cursor-pointer ${
                  isHeroTransparent
                    ? 'bg-white/[0.08] border-white/15 text-zinc-100 hover:bg-white/[0.14]'
                    : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/10 dark:border-white/[0.09] text-zinc-800 dark:text-zinc-200 hover:border-violet-500/45'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                <span className="max-w-[68px] sm:max-w-[110px] truncate">{L(activeCityDisplay)}</span>
                <ChevronDown className={`w-3 h-3 opacity-65 transition-transform ${cityMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {cityMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCityMenuOpen(false)} />
                  <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-[#0F0F18]/98 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-2xl p-2 z-50 space-y-1.5">
                    <button
                      type="button"
                      disabled={locating}
                      onClick={() => {
                        detectNearMe();
                        setCityMenuOpen(false);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-violet-600/15 hover:bg-violet-600 text-violet-600 dark:text-violet-300 hover:text-white border border-violet-500/25 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
                      {locating ? dc.locating : dc.nearMe}
                    </button>

                    <div className="h-px bg-black/6 dark:bg-white/[0.07]" />

                    <div className="grid grid-cols-2 gap-1">
                      {KNOWN_CITIES.map((c) => {
                        const active = selectedCity === c;
                        return (
                          <button
                            key={c}
                            type="button"
                            onClick={() => {
                              hapticTap('light');
                              setSelectedCity(c);
                              setCityMenuOpen(false);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                              active
                                ? 'bg-violet-600 text-white font-semibold'
                                : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/[0.06]'
                            }`}
                          >
                            <span className="truncate">{L(c)}</span>
                            {active && <Check className="w-3 h-3 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setSelectedCity('');
                        setCityMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-center transition-colors cursor-pointer ${
                        !selectedCity
                          ? 'bg-violet-600 text-white font-semibold'
                          : 'text-zinc-500 dark:text-zinc-400 hover:bg-black/5 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {t.homeExp.hero.cityAll}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Clean Borderless Editorial Nav Links */}
            <nav className="hidden md:flex items-center gap-1 ml-1">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => hapticTap('light')}
                  className={`relative px-3 py-2 text-[13px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    item.active
                      ? isHeroTransparent
                        ? 'text-white font-semibold'
                        : 'text-zinc-950 dark:text-white font-semibold'
                      : isHeroTransparent
                        ? 'text-zinc-300 hover:text-white font-medium'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white font-medium'
                  }`}
                >
                  {'gold' in item && item.gold && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <span>{item.label}</span>
                  {item.active && (
                    <span
                      className={`absolute bottom-0.5 left-3 right-3 h-[2px] rounded-full ${
                        'gold' in item && item.gold ? 'bg-amber-400' : 'bg-violet-500'
                      }`}
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center Zone: Unified Global Command Search (xl+ inline; clean icon on md-lg tablets so it never crushes!) */}
          <form
            onSubmit={handleGlobalSearchSubmit}
            className={`hidden xl:flex flex-1 max-w-md xl:max-w-xl mx-2 transition-all duration-300 ${
              isHome && !heroSearchPassed
                ? 'opacity-0 pointer-events-none scale-95'
                : 'opacity-100 pointer-events-auto scale-100'
            }`}
          >
            <div
              className={`relative w-full flex items-center rounded-full border transition-all ${
                isHeroTransparent
                  ? 'bg-white/[0.08] hover:bg-white/[0.12] focus-within:bg-black/50 border-white/15 focus-within:border-violet-400/60 text-white'
                  : 'bg-black/[0.03] dark:bg-white/[0.05] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] focus-within:border-violet-500/55 border-black/[0.08] dark:border-white/[0.09] text-zinc-900 dark:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-zinc-400 ml-3.5 shrink-0 pointer-events-none" />
              <input
                ref={searchInputRef}
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={
                  selectedCity
                    ? `${L('Club, Bar, Event oder DJ in')} ${L(selectedCity)}...`
                    : dc.searchPlaceholder
                }
                className="w-full bg-transparent px-2.5 py-2 text-xs sm:text-[13px] outline-none placeholder:text-zinc-400"
              />
              {globalSearch ? (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label="Suche leeren"
                  className="mr-2.5 w-5 h-5 rounded-full flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                <kbd className="hidden lg:inline-flex items-center mr-3 px-1.5 py-0.5 rounded bg-black/[0.06] dark:bg-white/[0.07] text-[10px] font-mono text-zinc-400 shrink-0">
                  Ctrl K
                </kbd>
              )}
            </div>
          </form>

          {/* Right Zone: Decluttered (Bell + Cockpit + Unified Account/Preferences Dropdown) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user ? (
              <>
                {/* Notifications Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setNotifMenuOpen((v) => !v);
                      setAccountMenuOpen(false);
                      setCityMenuOpen(false);
                    }}
                    aria-label="Benachrichtigungen"
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      notifMenuOpen
                        ? 'bg-violet-600/15 text-violet-400'
                        : isHeroTransparent
                          ? 'text-zinc-200 hover:bg-white/10'
                          : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#07070D]">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </button>

                  {notifMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setNotifMenuOpen(false)} />
                      <div className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 md:w-96 rounded-2xl bg-white dark:bg-[#0F0F18]/98 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-2xl overflow-hidden z-50 text-zinc-900 dark:text-white">
                        {/* Header */}
                        <div className="px-4 py-3 border-b border-black/6 dark:border-white/[0.07] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-semibold text-sm">{t.ui.profile.notifications}</span>
                            {unread > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-violet-600/15 text-violet-500 dark:text-violet-300 text-[10px] font-bold">
                                {unread} {L('neu')}
                              </span>
                            )}
                          </div>
                          {unread > 0 && (
                            <button
                              type="button"
                              disabled={markAllReadMutation.isPending}
                              onClick={() => markAllReadMutation.mutate()}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                            >
                              <CheckCheck className="w-3.5 h-3.5" />
                              {L('Alle gelesen')}
                            </button>
                          )}
                        </div>

                        {/* List */}
                        <div className="max-h-80 overflow-y-auto divide-y divide-black/6 dark:divide-white/[0.06]">
                          {!notifData?.notifications?.length ? (
                            <div className="py-10 px-4 text-center space-y-1.5">
                              <Bell className="w-6 h-6 text-zinc-400 mx-auto opacity-50" />
                              <div className="text-xs font-medium text-zinc-500">
                                {L('Keine neuen Benachrichtigungen.')}
                              </div>
                            </div>
                          ) : (
                            notifData.notifications.slice(0, 8).map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => {
                                  setNotifMenuOpen(false);
                                  navigate('/profile?tab=notifications');
                                }}
                                className={`w-full text-left px-4 py-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors flex items-start gap-2.5 cursor-pointer ${
                                  !n.read ? 'bg-violet-500/[0.06]' : ''
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                                    !n.read ? 'bg-violet-500' : 'bg-zinc-400/30 dark:bg-white/15'
                                  }`}
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="text-xs font-semibold text-zinc-900 dark:text-white line-clamp-1">
                                      {L(n.title)}
                                    </div>
                                    <span className="text-[10px] text-zinc-500 shrink-0 whitespace-nowrap">
                                      {new Date(n.createdAt).toLocaleDateString(locale, {
                                        day: '2-digit',
                                        month: '2-digit',
                                      })}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                                    {L(n.message)}
                                  </p>
                                </div>
                              </button>
                            ))
                          )}
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-2.5 border-t border-black/6 dark:border-white/[0.07] bg-black/[0.02] dark:bg-white/[0.02]">
                          <Link
                            to="/profile?tab=notifications"
                            onClick={() => setNotifMenuOpen(false)}
                            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline"
                          >
                            <span>{L('Alle Meldungen ansehen')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Direct 1-Click Tickets Shortcut for Guests (Door QR Pass!) */}
                {!hasDash && (
                  <Link
                    to="/tickets"
                    onClick={() => hapticTap('light')}
                    className={`hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-semibold border transition-colors ${
                      location.pathname.startsWith('/tickets')
                        ? 'bg-violet-600 border-violet-500 text-white'
                        : isHeroTransparent
                          ? 'bg-white/[0.08] border-white/15 text-zinc-100 hover:bg-white/[0.14]'
                          : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/10 dark:border-white/[0.09] text-zinc-800 dark:text-zinc-200 hover:border-violet-500/45'
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5 text-violet-400" />
                    <span>{L('Tickets')}</span>
                  </Link>
                )}

                {/* Partner / Admin Cockpit CTA (Desktop md+ — Mobile already has Cockpit in the bottom Dock!) */}
                {hasDash && (
                  <Link
                    to={getRoleDashboardPath(user.role)}
                    aria-label="Cockpit öffnen"
                    className="hidden md:inline-flex h-9 px-3.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold items-center gap-1.5 transition-colors shadow-sm shadow-violet-600/25"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>
                      {user.role === 'admin'
                        ? t.ui.nav.adminConsole
                        : user.role === 'club_owner'
                          ? t.ui.nav.clubCockpit
                          : user.role === 'bar_owner'
                            ? t.ui.nav.barCockpit
                            : user.role === 'bouncer'
                              ? t.ui.nav.doorScanner
                              : t.ui.nav.cockpit}
                    </span>
                  </Link>
                )}

                {/* Unified Account & Settings Dropdown (holds Profile, Tickets, Alliance, Language & Theme!) */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setAccountMenuOpen((v) => !v);
                      setNotifMenuOpen(false);
                      setCityMenuOpen(false);
                    }}
                    aria-label="Konto & Einstellungen"
                    className={`h-9 pl-1.5 pr-2 sm:pr-2.5 rounded-full border inline-flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isHeroTransparent
                        ? 'bg-white/[0.08] border-white/15 text-white hover:bg-white/[0.14]'
                        : 'bg-black/[0.03] dark:bg-white/[0.05] border-black/10 dark:border-white/[0.1] text-zinc-900 dark:text-white hover:border-violet-500/45'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-full bg-violet-600/25 border border-violet-400/40 text-violet-200 text-[10px] font-bold flex items-center justify-center">
                      {user.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
                    <ChevronDown className={`w-3 h-3 opacity-65 hidden sm:block transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {accountMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setAccountMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#0F0F18]/98 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-2xl p-2 z-50 space-y-1.5 text-zinc-900 dark:text-white">
                        {/* Identity */}
                        <div className="px-2.5 py-2 border-b border-black/6 dark:border-white/[0.07]">
                          <div className="font-semibold text-xs truncate">{user.name}</div>
                          <div className="text-[11px] text-zinc-500 truncate">{user.email}</div>
                        </div>

                        {/* Alliance Contextual Pass Entry */}
                        <Link
                          to={hasActiveAlliance ? '/profile?tab=alliance' : '/alliance'}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-amber-400/10 border border-amber-400/20 hover:border-amber-400/45 transition-colors"
                        >
                          <span className="inline-flex items-center gap-2 text-xs font-semibold">
                            <Zap className="w-3.5 h-3.5 text-amber-400 fill-current" />
                            <span>{hasActiveAlliance ? `Alliance ${user.allianceTier}` : 'Clubify Alliance'}</span>
                          </span>
                          <span className="text-[10px] font-semibold text-amber-500 dark:text-amber-300">
                            {hasActiveAlliance ? 'QR →' : 'VIP →'}
                          </span>
                        </Link>

                        {/* Quick Account Links */}
                        <div className="space-y-0.5">
                          <Link
                            to="/profile"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/[0.06]"
                          >
                            <User className="w-3.5 h-3.5 text-zinc-400" />
                            {t.nav.profile}
                          </Link>
                          <Link
                            to="/profile?tab=tickets"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/[0.06]"
                          >
                            <Ticket className="w-3.5 h-3.5 text-zinc-400" />
                            {t.nav.tickets}
                          </Link>
                          <Link
                            to="/profile?tab=favorites"
                            onClick={() => setAccountMenuOpen(false)}
                            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/[0.06]"
                          >
                            <Heart className="w-3.5 h-3.5 text-zinc-400" />
                            {dc.favorites}
                          </Link>
                        </div>

                        {/* Inline Language + Theme Preferences (replaces cluttered top-bar boxes!) */}
                        <div className="pt-1.5 border-t border-black/6 dark:border-white/[0.07] space-y-2 px-1">
                          <div className="flex items-center justify-between px-1.5">
                            <span className="text-[11px] text-zinc-500 inline-flex items-center gap-1.5">
                              <Globe className="w-3 h-3" />
                              {L('Sprache')}
                            </span>
                            <div className="flex items-center gap-0.5">
                              {LANGUAGES.map((l) => (
                                <button
                                  key={l}
                                  type="button"
                                  onClick={() => setLanguage(l)}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                                    language === l
                                      ? 'bg-violet-600 text-white'
                                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                                  }`}
                                >
                                  {l}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              hapticTap('light');
                              toggleTheme();
                            }}
                            className="w-full flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/[0.06] text-xs font-medium cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
                              {theme === 'dark' ? (
                                <Sun className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                <Moon className="w-3.5 h-3.5 text-violet-500" />
                              )}
                              {theme === 'dark' ? L('Helles Design') : L('Dunkles Design')}
                            </span>
                            <span className="text-[10px] text-zinc-500 uppercase">{theme}</span>
                          </button>
                        </div>

                        <div className="pt-1 border-t border-black/6 dark:border-white/[0.07]">
                          <button
                            type="button"
                            onClick={async () => {
                              setAccountMenuOpen(false);
                              await logout();
                              navigate('/');
                            }}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            {t.nav.logout}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              /* Logged-out Guest Controls — Zero-Overflow Mobile + Full Desktop Controls */
              <div className="flex items-center gap-1.5 sm:gap-2">
                {/* Language + Theme (+ Mobile Register) Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setGuestLangOpen((v) => !v);
                      setCityMenuOpen(false);
                    }}
                    aria-label={L('Sprache')}
                    className={`h-8 sm:h-9 w-8 sm:w-auto sm:px-2.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      isHeroTransparent
                        ? 'text-zinc-200 hover:bg-white/10'
                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">{language.toUpperCase()}</span>
                  </button>
                  {guestLangOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setGuestLangOpen(false)} />
                      <div className="absolute right-0 mt-2 w-52 sm:w-44 rounded-2xl bg-white dark:bg-[#0F0F18]/98 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-2xl p-2 z-50 space-y-1.5">
                        <div className="px-2 pt-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                          {L('Sprache')}
                        </div>
                        <div className="space-y-0.5">
                          {LANGUAGES.map((l) => (
                            <button
                              key={l}
                              type="button"
                              onClick={() => {
                                setLanguage(l);
                                setGuestLangOpen(false);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${
                                language === l
                                  ? 'bg-violet-600 text-white'
                                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'
                              }`}
                            >
                              <span>{LANGUAGE_META[l].native}</span>
                              <span className="text-[10px] opacity-70 uppercase">{l}</span>
                            </button>
                          ))}
                        </div>

                        {/* Mobile-only Theme + Register shortcuts so mobile header never overflows */}
                        <div className="sm:hidden pt-1.5 border-t border-black/6 dark:border-white/[0.07] space-y-1">
                          <button
                            type="button"
                            onClick={() => {
                              hapticTap('light');
                              toggleTheme();
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/[0.06] text-xs font-medium cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                              {theme === 'dark' ? (
                                <Sun className="w-3.5 h-3.5 text-amber-400" />
                              ) : (
                                <Moon className="w-3.5 h-3.5 text-violet-500" />
                              )}
                              {theme === 'dark' ? L('Helles Design') : L('Dunkles Design')}
                            </span>
                          </button>
                          <Link
                            to="/register"
                            onClick={() => setGuestLangOpen(false)}
                            className="w-full flex items-center justify-center px-2.5 py-2 rounded-xl bg-violet-600/15 text-violet-600 dark:text-violet-300 hover:bg-violet-600 hover:text-white text-xs font-semibold transition-colors"
                          >
                            {t.nav.register}
                          </Link>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Desktop Theme Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    hapticTap('light');
                    toggleTheme();
                  }}
                  aria-label="Theme wechseln"
                  className={`hidden sm:flex w-9 h-9 rounded-full items-center justify-center cursor-pointer transition-colors ${
                    isHeroTransparent
                      ? 'text-zinc-200 hover:bg-white/10'
                      : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Mobile Single Primary CTA (fits cleanly on 360px+ with zero clipping!) */}
                <Link
                  to="/login"
                  className="sm:hidden h-8 px-3 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center whitespace-nowrap transition-colors"
                >
                  {t.nav.login}
                </Link>

                {/* Desktop Anmelden + Registrieren */}
                <Link
                  to="/login"
                  className={`hidden sm:inline-flex h-9 px-3 rounded-full text-xs font-semibold items-center whitespace-nowrap transition-colors ${
                    isHeroTransparent
                      ? 'text-zinc-100 hover:bg-white/10'
                      : 'text-zinc-700 dark:text-zinc-200 hover:bg-black/5 dark:hover:bg-white/[0.07]'
                  }`}
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex h-9 px-4 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold items-center whitespace-nowrap transition-colors"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main
        className={
          isFullBleedPage
            ? 'flex-1 w-full'
            : isAuthRoute
              ? 'flex-1 flex items-center justify-center px-3 sm:px-6 py-4'
              : 'flex-1 container-wide px-3 sm:px-6 lg:px-10 2xl:px-14 py-4 sm:py-6 lg:py-8'
        }
      >
        {children}
      </main>

      {/* Editorial Footer (Omitted on full-viewport spatial app workspaces & auth screens!) */}
      {!isMapFullscreen && !isDiscoverRoute && !isVenueDetailRoute && !isAuthRoute && (
        <footer className="hidden md:block border-t border-black/8 dark:border-white/[0.07] mt-16">
          <div className="container-wide px-4 sm:px-6 lg:px-10 2xl:px-14 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <div className="flex items-center gap-3">
              <ClubifyLogo size="sm" animated={false} />
              <span>© {new Date().getFullYear()} · Nightlife, Events &amp; VIP Austria</span>
            </div>
            <div className="flex items-center gap-6 font-semibold">
              <Link to="/clubs" className="hover:text-violet-400">
                {t.ui.nav.clubs}
              </Link>
              <Link to="/bars" className="hover:text-violet-400">
                {t.ui.nav.bars}
              </Link>
              <Link to="/events" className="hover:text-violet-400">
                {t.nav.events}
              </Link>
              <Link to="/alliance" className="hover:text-violet-400">
                {t.ui.nav.alliance}
              </Link>
              <Link to="/apply" className="hover:text-violet-400">
                {t.ui.nav.becomePartner}
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Clean 4-Item Floating Mobile App Dock */}
      <nav className="md:hidden fixed bottom-2.5 inset-x-2.5 z-40 pb-[var(--safe-bottom)]">
        <div className="grid grid-cols-4 h-[58px] rounded-2xl bg-white/95 dark:bg-[#0C0C15]/95 backdrop-blur-2xl border border-black/10 dark:border-white/12 shadow-[0_14px_40px_rgba(0,0,0,0.42)] px-1">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.matchDeals
              ? isDealsActive
              : tab.matchDiscover
                ? isDiscoverRoute && !isDealsActive
                : tab.exact
                  ? location.pathname === tab.to
                  : location.pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                onClick={() => hapticTap('light')}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] leading-none font-bold transition-all rounded-xl my-1 px-0.5 ${
                  active
                    ? 'text-violet-600 dark:text-white bg-violet-500/12 dark:bg-white/10'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap tracking-tight">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
