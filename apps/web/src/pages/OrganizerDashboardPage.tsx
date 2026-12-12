import { useState } from 'react';
import { Link } from 'react-router-dom';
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
import {
  Plus,
  Crown,
  Users,
  Calendar,
  TrendingUp,
  Edit3,
  Trash2,
  Rocket,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatEur } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

interface OrganizerDashboardResponse {
  stats: {
    grossRevenueCents: number;
    netPayoutCents: number;
    ticketsSold: number;
    upcomingEvents: number;
    scannedCount: number;
    checkinRate: number;
  };
  chart: Array<{ date: string; grossEur: number; netEur: number; tickets: number }>;
  venues: Array<{
    id: number;
    name: string;
    slug: string;
    city: string;
    status: string;
    currentPlan: string;
    eventsCount: number;
    staffCount: number;
    venueRevenueCents: number;
    activePromotions: Array<{ id: number; type: string; endsAt: string | null }>;
  }>;
  events: Array<{
    id: number;
    title: string;
    slug: string;
    venueName: string;
    venueSlug: string;
    startTime: string;
    status: string;
    totalCapacity: number;
    totalSold: number;
  }>;
}

export function OrganizerDashboardPage() {
  const { t, locale, toast } = useApp();
  const qc = useQueryClient();

  // Staff modal state
  const [staffVenue, setStaffVenue] = useState<{ id: number; name: string } | null>(null);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffRole, setStaffRole] = useState<'door' | 'manager' | 'bartender'>('door');

  const { data, isLoading } = useQuery({
    queryKey: ['organizer-dashboard'],
    queryFn: () => apiFetch<OrganizerDashboardResponse>('/api/v1/organizer/dashboard'),
  });

  const { data: staffList } = useQuery({
    queryKey: ['venue-staff', staffVenue?.id],
    queryFn: () =>
      apiFetch<{
        staff: Array<{ id: number; userName: string; userEmail: string; staffRole: string }>;
      }>(`/api/v1/venues/${staffVenue!.id}/staff`),
    enabled: Boolean(staffVenue),
  });

  const addStaffMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/venues/${staffVenue!.id}/staff`, {
        method: 'POST',
        body: JSON.stringify({ email: staffEmail, staffRole }),
      }),
    onSuccess: () => {
      setStaffEmail('');
      hapticNotification('success');
      toast('Mitarbeiter hinzugefügt!', 'success');
      qc.invalidateQueries({ queryKey: ['venue-staff', staffVenue?.id] });
      qc.invalidateQueries({ queryKey: ['organizer-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const removeStaffMutation = useMutation({
    mutationFn: (staffId: number) =>
      apiFetch(`/api/v1/venues/${staffVenue!.id}/staff/${staffId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['venue-staff', staffVenue?.id] });
      qc.invalidateQueries({ queryKey: ['organizer-dashboard'] });
    },
  });

  const eventActionMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'publish' | 'cancel' }) =>
      apiFetch(`/api/v1/events/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => {
      toast(t.common.saved, 'success');
      qc.invalidateQueries({ queryKey: ['organizer-dashboard'] });
    },
  });

  if (isLoading || !data) {
    return <div className="h-96 rounded-3xl glass-card animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t.organizer.title}</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Echtzeit-Umsätze, Locations, Personal, Events & Sichtbarkeits-Boosts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/organizer/subscriptions"
            className="px-4 py-2.5 rounded-xl border border-violet-500/35 bg-violet-500/10 text-violet-600 dark:text-violet-300 text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Crown className="w-4 h-4" />
            {t.organizer.subscriptions}
          </Link>
          <Link
            to="/organizer/venues/new"
            className="px-4 py-2.5 rounded-xl club-gradient text-white text-sm font-bold inline-flex items-center gap-1.5 shadow-lg shadow-violet-500/25"
          >
            <Plus className="w-4 h-4" />
            {t.venues.createVenue}
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500">{t.organizer.revenue}</div>
          <div className="text-2xl sm:text-3xl font-black mt-1.5">
            {formatEur(data.stats.grossRevenueCents, locale)}
          </div>
          <div className="text-xs text-emerald-500 font-semibold mt-1">
            {t.organizer.netPayout}: {formatEur(data.stats.netPayoutCents, locale)}
          </div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500">{t.organizer.ticketsSold}</div>
          <div className="text-2xl sm:text-3xl font-black mt-1.5">{data.stats.ticketsSold}</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500">{t.organizer.upcomingEvents}</div>
          <div className="text-2xl sm:text-3xl font-black mt-1.5">{data.stats.upcomingEvents}</div>
        </div>
        <div className="glass-card rounded-3xl p-5">
          <div className="text-xs font-bold uppercase text-zinc-500">{t.organizer.checkinRate}</div>
          <div className="text-2xl sm:text-3xl font-black mt-1.5 text-violet-500">
            {data.stats.checkinRate}%
          </div>
          <div className="text-xs text-zinc-500 mt-1">{data.stats.scannedCount} gescannt</div>
        </div>
      </div>

      {/* Real 14-day Revenue Chart */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-violet-500" />
          {t.organizer.revenueChart}
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.chart}>
              <defs>
                <linearGradient id="orgGross" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="orgNet" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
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
              <Area type="monotone" dataKey="grossEur" name="Brutto (€)" stroke="#8B5CF6" fill="url(#orgGross)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="netEur" name="Auszahlung (€)" stroke="#10B981" fill="url(#orgNet)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* My Venues */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">{t.organizer.myVenues}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.venues.map((v) => (
            <div key={v.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-lg">{v.name}</h3>
                    <p className="text-xs text-zinc-500">{v.city}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-violet-500/15 text-violet-500">
                      {v.currentPlan}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        v.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : v.status === 'pending'
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-center text-xs">
                  <div className="p-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                    <div className="text-zinc-500">Events</div>
                    <div className="font-bold text-sm">{v.eventsCount}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                    <div className="text-zinc-500">Staff</div>
                    <div className="font-bold text-sm">{v.staffCount}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                    <div className="text-zinc-500">Boosts</div>
                    <div className="font-bold text-sm text-pink-500">{v.activePromotions.length}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to={`/organizer/venues/${v.id}/events/new`}
                  className="py-2 rounded-xl club-gradient text-white text-xs font-bold text-center"
                >
                  {t.organizer.addEvent}
                </Link>
                <button
                  type="button"
                  onClick={() => setStaffVenue({ id: v.id, name: v.name })}
                  className="py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold inline-flex items-center justify-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  {t.organizer.manageStaff}
                </button>
                <Link
                  to={`/organizer/venues/${v.slug}/edit`}
                  className="py-2 rounded-xl bg-black/5 dark:bg-white/5 text-xs font-bold text-center inline-flex items-center justify-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {t.common.edit}
                </Link>
                <Link
                  to="/organizer/subscriptions"
                  className="py-2 rounded-xl bg-black/5 dark:bg-white/5 text-xs font-bold text-center inline-flex items-center justify-center gap-1 text-pink-500"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  Boost
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Events Management Table */}
      {data.events.length > 0 && (
        <div className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-violet-500" />
            Events verwalten
          </h2>
          <div className="space-y-2.5">
            {data.events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/8 dark:border-white/8"
              >
                <div>
                  <Link
                    to={`/venues/${ev.venueSlug}/events/${ev.slug}`}
                    className="font-bold hover:text-violet-500"
                  >
                    {ev.title}
                  </Link>
                  <div className="text-xs text-zinc-500">
                    {ev.venueName} · {new Date(ev.startTime).toLocaleString(locale)} · {ev.totalSold}/{ev.totalCapacity} Tickets
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                      ev.status === 'published'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : ev.status === 'cancelled'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-zinc-500/20 text-zinc-400'
                    }`}
                  >
                    {ev.status}
                  </span>
                  {ev.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() => eventActionMutation.mutate({ id: ev.id, action: 'publish' })}
                      className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25"
                      title="Veröffentlichen"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {ev.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => eventActionMutation.mutate({ id: ev.id, action: 'cancel' })}
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-500 hover:bg-rose-500/25"
                      title="Absagen"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Staff Management Modal */}
      {staffVenue && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">{t.organizer.manageStaff}</h3>
                <p className="text-xs text-zinc-500">{staffVenue.name}</p>
              </div>
              <button type="button" onClick={() => setStaffVenue(null)} className="text-zinc-400 font-bold">
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addStaffMutation.mutate();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                required
                placeholder="staff@clubify.test"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm"
              />
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as any)}
                className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#181826] border border-black/10 dark:border-white/10 text-xs font-bold"
              >
                <option value="door">Door / Einlass</option>
                <option value="manager">Manager</option>
                <option value="bartender">Bar</option>
              </select>
              <button
                type="submit"
                disabled={addStaffMutation.isPending}
                className="px-4 py-2.5 rounded-xl club-gradient text-white text-xs font-bold"
              >
                + Add
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {(staffList?.staff || []).map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] text-sm"
                >
                  <div>
                    <div className="font-bold">{st.userName}</div>
                    <div className="text-xs text-zinc-500">
                      {st.userEmail} · <span className="uppercase">{st.staffRole}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStaffMutation.mutate(st.id)}
                    className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
