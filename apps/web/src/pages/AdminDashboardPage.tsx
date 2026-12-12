import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Shield, Check, X, Ban, Unlock, Eye, EyeOff, FileText } from 'lucide-react';
import { USER_ROLES, formatEur, type AuthUser, type ReviewDTO, type UserRole } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

interface AdminDashboardResponse {
  revenueSplit: number;
  stats: {
    totalBookings: number;
    paidBookings: number;
    grossRevenueCents: number;
    platformRevenueCents: number;
    pendingVenuesCount: number;
    totalUsers: number;
  };
  chart: Array<{ date: string; totalEur: number; platformEur: number }>;
  venues: Array<{ id: number; name: string; city: string; address: string; status: string; createdAt: string }>;
  reviews: ReviewDTO[];
  users: AuthUser[];
  auditLogs: Array<{
    id: number;
    userName: string | null;
    action: string;
    entityType: string;
    entityId: number | null;
    changes: string | null;
    ipAddress: string | null;
    createdAt: string;
  }>;
}

export function AdminDashboardPage() {
  const { user, t, locale, toast } = useApp();
  const qc = useQueryClient();
  const isAdmin = user?.role === 'admin';

  const [tab, setTab] = useState<'overview' | 'venues' | 'reviews' | 'users' | 'audit'>('overview');
  const [split, setSplit] = useState(80);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<AdminDashboardResponse>('/api/v1/admin/dashboard'),
  });

  useEffect(() => {
    if (data?.revenueSplit !== undefined) {
      setSplit(data.revenueSplit);
    }
  }, [data?.revenueSplit]);

  const splitMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/admin/revenue-split', {
        method: 'PATCH',
        body: JSON.stringify({ split }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Revenue Split aktualisiert!', 'success');
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const venueStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'active' | 'rejected' | 'pending' }) =>
      apiFetch(`/api/v1/admin/venues/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast(t.common.saved, 'success');
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
      qc.invalidateQueries({ queryKey: ['venues'] });
    },
  });

  const reviewApprovalMutation = useMutation({
    mutationFn: ({ id, approved }: { id: number; approved: boolean }) =>
      apiFetch(`/api/v1/admin/reviews/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ approved }),
      }),
    onSuccess: () => {
      toast(t.common.saved, 'success');
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const userRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: UserRole }) =>
      apiFetch(`/api/v1/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      toast('Rolle aktualisiert!', 'success');
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const userBanMutation = useMutation({
    mutationFn: ({ id, banned }: { id: number; banned: boolean }) =>
      apiFetch(`/api/v1/admin/users/${id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ banned }),
      }),
    onSuccess: () => {
      toast('Benutzerstatus aktualisiert!', 'success');
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data) {
    return <div className="h-96 rounded-3xl glass-card animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold flex items-center gap-2.5">
          <Shield className="w-7 h-7 text-violet-500" />
          {t.admin.title}
        </h1>
        <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-violet-500/15 text-violet-500">
          {user?.role}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', label: 'Analytics & Split' },
          { id: 'venues', label: `${t.admin.pendingVenues} (${data.stats.pendingVenuesCount})` },
          { id: 'reviews', label: `${t.admin.reviewsMod} (${data.reviews.length})` },
          ...(isAdmin ? [{ id: 'users', label: `${t.admin.users} (${data.users.length})` }] : []),
          { id: 'audit', label: t.admin.auditLogs },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as any)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition-all ${
              tab === item.id
                ? 'club-gradient text-white border-transparent shadow-lg'
                : 'glass-card text-zinc-500'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card rounded-3xl p-5">
              <div className="text-xs font-bold uppercase text-zinc-500">{t.admin.totalBookings}</div>
              <div className="text-3xl font-black mt-1">{data.stats.totalBookings}</div>
            </div>
            <div className="glass-card rounded-3xl p-5">
              <div className="text-xs font-bold uppercase text-zinc-500">{t.admin.paidBookings}</div>
              <div className="text-3xl font-black mt-1 text-emerald-500">{data.stats.paidBookings}</div>
            </div>
            <div className="glass-card rounded-3xl p-5">
              <div className="text-xs font-bold uppercase text-zinc-500">{t.admin.grossRevenue}</div>
              <div className="text-3xl font-black mt-1">{formatEur(data.stats.grossRevenueCents, locale)}</div>
            </div>
            <div className="glass-card rounded-3xl p-5">
              <div className="text-xs font-bold uppercase text-violet-500">{t.admin.platformFee}</div>
              <div className="text-3xl font-black mt-1 text-violet-500">
                {formatEur(data.stats.platformRevenueCents, locale)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Split Slider */}
            {isAdmin && (
              <div className="glass-card rounded-3xl p-6 space-y-5">
                <div>
                  <h2 className="text-xl font-bold">{t.admin.revenueSplit}</h2>
                  <p className="text-xs text-zinc-500 mt-1">{t.admin.revenueSplitDesc}</p>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-4xl font-black">{split}%</div>
                    <div className="text-xs font-bold uppercase text-zinc-500">{t.admin.organizerShare}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black text-violet-500">{100 - split}%</div>
                    <div className="text-xs font-bold uppercase text-violet-400">{t.admin.platformShare}</div>
                  </div>
                </div>

                <input
                  type="range"
                  min={50}
                  max={100}
                  value={split}
                  onChange={(e) => setSplit(Number(e.target.value))}
                  className="w-full accent-violet-600 cursor-pointer"
                />

                <button
                  type="button"
                  disabled={splitMutation.isPending}
                  onClick={() => splitMutation.mutate()}
                  className="w-full py-3 rounded-2xl club-gradient text-white font-bold text-sm shadow-lg shadow-violet-500/25"
                >
                  {t.common.save}
                </button>
              </div>
            )}

            {/* Revenue Chart */}
            <div className={`${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'} glass-card rounded-3xl p-6 space-y-4`}>
              <h2 className="text-lg font-bold">Umsatz & Plattform-Fee (14 Tage)</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.chart}>
                    <defs>
                      <linearGradient id="admTotal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#94a3b8" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="admFee" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EC4899" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#EC4899" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#11111B',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderRadius: '14px',
                        color: '#fff',
                      }}
                    />
                    <Area type="monotone" dataKey="totalEur" name="Gesamt (€)" stroke="#94a3b8" fill="url(#admTotal)" strokeWidth={2} />
                    <Area type="monotone" dataKey="platformEur" name="Plattform Fee (€)" stroke="#EC4899" fill="url(#admFee)" strokeWidth={2.5} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'venues' && (
        <div className="glass-card rounded-3xl p-6 space-y-3">
          {data.venues.map((v) => (
            <div
              key={v.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/8 dark:border-white/8"
            >
              <div>
                <div className="font-bold">{v.name}</div>
                <div className="text-xs text-zinc-500">
                  {v.address}, {v.city} · Status: <strong className="uppercase">{v.status}</strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {v.status !== 'active' && (
                  <button
                    type="button"
                    onClick={() => venueStatusMutation.mutate({ id: v.id, status: 'active' })}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {t.admin.approve}
                  </button>
                )}
                {v.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => venueStatusMutation.mutate({ id: v.id, status: 'rejected' })}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    {t.admin.reject}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="glass-card rounded-3xl p-6 space-y-3">
          {data.reviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/8 dark:border-white/8"
            >
              <div>
                <div className="text-sm font-bold">
                  {rev.userName} → {rev.venueName} ({rev.rating}★)
                </div>
                <p className="text-xs text-zinc-500 mt-1">{rev.body}</p>
              </div>
              <button
                type="button"
                onClick={() => reviewApprovalMutation.mutate({ id: rev.id, approved: !rev.approved })}
                className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                  rev.approved
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {rev.approved ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {rev.approved ? 'Sichtbar' : 'Versteckt'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && isAdmin && (
        <div className="glass-card rounded-3xl p-6 space-y-3">
          {data.users.map((u) => (
            <div
              key={u.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/8 dark:border-white/8"
            >
              <div>
                <div className="font-bold flex items-center gap-2">
                  <span>{u.name}</span>
                  {u.bannedAt && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 text-[10px] font-black uppercase">
                      BANNED
                    </span>
                  )}
                </div>
                <div className="text-xs text-zinc-500">{u.email}</div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => userRoleMutation.mutate({ id: u.id, role: e.target.value as UserRole })}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-[#141422] border border-black/10 dark:border-white/10 text-xs font-bold"
                >
                  {USER_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                {u.id !== user?.id && (
                  <button
                    type="button"
                    onClick={() => userBanMutation.mutate({ id: u.id, banned: !u.bannedAt })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                      u.bannedAt
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {u.bannedAt ? <Unlock className="w-3.5 h-3.5" /> : <Ban className="w-3.5 h-3.5" />}
                    {u.bannedAt ? t.admin.unban : t.admin.ban}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="glass-card rounded-3xl p-6 space-y-2.5">
          {data.auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] text-xs"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <span className="font-bold text-violet-500">{log.action}</span>{' '}
                  <span className="text-zinc-500">
                    ({log.entityType}
                    {log.entityId ? ` #${log.entityId}` : ''})
                  </span>
                  {log.userName && <span className="ml-2 font-semibold">by {log.userName}</span>}
                  {log.changes && (
                    <div className="font-mono text-[11px] text-zinc-500 truncate max-w-xl mt-0.5">
                      {log.changes}
                    </div>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-zinc-500 font-mono">
                {new Date(log.createdAt).toLocaleString(locale)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
