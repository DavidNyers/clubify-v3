import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  User,
  Ticket,
  Armchair,
  Heart,
  Bell,
  Zap,
  Settings,
  CheckCheck,
  MapPin,
  LogOut,
  Split,
  Smartphone,
  LayoutDashboard,
  ArrowRight,
  Copy,
  Check,
  QrCode,
  Calendar,
  Star,
  Gift,
} from 'lucide-react';
import {
  formatEur,
  localizeClubifyPhrase,
  type BookingDTO,
  type NotificationDTO,
  type VenueListItemDTO,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';
import { TicketsPage } from './TicketsPage';
import { SettingsPage } from './SettingsPage';
import { AlliancePage } from './AlliancePage';
import { WalletPassModal } from '../components/WalletPassModal';
import { getRoleDashboardPath, isStaffOrPartnerRole } from '../components/AppShell';

type ProfileTab =
  | 'overview'
  | 'tickets'
  | 'reservations'
  | 'alliance'
  | 'favorites'
  | 'notifications'
  | 'settings';

const CROWD_DOT: Record<string, string> = {
  chill: 'bg-emerald-400',
  busy: 'bg-amber-400',
  packed: 'bg-orange-400',
  full: 'bg-rose-500',
};

export function ProfilePage() {
  const { user, logout, locale, language, toast, t } = useApp();
  const L = (s: string | null | undefined) => localizeClubifyPhrase(s, language);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [walletOpen, setWalletOpen] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);

  const tabParam = (searchParams.get('tab') as ProfileTab) || 'overview';
  const activeTab: ProfileTab = [
    'overview',
    'tickets',
    'reservations',
    'alliance',
    'favorites',
    'notifications',
    'settings',
  ].includes(tabParam)
    ? tabParam
    : 'overview';

  const setTab = (next: ProfileTab) => {
    hapticTap('light');
    setSearchParams({ tab: next });
  };

  const { data: bookingsData } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => apiFetch<{ bookings: BookingDTO[] }>('/api/v1/bookings'),
    enabled: Boolean(user),
  });

  const { data: resData } = useQuery({
    queryKey: ['profile-reservations'],
    queryFn: () => apiFetch<{ reservations: any[] }>('/api/v1/tables/my-reservations'),
    enabled: Boolean(user),
  });

  const { data: splitsData } = useQuery({
    queryKey: ['profile-splits'],
    queryFn: () => apiFetch<{ splits: any[] }>('/api/v1/social/my-splits'),
    enabled: Boolean(user),
  });

  const { data: favData } = useQuery({
    queryKey: ['profile-favorites'],
    queryFn: () => apiFetch<{ venues: VenueListItemDTO[] }>('/api/v1/venues?favoritesOnly=true'),
    enabled: Boolean(user),
  });

  const { data: notifData } = useQuery({
    queryKey: ['profile-notifications'],
    queryFn: () =>
      apiFetch<{ notifications: NotificationDTO[]; unreadCount: number }>('/api/v1/public/notifications'),
    enabled: Boolean(user),
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/public/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => {
      toast(L('Alle Benachrichtigungen gelesen.'), 'success');
      qc.invalidateQueries({ queryKey: ['profile-notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-16 text-center rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-8 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-violet-600/15 text-violet-400 flex items-center justify-center mx-auto">
          <User className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold font-display">{t.ui.profile.title}</h1>
        <p className="text-sm text-zinc-500">{t.ui.profile.loginPrompt}</p>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
        >
          {t.nav.login}
        </Link>
      </div>
    );
  }

  const hasActiveAlliance = user.allianceStatus === 'active' && user.allianceTier !== 'none';
  const bookings = bookingsData?.bookings ?? [];
  const reservations = resData?.reservations ?? [];
  const splits = splitsData?.splits ?? [];
  const favorites = favData?.venues ?? [];
  const notifications = notifData?.notifications ?? [];
  const unreadCount = notifData?.unreadCount ?? 0;

  const tabs: Array<{ id: ProfileTab; label: string; icon: any; badge?: number }> = [
    { id: 'overview', label: t.ui.profile.overview, icon: User },
    { id: 'tickets', label: t.ui.profile.tickets, icon: Ticket, badge: bookings.length || undefined },
    {
      id: 'reservations',
      label: t.ui.profile.tablesAndSplits,
      icon: Armchair,
      badge: reservations.length + splits.length || undefined,
    },
    { id: 'alliance', label: t.ui.profile.alliancePass, icon: Zap },
    { id: 'favorites', label: t.ui.profile.favorites, icon: Heart, badge: favorites.length || undefined },
    { id: 'notifications', label: t.ui.profile.notifications, icon: Bell, badge: unreadCount || undefined },
    { id: 'settings', label: t.ui.profile.settings, icon: Settings },
  ];

  const handleCopyReferral = () => {
    if (!user.referralCode) return;
    navigator.clipboard?.writeText(user.referralCode).catch(() => {});
    setCopiedRef(true);
    toast(L('Empfehlungscode kopiert!'), 'success');
    setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-16 lg:pb-8">
      {/* ═══════════════════════════════════════════════════════════════════════
          LEFT RAIL: Member Identity + Vertical Navigation + Referral Code
         ═══════════════════════════════════════════════════════════════════════ */}
      <aside className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-24">
        {/* Member Identity Card */}
        <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-4">
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-violet-600/20 border border-violet-500/35 text-violet-600 dark:text-violet-300 text-lg font-bold font-display flex items-center justify-center shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold font-display text-zinc-950 dark:text-white truncate">
                {user.name}
              </h1>
              <p className="text-xs text-zinc-500 truncate">{user.email}</p>
              {hasActiveAlliance && (
                <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/12 border border-amber-400/25 text-amber-500 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wider">
                  <Zap className="w-2.5 h-2.5 fill-current" />
                  Alliance {user.allianceTier}
                </span>
              )}
            </div>
          </div>

          {/* Compact Action Buttons */}
          <div className="space-y-2 pt-3 border-t border-black/6 dark:border-white/[0.07]">
            {hasActiveAlliance && (
              <button
                type="button"
                onClick={() => setWalletOpen(true)}
                className="w-full py-2 px-3 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.08] dark:hover:bg-white/[0.09] border border-black/8 dark:border-white/[0.08] text-xs font-semibold text-zinc-800 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-violet-400" />
                {t.ui.profile.walletBtn}
              </button>
            )}

            {isStaffOrPartnerRole(user.role) && (
              <Link
                to={getRoleDashboardPath(user.role)}
                className="w-full py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {t.ui.profile.businessCockpit}
              </Link>
            )}
          </div>
        </div>

        {/* Navigation Menu: Vertical on Desktop, Clean Horizontal Pills on Mobile */}
        <nav className="hidden lg:block rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-2 space-y-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.05] hover:text-zinc-950 dark:hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : tab.id === 'alliance' ? 'text-amber-400' : ''}`} />
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}

          <div className="pt-1 mt-1 border-t border-black/6 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t.nav.logout}
            </button>
          </div>
        </nav>

        {/* Mobile Horizontal Tab Bar */}
        <div className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-violet-500/15 text-violet-400'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Referral Invite Mini-Card */}
        {user.referralCode && (
          <div className="hidden lg:block rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white">
              <Gift className="w-3.5 h-3.5 text-amber-400" />
              {L('Freunde einladen')}
            </div>
            <p className="text-[11px] text-zinc-500 leading-snug">
              {L('Teile deinen Code für VIP-Vorteile & gemeinsame Tisch-Splits.')}
            </p>
            <button
              type="button"
              onClick={handleCopyReferral}
              className="w-full px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.08] dark:hover:bg-white/[0.08] border border-black/8 dark:border-white/[0.08] flex items-center justify-between text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100 cursor-pointer transition-colors"
            >
              <span>{user.referralCode}</span>
              {copiedRef ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-zinc-400" />
              )}
            </button>
          </div>
        )}
      </aside>

      {/* ═══════════════════════════════════════════════════════════════════════
          RIGHT CONTENT AREA: Rich Member Hub
         ═══════════════════════════════════════════════════════════════════════ */}
      <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
        {/* OVERVIEW TAB — Rich, Live, Zero Empty Space */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Compact 4-KPI Strip */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5">
              {[
                {
                  tab: 'tickets' as ProfileTab,
                  icon: Ticket,
                  label: t.ui.profile.tickets,
                  value: String(bookings.length),
                  sub: L('QR-Pässe & Buchungen'),
                  iconCls: 'text-violet-400',
                },
                {
                  tab: 'reservations' as ProfileTab,
                  icon: Armchair,
                  label: t.ui.profile.tablesAndSplits,
                  value: String(reservations.length + splits.length),
                  sub: L('Tische & Bill-Splits'),
                  iconCls: 'text-zinc-300',
                },
                {
                  tab: 'favorites' as ProfileTab,
                  icon: Heart,
                  label: t.ui.profile.savedVenues,
                  value: String(favorites.length),
                  sub: L('Gespeicherte Locations'),
                  iconCls: 'text-violet-400',
                },
                {
                  tab: 'notifications' as ProfileTab,
                  icon: Bell,
                  label: t.ui.profile.notifications,
                  value: String(unreadCount),
                  sub: L('Ungelesene Meldungen'),
                  iconCls: 'text-amber-400',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.tab}
                    type="button"
                    onClick={() => setTab(card.tab)}
                    className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] hover:border-violet-500/40 p-4 text-left transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 truncate">
                        {card.label}
                      </span>
                      <Icon className={`w-4 h-4 shrink-0 ${card.iconCls}`} />
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-display text-zinc-950 dark:text-white mt-2">
                      {card.value}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5 truncate group-hover:text-violet-400 transition-colors">
                      {card.sub} →
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 2-Column Rich Hub Body */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* Left 7 Cols: Upcoming Tickets + Saved Favorites */}
              <div className="xl:col-span-7 space-y-5">
                {/* Upcoming Tickets & Bookings */}
                <section className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-violet-400" />
                      {L('Deine nächsten Tickets')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('tickets')}
                      className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                    >
                      {L('Alle ansehen')} →
                    </button>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-dashed border-black/10 dark:border-white/[0.09] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {L('Noch keine aktiven Tickets')}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {L('Entdecke kommende Events und sichere dir deinen QR-Pass.')}
                        </p>
                      </div>
                      <Link
                        to="/events"
                        className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        {L('Events entdecken')}
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {bookings.slice(0, 3).map((b) => (
                        <Link
                          key={b.id}
                          to={`/tickets/${b.id}`}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.06] hover:border-violet-500/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">
                              {b.eventTitle || b.bottlePackageName || b.venueName}
                            </div>
                            <div className="text-xs text-zinc-500 mt-0.5 truncate">
                              {b.venueName} · {b.quantity}× ·{' '}
                              {b.eventStartTime
                                ? new Date(b.eventStartTime).toLocaleDateString(locale, {
                                    weekday: 'short',
                                    day: '2-digit',
                                    month: 'short',
                                  })
                                : new Date(b.createdAt).toLocaleDateString(locale)}
                            </div>
                          </div>
                          <span className="px-2.5 py-1.5 rounded-lg bg-violet-600/15 text-violet-500 dark:text-violet-300 text-xs font-semibold inline-flex items-center gap-1 shrink-0">
                            <QrCode className="w-3.5 h-3.5" />
                            QR
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>

                {/* Saved Favorite Venues */}
                <section className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-semibold text-base text-zinc-950 dark:text-white flex items-center gap-2">
                      <Heart className="w-4 h-4 text-violet-400" />
                      {t.ui.profile.savedVenues}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('favorites')}
                      className="text-xs font-semibold text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                    >
                      {L('Alle ansehen')} →
                    </button>
                  </div>

                  {favorites.length === 0 ? (
                    <div className="rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-dashed border-black/10 dark:border-white/[0.09] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {L('Noch keine Favoriten gespeichert')}
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {L('Tippe bei Clubs oder Bars auf das Herz, um sie hier schnell wiederzufinden.')}
                        </p>
                      </div>
                      <Link
                        to="/venues"
                        className="px-3.5 py-2 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] hover:bg-violet-600 hover:text-white text-zinc-900 dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center transition-colors"
                      >
                        {L('Entdecken')}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {favorites.slice(0, 4).map((v) => (
                        <Link
                          key={v.id}
                          to={`/venues/${v.slug}`}
                          className="group flex items-center gap-3 p-2.5 rounded-xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/6 dark:border-white/[0.07] hover:border-violet-500/40 transition-colors"
                        >
                          <div className="w-14 h-14 rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                            {v.coverImageUrl && (
                              <img
                                src={v.coverImageUrl}
                                alt={v.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">
                              {v.name}
                            </div>
                            <div className="text-[11px] text-zinc-500 truncate">
                              {v.city} · {v.address}
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[10px] text-zinc-400">
                              <span className="inline-flex items-center gap-1">
                                <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
                                {t.ui.crowd[v.crowdLevel]}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-zinc-300">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                {v.averageRating > 0 ? v.averageRating.toFixed(1) : '5.0'}
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right 5 Cols: Live Digital Metallic Alliance VIP Pass + Recent Notifications */}
              <div className="xl:col-span-5 space-y-5">
                {/* Digital Alliance VIP Card */}
                <section className="rounded-2xl bg-gradient-to-br from-[#171722] via-[#101018] to-[#0A0A10] border border-white/[0.12] p-5 text-white space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      Clubify Alliance
                    </span>
                    {hasActiveAlliance ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {user.allianceTier}
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase tracking-wider text-zinc-500">VIP Pass</span>
                    )}
                  </div>

                  {hasActiveAlliance ? (
                    <>
                      <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-xl bg-white shrink-0 shadow-lg">
                          <QRCodeSVG value={`ALLIANCE:${user.id}`} size={96} />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="font-display font-bold text-base truncate">{user.name}</div>
                          <div className="text-[11px] font-mono text-zinc-400">ALLIANCE:{user.id}</div>
                          <div className="text-[11px] text-zinc-400">
                            {user.allianceExpiration
                              ? `${L('Gültig bis')} ${new Date(user.allianceExpiration).toLocaleDateString(locale)}`
                              : L('Aktiv & bereit')}
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setWalletOpen(true)}
                          className="py-2 px-3 rounded-xl bg-white text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          Wallet
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('alliance')}
                          className="py-2 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          {L('Vorteile')}
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {L('Freier Eintritt, Fast-Lane Zugang und Welcome-Drinks in 50+ Clubs & Bars mit einem digitalen QR-Pass.')}
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('alliance')}
                        className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        {L('Alliance entdecken')}
                      </button>
                    </div>
                  )}
                </section>

                {/* Recent Notifications Preview */}
                <section className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display font-semibold text-sm text-zinc-950 dark:text-white flex items-center gap-2">
                      <Bell className="w-4 h-4 text-amber-400" />
                      {t.ui.profile.notifications}
                    </h2>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => readAllMutation.mutate()}
                        className="text-[11px] font-semibold text-violet-500 dark:text-violet-300 hover:underline cursor-pointer"
                      >
                        {L('Alle gelesen')}
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-2">{L('Keine Meldungen vorhanden.')}</p>
                  ) : (
                    <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                      {notifications.slice(0, 3).map((n) => (
                        <div key={n.id} className="py-2.5 flex items-start gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              !n.read ? 'bg-violet-500' : 'bg-zinc-400/30 dark:bg-white/15'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-zinc-900 dark:text-white line-clamp-1">
                              {L(n.title)}
                            </div>
                            <div className="text-[11px] text-zinc-500 line-clamp-1 mt-0.5">{L(n.message)}</div>
                          </div>
                          <span className="text-[10px] text-zinc-500 shrink-0">
                            {new Date(n.createdAt).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {/* TICKETS TAB */}
        {activeTab === 'tickets' && <TicketsPage />}

        {/* RESERVATIONS & SPLITS TAB */}
        {activeTab === 'reservations' && (
          <div className="space-y-6">
            <div className="space-y-3.5">
              <h2 className="text-lg font-bold font-display">{L('Meine Tischreservierungen')}</h2>
              {!reservations.length ? (
                <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-8 text-center space-y-3">
                  <p className="text-sm text-zinc-500">{L('Noch keine Tischreservierungen.')}</p>
                  <Link
                    to="/venues"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
                  >
                    {L('Clubs & Bars ansehen')}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reservations.map((r: any) => (
                    <div
                      key={r.id}
                      className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-4 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-500 text-[10px] font-bold uppercase">
                          {r.status}
                        </span>
                        <div className="font-bold text-base truncate">{r.venueName}</div>
                        <div className="text-xs text-zinc-500">
                          {r.reservedDate} · {r.reservedTime} · {r.guestCount} {L('Gäste')}
                        </div>
                      </div>
                      <div className="p-2 bg-white rounded-xl border border-zinc-200 shrink-0">
                        <QRCodeSVG value={r.qrCodeToken} size={68} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {splits.length > 0 && (
              <div className="space-y-3.5">
                <h2 className="text-lg font-bold font-display flex items-center gap-2">
                  <Split className="w-4 h-4 text-violet-400" />
                  {L('Meine VIP Table Splits')}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {splits.map((sp: any) => (
                    <Link
                      key={sp.id}
                      to={`/split/${sp.token}`}
                      className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] hover:border-violet-500/45 p-4 transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-violet-400">{sp.venueName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[11px]">
                          {sp.paidCount}/{sp.splitCount} {L('bezahlt')}
                        </span>
                      </div>
                      <div className="font-semibold text-sm">{sp.title}</div>
                      <div className="text-xs text-zinc-500">
                        {formatEur(sp.perPersonCents, locale)} {L('pro Person')} · {L('Link teilen')} →
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ALLIANCE TAB */}
        {activeTab === 'alliance' && <AlliancePage />}

        {/* FAVORITES TAB */}
        {activeTab === 'favorites' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold font-display">
              {t.ui.profile.savedVenues} ({favorites.length})
            </h2>
            {!favorites.length ? (
              <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-10 text-center space-y-3">
                <p className="text-sm text-zinc-500">{L('Noch keine Favoriten gespeichert.')}</p>
                <Link
                  to="/venues"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
                >
                  {L('Locations entdecken')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {favorites.map((v) => (
                  <Link
                    key={v.id}
                    to={`/venues/${v.slug}`}
                    className="group rounded-2xl overflow-hidden bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] hover:border-violet-500/40 transition-colors"
                  >
                    <div className="relative h-36 bg-zinc-900 overflow-hidden">
                      {v.coverImageUrl && (
                        <img
                          src={v.coverImageUrl}
                          alt={v.name}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      )}
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/70 text-[10px] font-medium text-white">
                        <span className={`w-1.5 h-1.5 rounded-full ${CROWD_DOT[v.crowdLevel] || 'bg-emerald-400'}`} />
                        {t.ui.crowd[v.crowdLevel]}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">{v.name}</div>
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-zinc-300 shrink-0">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {v.averageRating > 0 ? v.averageRating.toFixed(1) : '5.0'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-500 inline-flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-violet-400 shrink-0" />
                        {v.address}, {v.city}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold font-display">{t.ui.profile.notifications}</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => readAllMutation.mutate()}
                  className="px-3.5 py-2 rounded-xl bg-violet-600/15 hover:bg-violet-600 text-violet-500 dark:text-violet-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  {L('Alle gelesen')}
                </button>
              )}
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] divide-y divide-black/6 dark:divide-white/[0.06] overflow-hidden">
              {!notifications.length ? (
                <p className="p-8 text-center text-sm text-zinc-500">{L('Keine Meldungen vorhanden.')}</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 flex items-start justify-between gap-3 ${!n.read ? 'bg-violet-500/[0.05]' : ''}`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          !n.read ? 'bg-violet-500' : 'bg-zinc-400/30 dark:bg-white/15'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-zinc-950 dark:text-white">{L(n.title)}</div>
                        <div className="text-xs text-zinc-500 mt-0.5">{L(n.message)}</div>
                      </div>
                    </div>
                    <span className="text-[11px] text-zinc-500 shrink-0">
                      {new Date(n.createdAt).toLocaleDateString(locale)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && <SettingsPage />}
      </div>

      <WalletPassModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        kind="alliance"
        title={`Clubify Alliance ${user.allianceTier.toUpperCase()}`}
        subtitle="VIP-Mitgliedschaft · Freier Eintritt & Fast Lane"
        holderName={user.name}
        qrValue={`ALLIANCE:${user.id}`}
        dateLabel={user.allianceExpiration ? new Date(user.allianceExpiration).toLocaleDateString(locale) : 'Aktiv'}
        locationLabel="allen Clubify Partner-Venues"
        badge={user.allianceTier}
      />
    </div>
  );
}
