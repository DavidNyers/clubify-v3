import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  MapPin,
  ClipboardList,
  Building2,
  ShieldAlert,
  BarChart3,
  Receipt,
  CreditCard,
  Zap,
  AlertTriangle,
  ScrollText,
  Music2,
  Wine,
  Calendar,
  Armchair,
  Sparkles,
  ListChecks,
  TrendingUp,
  QrCode,
  Flame,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  ExternalLink,
  Share2,
  Eye,
  Sliders,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { LANGUAGE_META, LANGUAGES, type ExtraTranslations, type UserRole } from '@clubify/shared';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';
import { AdminGlobalSearch } from './admin/AdminGlobalSearch';
import { ClubifyLogo } from './ClubifyLogo';
import { CustomSelect } from './ui/CustomSelect';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const ADMIN_PREVIEW_ROLES = [
  { id: 'admin', label: 'Admin Console', path: '/dashboard/admin' },
  { id: 'moderator', label: 'Moderation Desk', path: '/dashboard/moderator' },
  { id: 'club_owner', label: 'Club Cockpit', path: '/dashboard/club-owner' },
  { id: 'bar_owner', label: 'Bar Cockpit', path: '/dashboard/bar-owner' },
  { id: 'event_manager', label: 'Event Manager', path: '/dashboard/event-manager' },
  { id: 'bouncer', label: 'Door Scanner', path: '/dashboard/bouncer' },
  { id: 'promoter', label: 'Promoter Hub', path: '/dashboard/promoter' },
  { id: 'user', label: 'Guest Profile (/profile)', path: '/profile' },
] as const;

export function getNavForRole(
  role: UserRole,
  d: ExtraTranslations['dashboard'],
  systemSettingsLabel = 'System & Settings'
): { title: string; basePath: string; items: SidebarNavItem[] } {
  switch (role) {
    case 'admin':
      return {
        title: 'Admin Console',
        basePath: '/dashboard/admin',
        items: [
          { to: '/dashboard/admin', label: d.overview, icon: LayoutDashboard, end: true },
          { to: '/dashboard/admin/users', label: d.usersCrud, icon: Users },
          { to: '/dashboard/admin/live-map', label: d.liveMonitor, icon: MapPin },
          { to: '/dashboard/admin/applications', label: d.applications, icon: ClipboardList },
          { to: '/dashboard/admin/venues', label: d.venuesEvents, icon: Building2 },
          { to: '/dashboard/admin/moderation', label: d.moderation, icon: ShieldAlert },
          { to: '/dashboard/admin/analytics', label: d.analytics, icon: BarChart3 },
          { to: '/dashboard/admin/accounting', label: d.accounting, icon: Receipt },
          { to: '/dashboard/admin/payments', label: d.payments, icon: CreditCard },
          { to: '/dashboard/admin/alliance', label: d.allianceAdmin, icon: Zap },
          { to: '/dashboard/admin/fraud', label: d.fraud, icon: AlertTriangle },
          { to: '/dashboard/admin/audit', label: d.auditLog, icon: ScrollText },
          { to: '/dashboard/admin/settings', label: systemSettingsLabel, icon: Settings },
        ],
      };
    case 'moderator':
      return {
        title: 'Moderation Desk',
        basePath: '/dashboard/moderator',
        items: [
          { to: '/dashboard/moderator', label: d.overview, icon: LayoutDashboard, end: true },
          { to: '/dashboard/moderator/moderation', label: d.moderation, icon: ShieldAlert },
          { to: '/dashboard/moderator/venues', label: d.venuesEvents, icon: Building2 },
          { to: '/dashboard/moderator/live-map', label: d.liveMonitor, icon: MapPin },
        ],
      };
    case 'club_owner':
      return {
        title: 'Club Cockpit',
        basePath: '/dashboard/club-owner',
        items: [
          { to: '/dashboard/club-owner', label: d.overview, icon: LayoutDashboard, end: true },
          { to: '/dashboard/club-owner/venue', label: d.myClubStaff, icon: Sliders },
          { to: '/dashboard/club-owner/tables', label: d.tableMgmt, icon: Armchair },
          { to: '/dashboard/club-owner/events', label: d.eventsRequests, icon: Calendar },
          { to: '/dashboard/club-owner/deals', label: d.dealsAndHappyHour, icon: Sparkles },
          { to: '/dashboard/club-owner/waitlist', label: d.waitlist, icon: ListChecks },
          { to: '/dashboard/club-owner/bookings', label: d.bookingsRevenue, icon: TrendingUp },
          { to: '/dashboard/club-owner/alliance', label: d.allianceBoosts, icon: Zap },
        ],
      };
    case 'bar_owner':
      return {
        title: 'Bar Cockpit',
        basePath: '/dashboard/bar-owner',
        items: [
          { to: '/dashboard/bar-owner', label: d.overview, icon: LayoutDashboard, end: true },
          { to: '/dashboard/bar-owner/venue', label: d.myBarStaff, icon: Wine },
          { to: '/dashboard/bar-owner/tables', label: d.tableMgmt, icon: Armchair },
          { to: '/dashboard/bar-owner/deals', label: d.dealsAndHappyHour, icon: Sparkles },
          { to: '/dashboard/bar-owner/events', label: d.eventsRequests, icon: Calendar },
          { to: '/dashboard/bar-owner/bookings', label: d.bookingsRevenue, icon: TrendingUp },
          { to: '/dashboard/bar-owner/alliance', label: d.allianceBoosts, icon: Zap },
        ],
      };
    case 'event_manager':
      return {
        title: 'Event Manager',
        basePath: '/dashboard/event-manager',
        items: [
          { to: '/dashboard/event-manager', label: d.overview, icon: LayoutDashboard, end: true },
          { to: '/dashboard/event-manager/events', label: d.eventsRequests, icon: Calendar },
          { to: '/dashboard/event-manager/waitlist', label: d.waitlist, icon: ListChecks },
          { to: '/dashboard/event-manager/bookings', label: d.bookingsRevenue, icon: TrendingUp },
        ],
      };
    case 'bouncer':
      return {
        title: 'Door & Check-in',
        basePath: '/dashboard/bouncer',
        items: [
          { to: '/dashboard/bouncer', label: d.ticketScanner, icon: QrCode, end: true },
          { to: '/dashboard/bouncer/alliance', label: d.allianceScanner, icon: Zap },
          { to: '/dashboard/bouncer/crowd', label: d.crowdMeter, icon: Flame },
        ],
      };
    case 'promoter':
    default:
      return {
        title: 'Promoter Hub',
        basePath: '/dashboard/promoter',
        items: [
          { to: '/dashboard/promoter', label: d.affiliateLinks, icon: Share2, end: true },
        ],
      };
  }
}

export function DashboardShell({
  roleOverride,
  viewportLocked = false,
  children,
}: {
  roleOverride?: UserRole;
  viewportLocked?: boolean;
  children: React.ReactNode;
}) {
  const { user, logout, theme, toggleTheme, language, setLanguage, t } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const effectiveRole: UserRole = roleOverride || user?.role || 'admin';
  const nav = getNavForRole(effectiveRole, t.ui.dashboard, t.admin.common.systemSettings);
  const isAdmin = user?.role === 'admin';
  const isAdminPreviewing = isAdmin && effectiveRole !== 'admin';

  const currentPreviewValue =
    ADMIN_PREVIEW_ROLES.find((r) => location.pathname.startsWith(r.path))?.path || '/dashboard/admin';

  const sidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-black/8 dark:border-white/[0.07] shrink-0">
        <Link to="/" className="inline-flex items-center min-w-0">
          <ClubifyLogo
            size="sm"
            showWordmark={!collapsed || isMobile}
            subtitle={!collapsed || isMobile ? nav.title : undefined}
          />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Menü schließen"
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Sidebar erweitern' : 'Sidebar einklappen'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav Links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {isMobile && isAdmin && (
          <div className="pb-2.5 mb-2 border-b border-black/8 dark:border-white/[0.07]">
            <CustomSelect
              value={currentPreviewValue}
              onChange={(val) => {
                setMobileOpen(false);
                navigate(val);
              }}
              ariaLabel="Dashboard wechseln"
              variant="accent"
              size="sm"
              className="w-full"
              options={ADMIN_PREVIEW_ROLES.map((r) => ({ value: r.path, label: r.label }))}
            />
          </div>
        )}
        {nav.items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => {
                hapticTap('light');
                setMobileOpen(false);
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? 'club-gradient text-white shadow-lg shadow-violet-500/25'
                    : 'text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5'
                }`
              }
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom User & Back to Site */}
      <div className="p-3 border-t border-black/8 dark:border-white/[0.07] space-y-2 shrink-0">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/5"
        >
          <ExternalLink className="w-4 h-4 shrink-0 text-violet-500" />
          {(!collapsed || isMobile) && <span>{t.ui.nav.backToSite}</span>}
        </Link>

        {user && (!collapsed || isMobile) && (
          <Link
            to="/profile"
            className="block px-3 py-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/5 hover:border-violet-500/30"
          >
            <div className="text-xs font-bold truncate">{user.name}</div>
            <div className="text-[11px] text-zinc-500 truncate">{user.email}</div>
          </Link>
        )}

        <button
          type="button"
          aria-label="Abmelden"
          title="Abmelden"
          onClick={async () => {
            await logout();
            navigate('/');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>{t.nav.logout}</span>}
        </button>
      </div>
    </div>
  );

  const canGlobalSearch = user?.role === 'admin' || user?.role === 'moderator';
  const adminSearchNav = getNavForRole(
    user?.role === 'moderator' ? 'moderator' : 'admin',
    t.ui.dashboard,
    t.admin.common.systemSettings
  ).items;

  return (
    <div
      className={`flex overflow-x-clip bg-[#F7F7FB] dark:bg-[#050508] text-zinc-900 dark:text-zinc-100 ${
        viewportLocked ? 'min-h-screen lg:h-screen lg:overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Desktop Sidebar (lg+ so Mobile & Tablet get full width!) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white/95 dark:bg-[#0A0A12]/95 border-r border-black/8 dark:border-white/[0.07] transition-all duration-200 ${
          collapsed ? 'w-[70px]' : 'w-[244px]'
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full bg-white dark:bg-[#0A0A12] border-r border-black/10 dark:border-white/10 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content (Fluid Ultrawide up to 1920px+) */}
      <div className={`flex-1 min-w-0 flex flex-col ${viewportLocked ? 'lg:h-screen lg:overflow-hidden' : ''}`}>
        {isAdminPreviewing && (
          <div className="px-4 sm:px-6 py-1.5 bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-bold flex items-center justify-between gap-3 shrink-0">
            <span className="inline-flex items-center gap-2">
              <Eye className="w-3.5 h-3.5" />
              {t.ui.dashboard.previewBanner} <strong>{nav.title}</strong>
            </span>
            <Link
              to="/dashboard/admin"
              className="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-black shrink-0"
            >
              {t.ui.dashboard.backToAdmin}
            </Link>
          </div>
        )}

        <header className="sticky top-0 z-30 h-14 shrink-0 px-3 sm:px-6 bg-white/85 dark:bg-[#06060B]/85 backdrop-blur-xl border-b border-black/8 dark:border-white/[0.07] flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1 lg:flex-initial">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Menü öffnen"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold font-display text-sm sm:text-base truncate">{nav.title}</span>
          </div>

          {canGlobalSearch && <AdminGlobalSearch navItems={adminSearchNav} />}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAdmin && (
              <div className="hidden lg:block">
                <CustomSelect
                  value={currentPreviewValue}
                  onChange={(val) => navigate(val)}
                  ariaLabel="Dashboard wechseln"
                  variant="accent"
                  size="sm"
                  menuAlign="right"
                  className="min-w-[168px]"
                  options={ADMIN_PREVIEW_ROLES.map((r) => ({ value: r.path, label: r.label }))}
                />
              </div>
            )}

            <div className="hidden sm:block">
              <CustomSelect
                value={language}
                onChange={(val) => setLanguage(val as any)}
                ariaLabel="Sprache"
                size="sm"
                menuAlign="right"
                className="min-w-[116px]"
                options={LANGUAGES.map((l) => ({
                  value: l,
                  label: `${l.toUpperCase()} · ${LANGUAGE_META[l].label}`,
                }))}
              />
            </div>
            <div className="sm:hidden">
              <CustomSelect
                value={language}
                onChange={(val) => setLanguage(val as any)}
                ariaLabel="Sprache"
                size="sm"
                menuAlign="right"
                className="w-[62px]"
                options={LANGUAGES.map((l) => ({
                  value: l,
                  label: l.toUpperCase(),
                }))}
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Theme wechseln"
              className="w-8 h-8 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center justify-center cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
            </button>

            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs font-bold hover:border-violet-500/40"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Website
            </Link>
          </div>
        </header>

        <main
          className={
            viewportLocked
              ? 'flex-1 min-h-0 flex flex-col overflow-y-auto lg:overflow-hidden p-3 sm:p-4 lg:p-5 container-wide'
              : 'flex-1 p-3 sm:p-6 lg:p-8 2xl:p-10 container-wide'
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
