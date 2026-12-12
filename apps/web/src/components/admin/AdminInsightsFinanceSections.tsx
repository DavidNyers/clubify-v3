import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  BarChart3,
  Clock,
  Activity,
  Users,
  Eye,
  TrendingUp,
  Monitor,
  Globe,
  Smartphone,
  MapPin,
  Receipt,
  CreditCard,
  RotateCcw,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  QrCode,
  Flame,
} from 'lucide-react';
import { formatEur } from '@clubify/shared';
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

const HEATMAP_SLOTS = ['20:00', '22:00', '00:00', '02:00', '04:00'];

export function AdminAnalyticsSection({
  data,
  range,
  setRange,
  onInspectUser,
}: {
  data: any;
  range: '24h' | '7d' | '30d' | '1y';
  setRange: (r: '24h' | '7d' | '30d' | '1y') => void;
  onInspectUser: (userId: number) => void;
}) {
  const { locale, t } = useApp();
  const ta = t.admin.analytics;
  const ua = data.usageAnalytics || {};

  const funnelLabels: Record<string, string> = {
    views: ta.funnelViews,
    bookings: ta.funnelBookings,
    paid: ta.funnelPaid,
    scanned: ta.funnelScanned,
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={ta.title}
        subtitle={ta.subtitle}
        icon={BarChart3}
        actions={
          <div className="flex gap-1 bg-black/5 dark:bg-white/[0.05] p-1 rounded-xl border border-black/10 dark:border-white/10">
            {(['24h', '7d', '30d', '1y'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                  range === r ? 'club-gradient text-white shadow' : 'text-zinc-500'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <AdminKpiBar
        items={[
          {
            id: 'usage',
            label: `${ta.totalUsage} (${range})`,
            value: `${Math.floor((ua.totalDurationMinutes ?? 672) / 60)}h ${(ua.totalDurationMinutes ?? 672) % 60}m`,
            icon: Clock,
            accent: 'text-cyan-400',
          },
          { id: 'avg', label: ta.avgSession, value: `${ua.avgSessionMinutes ?? 14}m`, icon: Activity, accent: 'text-violet-400' },
          { id: 'active', label: ta.activeUsers, value: `${ua.activeUsersCount ?? data.stats.totalUsers}`, sub: `${ua.totalSessions ?? 48} Sessions`, icon: Users, accent: 'text-pink-400' },
          { id: 'views', label: ta.pageViews, value: (data.stats.totalPageViews || 0).toLocaleString(locale), icon: Eye, accent: 'text-amber-400' },
          {
            id: 'basket',
            label: ta.avgBasket,
            value: formatEur(data.stats.paidBookings ? Math.round(data.stats.grossRevenueCents / data.stats.paidBookings) : 0, locale),
            icon: TrendingUp,
            accent: 'text-emerald-400',
          },
        ]}
      />

      {/* Row 1: Revenue Timeline + Conversion Funnel */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 glass-card rounded-2xl p-4 space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">{t.admin.overview.revenueChart}</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chart}>
                <defs>
                  <linearGradient id="anaGross" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#71717a" />
                <YAxis tick={{ fontSize: 11 }} stroke="#71717a" />
                <Tooltip contentStyle={{ backgroundColor: '#0e0e18', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, color: '#fff' }} />
                <Area type="monotone" dataKey="totalEur" name={t.admin.finance.gross} stroke="#06b6d4" fill="url(#anaGross)" strokeWidth={2.5} />
                <Area type="monotone" dataKey="platformEur" name={t.admin.overview.platformFee} stroke="#8b5cf6" fill="none" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            {ta.conversionFunnel}
          </h2>
          <div className="space-y-3.5">
            {(ua.conversionFunnel || []).map((step: any, idx: number) => (
              <div key={step.key} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{idx + 1}. {funnelLabels[step.key] || step.key}</span>
                  <span className="font-mono">{step.count.toLocaleString(locale)} ({step.pct}%)</span>
                </div>
                <div className="h-2.5 rounded-full bg-black/5 dark:bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full club-gradient rounded-full transition-all"
                    style={{ width: `${Math.max(6, step.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Peak Hours Heatmap + City Traffic + Device Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            {ta.peakHours}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-zinc-500">
                  <th className="py-1.5 text-left font-bold w-24" />
                  {HEATMAP_SLOTS.map((s) => (
                    <th key={s} className="py-1.5 text-center font-mono">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-transparent">
                {(ua.peakHoursHeatmap || []).map((row: any) => (
                  <tr key={row.day}>
                    <td className="py-1 font-bold text-zinc-400">
                      {t.ui.weekdays[row.day as keyof typeof t.ui.weekdays] || row.day}
                    </td>
                    {row.slots.map((val: number, i: number) => (
                      <td key={i} className="p-1">
                        <div
                          className="h-7 rounded-lg flex items-center justify-center font-mono text-[10px] font-bold text-white"
                          style={{
                            backgroundColor:
                              val >= 85
                                ? 'rgba(236,72,153,0.85)'
                                : val >= 60
                                  ? 'rgba(139,92,246,0.75)'
                                  : val >= 30
                                    ? 'rgba(139,92,246,0.38)'
                                    : 'rgba(139,92,246,0.14)',
                          }}
                        >
                          {val}%
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            {ta.topCities}
          </h2>
          <div className="space-y-2.5">
            {(ua.cityDistribution || []).slice(0, 7).map((c: any) => (
              <div key={c.city} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span>{c.city}</span>
                  <span className="text-zinc-500 font-mono">{c.views.toLocaleString(locale)} ({c.pct}%)</span>
                </div>
                <div className="h-2 rounded-full bg-black/5 dark:bg-white/[0.06] overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.max(4, c.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Hardware/OS + Top Active Users + Top Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-pink-400" />
            {ta.deviceDist} &amp; {ta.osDist}
          </h2>
          <div className="grid grid-cols-3 gap-2 text-center">
            {(ua.deviceDistribution || []).map((dv: any) => (
              <div key={dv.name} className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                <div className="text-lg font-black text-violet-400">{dv.pct}%</div>
                <div className="text-[10px] text-zinc-500 truncate">{dv.name}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 pt-2 border-t border-black/8 dark:border-white/[0.07]">
            <div className="text-[11px] font-bold text-zinc-500 flex items-center gap-1.5"><Monitor className="w-3.5 h-3.5" /> {ta.osDist}</div>
            {(ua.osDistribution || []).map((o: any) => (
              <div key={o.name} className="flex items-center justify-between text-xs">
                <span className="font-semibold">{o.name}</span>
                <span className="font-mono text-zinc-400">{o.pct}%</span>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t border-black/8 dark:border-white/[0.07]">
            <div className="text-[11px] font-bold text-zinc-500 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" /> {ta.browserDist}</div>
            {(ua.browserDistribution || []).map((b: any) => (
              <div key={b.name} className="flex items-center justify-between text-xs">
                <span className="font-semibold">{b.name}</span>
                <span className="font-mono text-zinc-400">{b.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{ta.topUsers}</h2>
          <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
            {(ua.topActiveUsers || []).map((u: any, idx: number) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onInspectUser(u.id)}
                className="w-full py-2.5 flex items-center justify-between text-xs hover:text-violet-400 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-violet-500/15 text-violet-400 font-black flex items-center justify-center text-[11px]">
                    {idx + 1}
                  </span>
                  <div className="text-left">
                    <div className="font-bold">{u.name}</div>
                    <div className="text-[11px] text-zinc-500">{u.sessions} Sessions</div>
                  </div>
                </div>
                <span className="font-mono font-bold text-cyan-400">{Math.floor(u.minutes / 60)}h {u.minutes % 60}m</span>
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{ta.topLocations}</h2>
          <div className="space-y-2.5">
            {[...data.venues]
              .sort((a: any, b: any) => b.viewCount - a.viewCount)
              .slice(0, 7)
              .map((v: any) => {
                const maxV = Math.max(1, ...data.venues.map((x: any) => x.viewCount));
                return (
                  <div key={v.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="truncate max-w-[180px]">{v.name} ({v.city})</span>
                      <span className="font-mono">{v.viewCount}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/5 dark:bg-white/[0.06] overflow-hidden">
                      <div className="h-full club-gradient rounded-full" style={{ width: `${Math.max(5, Math.round((v.viewCount / maxV) * 100))}%` }} />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

export function AdminFinanceSection({
  mode,
  ledger,
  accounting,
  payments,
  onMarkPayout,
  onRefund,
  onRefresh,
}: {
  mode: 'accounting' | 'payments';
  ledger: any[];
  accounting: any[];
  payments: any[];
  onMarkPayout: (venueId: number) => void;
  onRefund: (bookingId: number) => void;
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const tf = t.admin.finance;
  const [searchParams] = useSearchParams();

  const [accTab, setAccTab] = useState<'ledger' | 'payouts'>('ledger');
  const [quarter, setQuarter] = useState(0);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedKey, setSelectedKey] = useState<string | number | null>(null);
  const [csvPreviewOpen, setCsvPreviewOpen] = useState(false);

  useEffect(() => {
    const qSelect = Number(searchParams.get('select'));
    if (qSelect) {
      setSelectedKey(qSelect);
      setPage(1);
    }
  }, [searchParams]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.filter((row) => {
      if (quarter > 0) {
        const m = new Date(row.date).getMonth();
        if (quarter === 1 && !(m >= 0 && m <= 2)) return false;
        if (quarter === 2 && !(m >= 3 && m <= 5)) return false;
        if (quarter === 3 && !(m >= 6 && m <= 8)) return false;
        if (quarter === 4 && !(m >= 9 && m <= 11)) return false;
      }
      if (typeFilter !== 'all' && row.type !== typeFilter) return false;
      if (q) {
        return (
          row.invoiceNumber.toLowerCase().includes(q) ||
          row.description.toLowerCase().includes(q) ||
          row.userName.toLowerCase().includes(q) ||
          (row.stripeId || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [ledger, quarter, typeFilter, search]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((b) => {
      if (typeFilter !== 'all' && b.type !== typeFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (q) {
        return (
          String(b.id).includes(q) ||
          (b.venueName || '').toLowerCase().includes(q) ||
          (b.eventTitle || '').toLowerCase().includes(q) ||
          (b.userName || '').toLowerCase().includes(q) ||
          (b.qrCodeToken || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [payments, typeFilter, statusFilter, search]);

  const filteredPayouts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounting.filter((r) => !q || r.venueName.toLowerCase().includes(q) || r.city.toLowerCase().includes(q));
  }, [accounting, search]);

  const pageSize = 15;
  const activeList = mode === 'payments' ? filteredPayments : accTab === 'ledger' ? filteredLedger : filteredPayouts;
  const paginated = activeList.slice((page - 1) * pageSize, page * pageSize);

  const selectedItem =
    mode === 'payments'
      ? filteredPayments.find((b) => b.id === selectedKey) || paginated[0] || null
      : accTab === 'ledger'
        ? filteredLedger.find((r) => r.invoiceNumber === selectedKey) || paginated[0] || null
        : filteredPayouts.find((p) => p.venueId === selectedKey) || paginated[0] || null;

  const grossCents =
    mode === 'payments'
      ? filteredPayments.reduce((s, b) => s + b.totalAmountCents, 0)
      : filteredLedger.reduce((s, r) => s + r.grossCents, 0);
  const netCents = mode === 'payments' ? Math.round(grossCents / 1.2) : filteredLedger.reduce((s, r) => s + r.netCents, 0);
  const vatCents = grossCents - netCents;
  const pendingPayoutTotal = accounting.reduce((s, a) => s + (a.pendingPayoutCents || 0), 0);

  const exportBmd = () => {
    downloadCsv(
      `Clubify-Accounting-${new Date().getFullYear()}${quarter ? `-Q${quarter}` : ''}.csv`,
      [tf.invoiceNo, c.date, c.type, tf.description, tf.customer, 'Email', tf.gross, 'VAT %', tf.vat20, tf.net, c.status, tf.stripeRef],
      filteredLedger.map((r) => [
        r.invoiceNumber,
        new Date(r.date).toLocaleDateString('de-AT'),
        r.type,
        r.description,
        r.userName,
        r.userEmail,
        (r.grossCents / 100).toFixed(2).replace('.', ','),
        20,
        (r.vatCents / 100).toFixed(2).replace('.', ','),
        (r.netCents / 100).toFixed(2).replace('.', ','),
        r.status,
        r.stripeId,
      ])
    );
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={mode === 'payments' ? tf.paymentsTitle : tf.accountingTitle}
        subtitle={mode === 'payments' ? tf.paymentsSubtitle : tf.accountingSubtitle}
        icon={mode === 'payments' ? CreditCard : Receipt}
        actions={
          mode === 'accounting' ? (
            <>
              <button
                type="button"
                onClick={() => setCsvPreviewOpen(true)}
                className="px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-violet-400" />
                {tf.csvPreview} ({filteredLedger.length})
              </button>
              <button
                type="button"
                onClick={exportBmd}
                className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {tf.exportBmd}
              </button>
            </>
          ) : undefined
        }
      />

      <AdminKpiBar
        items={[
          { id: 'gross', label: tf.gross, value: formatEur(grossCents, locale), icon: TrendingUp, accent: 'text-violet-400' },
          { id: 'net', label: tf.net, value: formatEur(netCents, locale), icon: Receipt, accent: 'text-emerald-400' },
          { id: 'vat', label: tf.vat20, value: formatEur(vatCents, locale), icon: FileSpreadsheet, accent: 'text-amber-400' },
          { id: 'pending', label: tf.pendingPayouts, value: formatEur(pendingPayoutTotal, locale), icon: CreditCard, accent: 'text-pink-400', active: mode === 'accounting' && accTab === 'payouts', onClick: mode === 'accounting' ? () => { setAccTab(accTab === 'payouts' ? 'ledger' : 'payouts'); setPage(1); } : undefined },
        ]}
      />

      {mode === 'accounting' && (
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => { setAccTab('ledger'); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${accTab === 'ledger' ? 'club-gradient text-white' : 'glass-card text-zinc-500'}`}
          >
            {tf.tabLedger} ({filteredLedger.length})
          </button>
          <button
            type="button"
            onClick={() => { setAccTab('payouts'); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${accTab === 'payouts' ? 'club-gradient text-white' : 'glass-card text-zinc-500'}`}
          >
            {tf.tabPayouts} ({filteredPayouts.length})
          </button>
        </div>
      )}

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={activeList.length}
        hasActiveFilters={Boolean(search || quarter !== 0 || typeFilter !== 'all' || statusFilter !== 'all')}
        onReset={() => { setSearch(''); setQuarter(0); setTypeFilter('all'); setStatusFilter('all'); setPage(1); }}
        onRefresh={onRefresh}
        onExportCsv={
          mode === 'payments'
            ? () =>
                downloadCsv(
                  'clubify-payments.csv',
                  ['ID', 'Venue', 'Event', 'Customer', 'Type', 'Gross', 'PlatformFee', 'Status'],
                  filteredPayments.map((b) => [b.id, b.venueName, b.eventTitle || '', b.userName || '', b.type, b.totalAmountCents / 100, b.platformFeeCents / 100, b.status])
                )
            : exportBmd
        }
        filters={
          <>
            {mode === 'accounting' && accTab === 'ledger' && (
              <>
                <CustomSelect
                  value={String(quarter)}
                  onChange={(val) => { setQuarter(Number(val)); setPage(1); }}
                  size="sm"
                  options={[
                    { value: '0', label: tf.fullYear },
                    { value: '1', label: 'Q1' },
                    { value: '2', label: 'Q2' },
                    { value: '3', label: 'Q3' },
                    { value: '4', label: 'Q4' },
                  ]}
                />
                <CustomSelect
                  value={typeFilter}
                  onChange={(val) => { setTypeFilter(val); setPage(1); }}
                  size="sm"
                  options={[
                    { value: 'all', label: c.allTypes },
                    { value: 'ticket', label: 'Ticket' },
                    { value: 'table_booking', label: 'VIP / Table' },
                    { value: 'subscription', label: 'Alliance' },
                    { value: 'refund', label: 'Refund' },
                  ]}
                />
              </>
            )}
            {mode === 'payments' && (
              <>
                <CustomSelect
                  value={typeFilter}
                  onChange={(val) => { setTypeFilter(val); setPage(1); }}
                  size="sm"
                  options={[
                    { value: 'all', label: c.allTypes },
                    { value: 'ticket', label: 'Ticket' },
                    { value: 'table', label: 'Table' },
                    { value: 'bottle', label: 'Bottle' },
                  ]}
                />
                <CustomSelect
                  value={statusFilter}
                  onChange={(val) => { setStatusFilter(val); setPage(1); }}
                  size="sm"
                  options={[
                    { value: 'all', label: c.allStatuses },
                    { value: 'paid', label: c.paid },
                    { value: 'scanned', label: c.scanned },
                    { value: 'refunded', label: c.refunded },
                    { value: 'payout_completed', label: c.payoutCompleted },
                  ]}
                />
              </>
            )}
          </>
        }
      />

      <AdminMasterDetail
        list={
          <>
            <div className="flex-1 min-h-0 overflow-auto">
              {mode === 'payments' ? (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                    <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">{tf.description}</th>
                      <th className="p-2.5">{tf.customer}</th>
                      <th className="p-2.5 text-right">{tf.gross}</th>
                      <th className="p-2.5 text-right">{c.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                    {paginated.map((b: any) => (
                      <tr
                        key={b.id}
                        onClick={() => setSelectedKey(b.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedItem?.id === b.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-3.5 font-mono text-xs text-violet-400 font-bold">#{b.id}</td>
                        <td className="p-3.5">
                          <div className="font-bold truncate max-w-[200px]">{b.eventTitle || b.bottlePackageName || b.venueName}</div>
                          <div className="text-[11px] text-zinc-500 uppercase">{b.venueName} · {b.type}</div>
                        </td>
                        <td className="p-3.5 text-xs text-zinc-400 truncate max-w-[140px]">{b.userName || '—'}</td>
                        <td className="p-3.5 text-right font-mono font-bold">{formatEur(b.totalAmountCents, locale)}</td>
                        <td className="p-3.5 text-right"><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : accTab === 'ledger' ? (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                    <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                      <th className="p-2.5">{tf.invoiceNo}</th>
                      <th className="p-2.5">{tf.description}</th>
                      <th className="p-2.5 text-right">{tf.net}</th>
                      <th className="p-2.5 text-right">{tf.vat20}</th>
                      <th className="p-2.5 text-right">{tf.gross}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                    {paginated.map((r: any) => (
                      <tr
                        key={r.invoiceNumber}
                        onClick={() => setSelectedKey(r.invoiceNumber)}
                        className={`cursor-pointer transition-colors ${
                          selectedItem?.invoiceNumber === r.invoiceNumber ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-3.5 font-mono text-xs font-bold text-violet-400">{r.invoiceNumber}</td>
                        <td className="p-3.5">
                          <div className="font-bold truncate max-w-[210px]">{r.description}</div>
                          <div className="text-[11px] text-zinc-500">{r.userName} · {new Date(r.date).toLocaleDateString(locale)}</div>
                        </td>
                        <td className="p-3.5 text-right font-mono text-xs">{formatEur(r.netCents, locale)}</td>
                        <td className="p-3.5 text-right font-mono text-xs text-amber-400">{formatEur(r.vatCents, locale)}</td>
                        <td className="p-3.5 text-right font-mono font-bold">{formatEur(r.grossCents, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                    <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                      <th className="p-2.5">{c.details}</th>
                      <th className="p-2.5 text-right">{tf.gross}</th>
                      <th className="p-2.5 text-right">{tf.partnerShare}</th>
                      <th className="p-2.5 text-right">{tf.pendingPayouts}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                    {paginated.map((p: any) => (
                      <tr
                        key={p.venueId}
                        onClick={() => setSelectedKey(p.venueId)}
                        className={`cursor-pointer transition-colors ${
                          selectedItem?.venueId === p.venueId ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-3.5">
                          <div className="font-bold">{p.venueName}</div>
                          <div className="text-[11px] text-zinc-500 uppercase">{p.venueKind} · {p.city}</div>
                        </td>
                        <td className="p-3.5 text-right font-mono">{formatEur(p.grossCents, locale)}</td>
                        <td className="p-3.5 text-right font-mono font-bold">{formatEur(p.organizerNetCents, locale)}</td>
                        <td className="p-3.5 text-right font-mono font-black text-amber-400">{formatEur(p.pendingPayoutCents, locale)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {paginated.length === 0 && (
                <div className="p-10 text-center text-xs text-zinc-500">{c.noResults}</div>
              )}
            </div>
            <AdminPagination page={page} pageSize={pageSize} total={activeList.length} onPageChange={setPage} />
          </>
        }
        inspector={
          !selectedItem ? null : mode === 'payments' ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold text-violet-400">#{selectedItem.id} · {selectedItem.type?.toUpperCase()}</span>
                  <h3 className="text-base font-bold mt-0.5">{selectedItem.eventTitle || selectedItem.venueName}</h3>
                  <p className="text-zinc-500">{selectedItem.venueName}</p>
                </div>
                <StatusBadge status={selectedItem.status} />
              </div>

              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-2">
                <div className="text-[10px] font-bold uppercase text-zinc-500">{tf.moneyFlow}</div>
                <div className="flex justify-between"><span>{tf.gross}</span><strong className="font-mono">{formatEur(selectedItem.totalAmountCents, locale)}</strong></div>
                <div className="flex justify-between text-amber-400"><span>{tf.vat20}</span><span className="font-mono">{formatEur(selectedItem.totalAmountCents - Math.round(selectedItem.totalAmountCents / 1.2), locale)}</span></div>
                <div className="flex justify-between text-emerald-400"><span>{t.admin.overview.platformFee}</span><span className="font-mono">{formatEur(selectedItem.platformFeeCents, locale)}</span></div>
                <div className="flex justify-between text-violet-400"><span>{tf.partnerShare}</span><span className="font-mono">{formatEur(selectedItem.organizerAmountCents, locale)}</span></div>
                {(selectedItem.promoterCommissionCents || 0) > 0 && (
                  <div className="flex justify-between text-pink-400"><span>{tf.promoterComm}</span><span className="font-mono">{formatEur(selectedItem.promoterCommissionCents, locale)}</span></div>
                )}
              </div>

              <div className="p-3.5 rounded-xl border border-black/8 dark:border-white/8 space-y-1.5">
                <div className="flex justify-between"><span className="text-zinc-500">{tf.customer}</span><strong>{selectedItem.userName || '—'}</strong></div>
                <div className="flex justify-between items-center"><span className="text-zinc-500 flex items-center gap-1"><QrCode className="w-3 h-3" /> {tf.qrToken}</span><span className="font-mono text-[10px] truncate max-w-[160px]">{selectedItem.qrCodeToken}</span></div>
              </div>

              {selectedItem.status === 'paid' && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`${tf.refund} #${selectedItem.id}?`)) onRefund(selectedItem.id);
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500/15 text-rose-400 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  {tf.refund}
                </button>
              )}
            </div>
          ) : accTab === 'ledger' ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-violet-400 font-bold">{selectedItem.invoiceNumber}</span>
                  <h3 className="text-base font-bold mt-0.5">{selectedItem.description}</h3>
                </div>
                <StatusBadge status={selectedItem.status} />
              </div>
              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="flex justify-between"><span className="text-zinc-500">{tf.customer}</span><strong>{selectedItem.userName}</strong></div>
                <div className="flex justify-between"><span className="text-zinc-500">{c.date}</span><span>{new Date(selectedItem.date).toLocaleString(locale)}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">{tf.stripeRef}</span><span className="font-mono text-[10px]">{selectedItem.stripeId}</span></div>
              </div>
              <div className="p-3.5 rounded-xl border border-black/10 dark:border-white/10 space-y-1.5">
                <div className="flex justify-between"><span>{tf.net}</span><span className="font-mono">{formatEur(selectedItem.netCents, locale)}</span></div>
                <div className="flex justify-between text-amber-400"><span>{tf.vat20}</span><span className="font-mono">{formatEur(selectedItem.vatCents, locale)}</span></div>
                <div className="flex justify-between pt-1.5 border-t border-black/10 dark:border-white/10 text-sm font-black">
                  <span>{tf.gross}</span>
                  <span className="font-mono">{formatEur(selectedItem.grossCents, locale)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-black uppercase text-violet-400">{selectedItem.venueKind} · {selectedItem.city}</span>
                <h3 className="text-lg font-bold font-display">{selectedItem.venueName}</h3>
              </div>
              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="flex justify-between"><span>{tf.gross}</span><strong className="font-mono">{formatEur(selectedItem.grossCents, locale)}</strong></div>
                <div className="flex justify-between text-emerald-400"><span>{t.admin.overview.platformFee}</span><span className="font-mono">{formatEur(selectedItem.platformFeeCents, locale)}</span></div>
                <div className="flex justify-between"><span>{tf.partnerShare}</span><strong className="font-mono">{formatEur(selectedItem.organizerNetCents, locale)}</strong></div>
                <div className="flex justify-between text-amber-400 font-black pt-1.5 border-t border-black/10 dark:border-white/10">
                  <span>{tf.pendingPayouts}</span>
                  <span className="font-mono">{formatEur(selectedItem.pendingPayoutCents, locale)}</span>
                </div>
              </div>
              {selectedItem.pendingPayoutCents > 0 ? (
                <button
                  type="button"
                  onClick={() => onMarkPayout(selectedItem.venueId)}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {tf.markPaidOut}
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 text-center font-bold">{tf.settled} ✓</div>
              )}
            </div>
          )
        }
      />

      {csvPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[82vh] flex flex-col rounded-3xl bg-white dark:bg-[#0D0D17] border border-black/10 dark:border-white/15 overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <h3 className="font-bold text-base">{tf.csvPreview} ({filteredLedger.length})</h3>
              <button type="button" onClick={() => setCsvPreviewOpen(false)} className="text-xs font-bold text-zinc-400 hover:text-white cursor-pointer">{c.close}</button>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10 text-left uppercase text-zinc-500">
                    <th className="p-2">{tf.invoiceNo}</th>
                    <th className="p-2">{c.date}</th>
                    <th className="p-2">{tf.description}</th>
                    <th className="p-2 text-right">{tf.net}</th>
                    <th className="p-2 text-right">{tf.vat20}</th>
                    <th className="p-2 text-right">{tf.gross}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/5">
                  {filteredLedger.slice(0, 50).map((r) => (
                    <tr key={r.invoiceNumber}>
                      <td className="p-2 font-mono">{r.invoiceNumber}</td>
                      <td className="p-2">{new Date(r.date).toLocaleDateString('de-AT')}</td>
                      <td className="p-2">{r.description}</td>
                      <td className="p-2 text-right font-mono">{formatEur(r.netCents, locale)}</td>
                      <td className="p-2 text-right font-mono">{formatEur(r.vatCents, locale)}</td>
                      <td className="p-2 text-right font-mono font-bold">{formatEur(r.grossCents, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="p-4 border-t border-black/10 dark:border-white/10 flex justify-end gap-2">
              <button type="button" onClick={() => setCsvPreviewOpen(false)} className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold cursor-pointer">{c.close}</button>
              <button type="button" onClick={() => { exportBmd(); setCsvPreviewOpen(false); }} className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">{tf.exportBmd}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
