import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Activity,
  Users,
  TrendingUp,
  Zap,
  ClipboardList,
  Clock,
  MapPin,
  ShieldCheck,
  Settings,
  UserPlus,
  Pencil,
  Gift,
  Ban,
  Trash2,
  Mail,
  Phone,
  Globe,
  ExternalLink,
  CheckCircle2,
  X,
} from 'lucide-react';
import { formatEur, type AuthUser, type UserRole } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import {
  AdminKpiBar,
  AdminMasterDetail,
  AdminPageHeader,
  AdminPagination,
  AdminToolbar,
  StatusBadge,
  downloadCsv,
} from './AdminUI';
import { CustomSelect } from '../ui/CustomSelect';

const ALL_ROLES: UserRole[] = [
  'admin',
  'moderator',
  'club_owner',
  'bar_owner',
  'event_manager',
  'bouncer',
  'promoter',
  'user',
];

export function AdminOverviewSection({
  data,
  allianceAdmin,
  splitVal,
  setSplitVal,
  onSaveSplit,
  savingSplit,
  onOpenUser,
}: {
  data: any;
  allianceAdmin: any;
  splitVal: number | null;
  setSplitVal: (v: number) => void;
  onSaveSplit: (v: number) => void;
  savingSplit: boolean;
  onOpenUser: (userId: number) => void;
}) {
  const { user, locale, t } = useApp();
  const ov = t.admin.overview;
  const effectiveSplit = splitVal ?? data?.revenueSplit ?? 80;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader title={ov.title} subtitle={ov.subtitle} />

      <AdminKpiBar
        items={[
          { id: 'online', label: ov.onlineNow, value: data.stats.onlineNowCount ?? 0, icon: Activity, accent: 'text-emerald-400' },
          { id: 'users', label: ov.totalUsers, value: data.stats.totalUsers, icon: Users, accent: 'text-violet-400' },
          { id: 'gross', label: ov.grossRevenue, value: formatEur(data.stats.grossRevenueCents, locale), icon: TrendingUp, accent: 'text-pink-400' },
          { id: 'pool', label: ov.alliancePool, value: formatEur(allianceAdmin?.summary?.alliancePoolCents ?? 0, locale), icon: Zap, accent: 'text-amber-400' },
          { id: 'apps', label: ov.pendingApps, value: data.stats.pendingApplicationsCount, icon: ClipboardList, accent: 'text-amber-500' },
          { id: 'avg', label: ov.avgSession, value: `${data.usageAnalytics?.avgSessionMinutes ?? 14}m`, icon: Clock, accent: 'text-cyan-400' },
        ]}
      />

      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 glass-card rounded-2xl p-4 space-y-2.5">
          <h2 className="text-sm font-bold">{ov.revenueChart}</h2>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chart}>
                <defs>
                  <linearGradient id="clubifyGrossV2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#71717a" />
                <YAxis tick={{ fontSize: 11 }} stroke="#71717a" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e0e18',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 12,
                    color: '#fff',
                  }}
                />
                <Area type="monotone" dataKey="totalEur" name={t.admin.finance.gross} stroke="#8b5cf6" fill="url(#clubifyGrossV2)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="platformEur" name={ov.platformFee} stroke="#10b981" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {user?.role === 'admin' && (
          <div className="lg:col-span-4 glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h2 className="text-base font-bold">{ov.revenueSplitTitle}</h2>
              <p className="text-xs text-zinc-500">{ov.revenueSplitHint}</p>
              <div className="flex items-end justify-between pt-1">
                <div>
                  <div className="text-[11px] uppercase text-zinc-500 font-bold">{ov.organizerShare}</div>
                  <div className="text-4xl font-black text-violet-500">{effectiveSplit}%</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] uppercase text-zinc-500 font-bold">{ov.platformFee}</div>
                  <div className="text-2xl font-bold text-emerald-500">{100 - effectiveSplit}%</div>
                </div>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={effectiveSplit}
                onChange={(e) => setSplitVal(Number(e.target.value))}
                className="w-full accent-violet-600 cursor-pointer"
              />
            </div>
            <button
              type="button"
              disabled={savingSplit}
              onClick={() => onSaveSplit(effectiveSplit)}
              className="w-full py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer"
            >
              {ov.saveSplit}
            </button>
          </div>
        )}
      </div>

      {/* Live Monitor Banner + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <Link
          to="/dashboard/admin/live-map"
          className="lg:col-span-6 rounded-2xl p-4 bg-gradient-to-r from-[#17143b] via-[#261152] to-[#121633] border border-violet-500/35 text-white flex items-center justify-between gap-4 hover:border-violet-400 transition-all"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
              <MapPin className="w-6 h-6 text-cyan-300" />
            </span>
            <div>
              <div className="text-base font-bold font-display">{ov.liveMonitorBanner}</div>
              <p className="text-xs text-zinc-300 mt-0.5">{ov.liveMonitorSub}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-black text-emerald-400">{data.stats.onlineNowCount ?? 0}</div>
            <div className="text-[10px] font-black uppercase text-emerald-300">LIVE</div>
          </div>
        </Link>

        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { to: '/dashboard/admin/applications', label: t.ui.dashboard.applications, icon: ShieldCheck, cls: 'text-pink-400 bg-pink-500/15' },
            { to: '/dashboard/admin/analytics', label: t.ui.dashboard.analytics, icon: Activity, cls: 'text-cyan-400 bg-cyan-500/15' },
            { to: '/dashboard/admin/alliance', label: t.ui.dashboard.allianceAdmin, icon: Zap, cls: 'text-amber-400 bg-amber-500/15' },
            { to: '/dashboard/admin/settings', label: t.admin.common.systemSettings, icon: Settings, cls: 'text-violet-400 bg-violet-500/15' },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.to}
                to={qa.to}
                className="glass-card rounded-2xl p-4 hover:border-violet-500/45 transition-all flex flex-col justify-between gap-2.5"
              >
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${qa.cls}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <div className="font-bold text-xs truncate">{qa.label}</div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Applications & Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="glass-card rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{ov.recentApps}</h2>
            <Link to="/dashboard/admin/applications" className="text-xs font-bold text-violet-500 hover:underline">
              {ov.inspectAll}
            </Link>
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
            {data.applications.slice(0, 5).map((app: any) => (
              <Link
                key={app.id}
                to="/dashboard/admin/applications"
                className="py-2.5 flex items-center justify-between gap-3 hover:text-violet-400 transition-colors"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{app.venueName}</div>
                  <div className="text-xs text-zinc-500 truncate">{app.contactName} · {app.locationCity}</div>
                </div>
                <StatusBadge status={app.status} />
              </Link>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{ov.recentUsers}</h2>
            <Link to="/dashboard/admin/users" className="text-xs font-bold text-violet-500 hover:underline">
              {ov.manageAll}
            </Link>
          </div>
          <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
            {(data.users as AuthUser[]).slice(0, 5).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onOpenUser(u.id)}
                className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:text-violet-400 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{u.name}</div>
                  <div className="text-xs text-zinc-500 truncate">{u.email}</div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-400 text-[10px] font-black uppercase shrink-0">
                  {u.role}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function AdminUsersSection({
  usersList,
  currentUserId,
  onCreateUser,
  onEditUser,
  onGiftAlliance,
  onCancelAlliance,
  onChangeRole,
  onToggleBan,
  onDeleteUser,
  onRefresh,
  initialSelectedId,
}: {
  usersList: AuthUser[];
  currentUserId: number;
  onCreateUser: () => void;
  onEditUser: (u: AuthUser) => void;
  onGiftAlliance: (u: AuthUser) => void;
  onCancelAlliance: (userId: number) => void;
  onChangeRole: (id: number, role: UserRole) => void;
  onToggleBan: (id: number, banned: boolean) => void;
  onDeleteUser: (id: number) => void;
  onRefresh: () => void;
  initialSelectedId?: number | null;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const tu = t.admin.users;
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'alliance' | 'banned'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'name'>('newest');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(initialSelectedId || usersList[0]?.id || null);
  const [inspectorTab, setInspectorTab] = useState<'profile' | 'activity' | 'security'>('profile');

  useEffect(() => {
    const qSelect = Number(searchParams.get('select'));
    if (qSelect) {
      setSelectedId(qSelect);
      setInspectorTab('profile');
    } else if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [searchParams, initialSelectedId]);

  const nowMs = Date.now();
  const isLive = (u: AuthUser) => Boolean(u.lastActiveAt && nowMs - new Date(u.lastActiveAt).getTime() < 15 * 60_000);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = usersList.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (statusFilter === 'live' && !isLive(u)) return false;
      if (statusFilter === 'alliance' && !(u.allianceStatus === 'active' && u.allianceTier !== 'none')) return false;
      if (statusFilter === 'banned' && !u.bannedAt) return false;
      if (q) {
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          (u.lastLocation || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [usersList, search, roleFilter, statusFilter, sortBy]);

  const pageSize = 15;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const { data: dossier, isLoading: dossierLoading } = useQuery({
    queryKey: ['admin-user-dossier', selectedId],
    queryFn: () => apiFetch<any>(`/api/v1/admin/users/${selectedId}/dossier`),
    enabled: Boolean(selectedId),
  });

  const liveCount = usersList.filter(isLive).length;
  const allianceCount = usersList.filter((u) => u.allianceStatus === 'active' && u.allianceTier !== 'none').length;
  const bannedCount = usersList.filter((u) => Boolean(u.bannedAt)).length;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={`${tu.title} (${usersList.length})`}
        subtitle={tu.subtitle}
        icon={Users}
        actions={
          <button
            type="button"
            onClick={onCreateUser}
            className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-lg shadow-violet-500/20"
          >
            <UserPlus className="w-4 h-4" />
            {tu.addUser}
          </button>
        }
      />

      <AdminKpiBar
        items={[
          { id: 'all', label: c.all, value: usersList.length, icon: Users, active: statusFilter === 'all', onClick: () => { setStatusFilter('all'); setPage(1); } },
          { id: 'live', label: t.admin.overview.onlineNow, value: liveCount, icon: Activity, accent: 'text-emerald-400', active: statusFilter === 'live', onClick: () => { setStatusFilter('live'); setPage(1); } },
          { id: 'alliance', label: tu.alliance, value: allianceCount, icon: Zap, accent: 'text-amber-400', active: statusFilter === 'alliance', onClick: () => { setStatusFilter('alliance'); setPage(1); } },
          { id: 'banned', label: c.banned, value: bannedCount, icon: Ban, accent: 'text-rose-400', active: statusFilter === 'banned', onClick: () => { setStatusFilter('banned'); setPage(1); } },
        ]}
      />

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={filtered.length}
        hasActiveFilters={Boolean(search || roleFilter !== 'all' || statusFilter !== 'all')}
        onReset={() => { setSearch(''); setRoleFilter('all'); setStatusFilter('all'); setPage(1); }}
        onRefresh={onRefresh}
        onExportCsv={() =>
          downloadCsv(
            'clubify-users.csv',
            ['ID', 'Name', 'Email', 'Role', 'Alliance', 'Location', 'Status'],
            filtered.map((u) => [u.id, u.name, u.email, u.role, u.allianceTier, u.lastLocation || '', u.bannedAt ? 'banned' : 'active'])
          )
        }
        filters={
          <>
            <CustomSelect
              value={roleFilter}
              onChange={(val) => { setRoleFilter(val); setPage(1); }}
              size="sm"
              options={[
                { value: 'all', label: c.allRoles },
                ...ALL_ROLES.map((r) => ({ value: r, label: r })),
              ]}
            />
            <CustomSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              size="sm"
              options={[
                { value: 'newest', label: c.newest },
                { value: 'name', label: c.nameAZ },
              ]}
            />
          </>
        }
      />

      <AdminMasterDetail
        list={
          <>
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                  <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                    <th className="p-2.5">{tu.user}</th>
                    <th className="p-2.5">{c.role}</th>
                    <th className="p-2.5">{tu.alliance}</th>
                    <th className="p-2.5">{tu.activity}</th>
                    <th className="p-2.5 text-right">{c.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                  {paginated.map((u) => {
                    const active = selectedId === u.id;
                    const live = isLive(u);
                    return (
                      <tr
                        key={u.id}
                        onClick={() => { setSelectedId(u.id); setInspectorTab('profile'); }}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-3.5">
                          <div className="font-bold flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${live ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'}`} />
                            <span className="truncate max-w-[180px]">{u.name}</span>
                          </div>
                          <div className="text-[11px] text-zinc-500 truncate max-w-[200px]">{u.email}</div>
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/[0.06] text-[11px] font-bold">
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {u.allianceStatus === 'active' && u.allianceTier !== 'none' ? (
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-400 text-[10px] font-black uppercase">
                              {u.allianceTier}
                            </span>
                          ) : (
                            <span className="text-zinc-500">—</span>
                          )}
                        </td>
                        <td className="p-3.5 text-xs text-zinc-500">
                          {live ? <span className="text-emerald-400 font-bold">Live</span> : u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString(locale) : '—'}
                        </td>
                        <td className="p-3.5 text-right">
                          <StatusBadge status={u.bannedAt ? 'banned' : 'active'} />
                        </td>
                      </tr>
                    );
                  })}
                  {paginated.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-xs text-zinc-500">{c.noResults}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
          </>
        }
        inspector={
          !selectedId ? null : dossierLoading || !dossier ? (
            <div className="h-72 animate-pulse rounded-xl bg-white/5" />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-2xl club-gradient text-white text-sm font-black flex items-center justify-center shrink-0">
                    {dossier.user.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-base truncate">{dossier.user.name}</div>
                    <div className="text-xs text-zinc-500 truncate">{dossier.user.email}</div>
                  </div>
                </div>
                <StatusBadge status={dossier.user.bannedAt ? 'banned' : 'active'} />
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] font-bold uppercase text-zinc-500">{tu.ltv}</div>
                  <div className="text-lg font-black text-emerald-400">{formatEur(dossier.metrics.ltvCents, locale)}</div>
                </div>
                <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] font-bold uppercase text-zinc-500">{tu.scanRate}</div>
                  <div className="text-lg font-black text-violet-400">{dossier.metrics.scanRate}%</div>
                </div>
                <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] font-bold uppercase text-zinc-500">{tu.bookingsTables}</div>
                  <div className="font-black text-sm mt-0.5">{dossier.metrics.totalBookings} / {dossier.metrics.reservationsCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] font-bold uppercase text-zinc-500">{tu.fraudReports}</div>
                  <div className="font-black text-sm text-rose-400 mt-0.5">{dossier.metrics.fraudCount} / {dossier.metrics.reportsCount}</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 bg-black/5 dark:bg-white/[0.04] p-1 rounded-xl text-[11px] font-bold">
                {(
                  [
                    { id: 'profile', label: tu.tabProfile },
                    { id: 'activity', label: tu.tabActivity },
                    { id: 'security', label: tu.tabSecurity },
                  ] as const
                ).map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setInspectorTab(tb.id)}
                    className={`py-1.5 rounded-lg cursor-pointer ${inspectorTab === tb.id ? 'club-gradient text-white' : 'text-zinc-500'}`}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>

              {inspectorTab === 'profile' && (
                <div className="space-y-3 text-xs">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase text-zinc-500">{c.role}</label>
                    <select
                      value={dossier.user.role}
                      onChange={(e) => onChangeRole(dossier.user.id, e.target.value as UserRole)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10 font-bold"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                      <div className="text-[10px] text-zinc-500 uppercase font-bold">{tu.phone}</div>
                      <div className="font-semibold truncate">{dossier.user.phone || '—'}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                      <div className="text-[10px] text-zinc-500 uppercase font-bold">{tu.lastLocation}</div>
                      <div className="font-semibold truncate">{dossier.user.lastLocation || '—'}</div>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onEditUser(dossier.user)}
                      className="flex-1 py-2 rounded-xl club-gradient text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      {tu.editProfile}
                    </button>
                    <button
                      type="button"
                      onClick={() => onGiftAlliance(dossier.user)}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 text-amber-400 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Alliance
                    </button>
                  </div>
                </div>
              )}

              {inspectorTab === 'activity' && (
                <div className="space-y-2 max-h-60 overflow-y-auto text-xs">
                  {dossier.bookings.slice(0, 6).map((b: any) => (
                    <div key={`b-${b.id}`} className="p-2.5 rounded-xl border border-black/8 dark:border-white/8 flex justify-between gap-2">
                      <span className="truncate">{b.eventTitle || b.venueName}</span>
                      <span className="font-bold shrink-0">{formatEur(b.totalAmountCents, locale)}</span>
                    </div>
                  ))}
                  {dossier.reviews.slice(0, 4).map((r: any) => (
                    <div key={`r-${r.id}`} className="p-2.5 rounded-xl border border-black/8 dark:border-white/8">
                      <div className="font-bold">{r.venueName} ({r.rating}/5★)</div>
                      <p className="text-zinc-500 line-clamp-2">{r.body}</p>
                    </div>
                  ))}
                  {dossier.bookings.length === 0 && dossier.reviews.length === 0 && (
                    <p className="text-center text-zinc-500 py-6">{c.noResults}</p>
                  )}
                </div>
              )}

              {inspectorTab === 'security' && (
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold uppercase">{dossier.user.allianceTier}</div>
                      <div className="text-zinc-500">{dossier.user.allianceStatus}</div>
                    </div>
                    {dossier.user.allianceTier !== 'none' ? (
                      <button
                        type="button"
                        onClick={() => onCancelAlliance(dossier.user.id)}
                        className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                      >
                        {tu.cancelAlliance}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onGiftAlliance(dossier.user)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500/15 text-amber-400 font-bold cursor-pointer"
                      >
                        {tu.giftAlliance}
                      </button>
                    )}
                  </div>

                  {dossier.user.id !== currentUserId && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleBan(dossier.user.id, !dossier.user.bannedAt)}
                        className="flex-1 py-2 rounded-xl bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                      >
                        {dossier.user.bannedAt ? tu.unbanUser : tu.banUser}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`${tu.deleteUser}: ${dossier.user.name}?`)) {
                            onDeleteUser(dossier.user.id);
                            setSelectedId(null);
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        }
      />
    </div>
  );
}

export function AdminApplicationsSection({
  applications,
  onReview,
  reviewing,
  onRefresh,
}: {
  applications: any[];
  onReview: (payload: { id: number; status: 'approved' | 'rejected'; adminNotes: string; checklist: Record<string, boolean> }) => void;
  reviewing: boolean;
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const ta = t.admin.applications;
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(applications[0]?.id ?? null);
  const [checklist, setChecklist] = useState({
    identityVerified: false,
    locationVerified: false,
    linksVerified: false,
    typeCorrect: false,
  });
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const qSelect = Number(searchParams.get('select'));
    if (qSelect) {
      setSelectedId(qSelect);
      setPage(1);
    }
  }, [searchParams]);

  const cities = useMemo(
    () => Array.from(new Set(applications.map((a) => a.locationCity).filter(Boolean))).sort(),
    [applications]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (typeFilter !== 'all' && a.venueType !== typeFilter) return false;
      if (cityFilter !== 'all' && a.locationCity !== cityFilter) return false;
      if (q) {
        return (
          a.venueName.toLowerCase().includes(q) ||
          a.contactName.toLowerCase().includes(q) ||
          a.contactEmail.toLowerCase().includes(q) ||
          (a.locationCity || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [applications, search, statusFilter, typeFilter, cityFilter]);

  const pageSize = 15;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selected = applications.find((a) => a.id === selectedId) || null;
  const canApprove = Object.values(checklist).every(Boolean);

  const parsedLog = useMemo(() => {
    if (!selected?.adminNotes) return null;
    try {
      return JSON.parse(selected.adminNotes);
    } catch {
      return { notes: selected.adminNotes };
    }
  }, [selected?.adminNotes]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader title={`${ta.title} (${applications.length})`} subtitle={ta.subtitle} icon={ClipboardList} />

      <AdminKpiBar
        items={[
          { id: 'all', label: c.all, value: applications.length, icon: ClipboardList, active: statusFilter === 'all', onClick: () => { setStatusFilter('all'); setPage(1); } },
          { id: 'pending', label: c.pending, value: applications.filter((a) => a.status === 'pending').length, icon: Clock, accent: 'text-amber-400', active: statusFilter === 'pending', onClick: () => { setStatusFilter('pending'); setPage(1); } },
          { id: 'approved', label: c.approved, value: applications.filter((a) => a.status === 'approved').length, icon: CheckCircle2, accent: 'text-emerald-400', active: statusFilter === 'approved', onClick: () => { setStatusFilter('approved'); setPage(1); } },
          { id: 'rejected', label: c.rejected, value: applications.filter((a) => a.status === 'rejected').length, icon: X, accent: 'text-rose-400', active: statusFilter === 'rejected', onClick: () => { setStatusFilter('rejected'); setPage(1); } },
        ]}
      />

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={filtered.length}
        hasActiveFilters={Boolean(search || statusFilter !== 'all' || typeFilter !== 'all' || cityFilter !== 'all')}
        onReset={() => { setSearch(''); setStatusFilter('all'); setTypeFilter('all'); setCityFilter('all'); setPage(1); }}
        onRefresh={onRefresh}
        onExportCsv={() =>
          downloadCsv(
            'clubify-applications.csv',
            ['ID', 'Venue', 'Type', 'City', 'Contact', 'Email', 'Status', 'Date'],
            filtered.map((a) => [a.id, a.venueName, a.venueType, a.locationCity, a.contactName, a.contactEmail, a.status, a.createdAt])
          )
        }
        filters={
          <>
            <CustomSelect
              value={typeFilter}
              onChange={(val) => { setTypeFilter(val); setPage(1); }}
              size="sm"
              options={[
                { value: 'all', label: c.allTypes },
                { value: 'club', label: 'Club' },
                { value: 'bar', label: 'Bar' },
                { value: 'organizer', label: 'Event Organizer' },
              ]}
            />
            <CustomSelect
              value={cityFilter}
              onChange={(val) => { setCityFilter(val); setPage(1); }}
              size="sm"
              options={[
                { value: 'all', label: c.allCities },
                ...cities.map((ct) => ({ value: ct, label: ct })),
              ]}
            />
          </>
        }
      />

      <AdminMasterDetail
        list={
          <>
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                  <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                    <th className="p-2.5">{ta.venueAndCity}</th>
                    <th className="p-2.5">{c.type}</th>
                    <th className="p-2.5">{ta.applicant}</th>
                    <th className="p-2.5">{c.date}</th>
                    <th className="p-2.5 text-right">{c.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                  {paginated.map((app) => (
                    <tr
                      key={app.id}
                      onClick={() => {
                        setSelectedId(app.id);
                        setChecklist({ identityVerified: false, locationVerified: false, linksVerified: false, typeCorrect: false });
                        setNotes('');
                      }}
                      className={`cursor-pointer transition-colors ${
                        selectedId === app.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="p-3">
                        <div className="font-bold truncate max-w-[165px]">{app.venueName}</div>
                        <div className="text-[11px] text-zinc-500">{app.locationCity}</div>
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-md bg-violet-500/12 text-violet-400 text-[10px] font-black uppercase">
                          {app.venueType}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold truncate max-w-[130px]">{app.contactName}</div>
                        <div className="text-[11px] text-zinc-500 truncate max-w-[130px]">{app.contactEmail}</div>
                      </td>
                      <td className="p-3 text-xs text-zinc-500 whitespace-nowrap">
                        {new Date(app.createdAt).toLocaleDateString(locale)}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <StatusBadge status={app.status} />
                      </td>
                    </tr>
                  ))}
                  {paginated.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-10 text-center text-xs text-zinc-500">{c.noResults}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} />
          </>
        }
        inspector={
          !selected ? null : (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase text-violet-400">
                    #{selected.id} · {selected.venueType}
                  </span>
                  <h3 className="text-lg font-bold font-display leading-snug">{selected.venueName}</h3>
                  <p className="text-zinc-500">{selected.locationAddress}, {selected.locationCity}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-zinc-500">{ta.contact}</div>
                <div className="font-bold text-sm">{selected.contactName}</div>
                <div className="text-zinc-400 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> {selected.contactEmail}</div>
                {selected.contactPhone && (
                  <div className="text-zinc-400 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {selected.contactPhone}</div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-zinc-500">{ta.onlinePresence}</div>
                {selected.websiteUrl ? (
                  <a href={selected.websiteUrl} target="_blank" rel="noreferrer" className="font-bold text-violet-400 hover:underline inline-flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> {selected.websiteUrl} <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <div className="text-zinc-500">{ta.noWebsite}</div>
                )}
                {selected.message && <p className="text-zinc-400 leading-relaxed pt-1">{selected.message}</p>}
              </div>

              {selected.status === 'pending' ? (
                <div className="p-3.5 rounded-xl border border-violet-500/30 bg-violet-500/[0.05] space-y-3">
                  <div className="font-bold flex items-center gap-1.5 text-violet-400">
                    <ShieldCheck className="w-4 h-4" />
                    {ta.checklistTitle}
                  </div>
                  <div className="space-y-1.5">
                    {(
                      [
                        { id: 'identityVerified', label: ta.chkIdentity },
                        { id: 'locationVerified', label: ta.chkLocation },
                        { id: 'linksVerified', label: ta.chkLinks },
                        { id: 'typeCorrect', label: ta.chkType },
                      ] as const
                    ).map((item) => (
                      <label key={item.id} className="flex items-center gap-2 p-2 rounded-lg bg-white/60 dark:bg-black/30 cursor-pointer font-semibold">
                        <input
                          type="checkbox"
                          checked={(checklist as any)[item.id]}
                          onChange={(e) => setChecklist((p) => ({ ...p, [item.id]: e.target.checked }))}
                          className="w-4 h-4 accent-violet-600 cursor-pointer"
                        />
                        {item.label}
                      </label>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={ta.notesPlaceholder}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!canApprove || reviewing}
                      onClick={() => onReview({ id: selected.id, status: 'approved', adminNotes: notes, checklist })}
                      className={`flex-1 py-2.5 rounded-xl font-bold inline-flex items-center justify-center gap-1.5 ${
                        canApprove ? 'club-gradient text-white cursor-pointer' : 'bg-black/10 dark:bg-white/10 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {ta.approveLog}
                    </button>
                    <button
                      type="button"
                      disabled={reviewing}
                      onClick={() => onReview({ id: selected.id, status: 'rejected', adminNotes: notes, checklist })}
                      className="px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                    >
                      {ta.rejectBtn}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 space-y-1.5">
                  <div className="font-bold">{ta.reviewLog}</div>
                  {parsedLog?.reviewedBy && (
                    <div className="text-zinc-500">
                      {ta.reviewedBy} <strong>{parsedLog.reviewedBy}</strong> · {new Date(parsedLog.reviewedAt).toLocaleString(locale)}
                    </div>
                  )}
                  <p className="text-zinc-400">{parsedLog?.notes || '—'}</p>
                </div>
              )}
            </div>
          )
        }
      />
    </div>
  );
}
