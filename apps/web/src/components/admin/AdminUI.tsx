import React from 'react';
import {
  Search,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Inbox,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../lib/context';

export interface KpiItem {
  id: string;
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  accent?: string;
  active?: boolean;
  onClick?: () => void;
}

export function AdminPageHeader({
  title,
  subtitle,
  icon: Icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 shrink-0">
      <div className="min-w-0 flex-1 flex items-baseline gap-2.5 flex-wrap">
        <h1 className="text-base sm:text-lg lg:text-xl font-bold font-display tracking-tight flex items-center gap-2 min-w-0 break-words">
          {Icon && <Icon className="w-5 h-5 text-violet-500 shrink-0" />}
          <span className="min-w-0">{title}</span>
        </h1>
        {subtitle && <p className="text-xs text-zinc-500 truncate hidden xl:block">· {subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function AdminKpiBar({ items }: { items: KpiItem[] }) {
  const cols =
    items.length <= 3
      ? 'grid-cols-2 lg:grid-cols-3'
      : items.length === 4
        ? 'grid-cols-2 lg:grid-cols-4'
        : items.length === 5
          ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-5'
          : 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6';

  return (
    <div className={`grid ${cols} gap-2.5 shrink-0`}>
      {items.map((item) => {
        const Icon = item.icon;
        const clickable = Boolean(item.onClick);
        const Tag = clickable ? 'button' : 'div';
        return (
          <Tag
            key={item.id}
            {...(clickable ? { type: 'button' as const, onClick: item.onClick } : {})}
            className={`text-left glass-card rounded-xl px-3 py-2.5 transition-all ${
              clickable ? 'cursor-pointer hover:border-violet-500/45' : ''
            } ${item.active ? 'ring-2 ring-violet-500/70 border-violet-500/50 bg-violet-500/[0.08]' : ''}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 truncate">
                  {item.label}
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-lg sm:text-xl font-black tracking-tight leading-none">{item.value}</span>
                  {item.sub && <span className="text-[10px] text-zinc-500 truncate">{item.sub}</span>}
                </div>
              </div>
              <Icon className={`w-4 h-4 shrink-0 ${item.accent || 'text-violet-400'}`} />
            </div>
          </Tag>
        );
      })}
    </div>
  );
}

export function AdminToolbar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  totalCount,
  onReset,
  hasActiveFilters,
  onExportCsv,
  onRefresh,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  totalCount: number;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  onExportCsv?: () => void;
  onRefresh?: () => void;
}) {
  const { t } = useApp();
  const c = t.admin.common;

  return (
    <div className="glass-card rounded-xl px-2.5 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2 shrink-0">
      <div className="flex flex-wrap items-center gap-2 flex-1">
        <div className="relative flex-1 min-w-[140px] sm:min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder || c.search}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/60"
          />
        </div>
        {filters}
        {hasActiveFilters && onReset && (
          <button
            type="button"
            onClick={onReset}
            className="px-2 py-1.5 rounded-xl text-xs font-bold text-zinc-500 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {c.resetFilters}
          </button>
        )}
      </div>

      <div className="flex items-center justify-between xl:justify-end gap-2 shrink-0">
        <span className="text-xs font-mono font-bold text-zinc-500 px-1.5">{totalCount}</span>
        {onExportCsv && (
          <button
            type="button"
            onClick={onExportCsv}
            className="px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/[0.06] hover:bg-violet-500/15 border border-black/10 dark:border-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-violet-400" />
            {c.exportCsv}
          </button>
        )}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            title={c.refresh}
            className="p-1.5 rounded-xl bg-black/5 dark:bg-white/[0.06] hover:bg-violet-500/15 border border-black/10 dark:border-white/10 text-zinc-500 hover:text-violet-400 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function AdminPagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  const { t } = useApp();
  const c = t.admin.common;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <div className="px-3.5 py-2 border-t border-black/8 dark:border-white/[0.07] flex items-center justify-between text-xs text-zinc-500 shrink-0 bg-white/40 dark:bg-black/20">
      <span>
        {c.showing} <strong className="text-zinc-900 dark:text-zinc-100">{from}–{to}</strong> {c.of}{' '}
        <strong className="text-zinc-900 dark:text-zinc-100">{total}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          {c.prev}
        </button>
        <span className="px-2 font-mono font-bold">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/10 font-bold inline-flex items-center gap-1 disabled:opacity-35 cursor-pointer"
        >
          {c.next}
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AdminMasterDetail({
  list,
  inspector,
  emptyHint,
}: {
  list: React.ReactNode;
  inspector: React.ReactNode | null;
  emptyHint?: string;
}) {
  const { t } = useApp();
  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 xl:grid-cols-12 gap-3">
      <div className="xl:col-span-8 glass-card rounded-2xl overflow-hidden flex flex-col min-h-[320px] xl:min-h-0">
        {list}
      </div>
      <div className="xl:col-span-4 glass-card rounded-2xl p-4 overflow-y-auto min-h-[280px] xl:min-h-0 xl:h-full">
        {inspector || (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center gap-3 text-zinc-500 px-4">
            <Inbox className="w-9 h-9 opacity-30" />
            <p className="text-xs leading-relaxed max-w-xs">{emptyHint || t.admin.common.selectRowHint}</p>
          </div>
        )}
      </div>
    </div>
  );
}

const BADGE_TONES: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  approved: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  paid: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  resolved: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  visible: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  published: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  payout_completed: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/25',
  scanned: 'bg-violet-500/15 text-violet-400 border-violet-500/25',
  pending: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
  open: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
  draft: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25',
  dismissed: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/25',
  rejected: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
  suspended: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
  banned: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
  refunded: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
  hidden: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
  cancelled: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
};

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const { t } = useApp();
  const c = t.admin.common;
  const mapLabel: Record<string, string> = {
    active: c.active,
    pending: c.pending,
    approved: c.approved,
    rejected: c.rejected,
    suspended: c.suspended,
    banned: c.banned,
    open: c.open,
    resolved: c.resolved,
    dismissed: c.dismissed,
    paid: c.paid,
    scanned: c.scanned,
    refunded: c.refunded,
    payout_completed: c.payoutCompleted,
    visible: c.visible,
    hidden: c.hidden,
  };
  const cls = BADGE_TONES[status] || 'bg-violet-500/15 text-violet-400 border-violet-500/25';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wider ${cls}`}>
      {label || mapLabel[status] || status}
    </span>
  );
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const BOM = '\uFEFF';
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = BOM + [headers.join(';'), ...rows.map((r) => r.map(esc).join(';'))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}
