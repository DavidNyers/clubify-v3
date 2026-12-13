import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Users,
  Building2,
  Calendar,
  ClipboardList,
  CreditCard,
  CornerDownLeft,
  Compass,
  Loader2,
} from 'lucide-react';
import { formatEur } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import type { SidebarNavItem } from '../DashboardShell';
import { StatusBadge } from './AdminUI';

interface SearchResponse {
  users: Array<{ id: number; name: string; email: string; role: string; allianceTier: string; lastLocation: string | null }>;
  venues: Array<{ id: number; name: string; slug: string; kind: 'club' | 'bar'; city: string; status: string }>;
  events: Array<{ id: number; title: string; genre: string; venueName: string; startTime: string; status: string }>;
  applications: Array<{ id: number; venueName: string; contactName: string; locationCity: string; status: string }>;
  payments: Array<{ id: number; venueName: string; userName: string; totalAmountCents: number; status: string; type: string }>;
}

interface FlatItem {
  key: string;
  group: 'modules' | 'users' | 'venues' | 'events' | 'applications' | 'payments';
  title: string;
  subtitle: string;
  badge?: string;
  status?: string;
  to: string;
}

export function AdminGlobalSearch({ navItems }: { navItems: SidebarNavItem[] }) {
  const { locale, t } = useApp();
  const gs = t.admin.globalSearch;
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
      setResults(null);
    }
  }, [open]);

  // Debounced live API search
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await apiFetch<SearchResponse>(`/api/v1/admin/search?q=${encodeURIComponent(trimmed)}`);
        setResults(res);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [query, open]);

  const flatItems = useMemo<FlatItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: FlatItem[] = [];

    const matchedModules = navItems.filter((item) => !q || item.label.toLowerCase().includes(q));
    matchedModules.slice(0, q ? 5 : 8).forEach((m) => {
      out.push({
        key: `mod-${m.to}`,
        group: 'modules',
        title: m.label,
        subtitle: m.to,
        to: m.to,
      });
    });

    if (results) {
      results.venues.forEach((v) =>
        out.push({
          key: `venue-${v.id}`,
          group: 'venues',
          title: v.name,
          subtitle: `${v.kind.toUpperCase()} · ${v.city}`,
          status: v.status,
          to: `/dashboard/admin/venues?tab=${v.kind === 'bar' ? 'bars' : 'clubs'}&select=${v.id}`,
        })
      );
      results.users.forEach((u) =>
        out.push({
          key: `user-${u.id}`,
          group: 'users',
          title: u.name,
          subtitle: `${u.email} · ${u.role}${u.lastLocation ? ` · ${u.lastLocation}` : ''}`,
          badge: u.role,
          to: `/dashboard/admin/users?select=${u.id}`,
        })
      );
      results.events.forEach((e) =>
        out.push({
          key: `event-${e.id}`,
          group: 'events',
          title: e.title,
          subtitle: `${e.venueName} · ${e.genre} · ${new Date(e.startTime).toLocaleDateString(locale)}`,
          status: e.status,
          to: `/dashboard/admin/venues?tab=events&select=${e.id}`,
        })
      );
      results.applications.forEach((a) =>
        out.push({
          key: `app-${a.id}`,
          group: 'applications',
          title: a.venueName,
          subtitle: `${a.contactName} · ${a.locationCity}`,
          status: a.status,
          to: `/dashboard/admin/applications?select=${a.id}`,
        })
      );
      results.payments.forEach((p) =>
        out.push({
          key: `pay-${p.id}`,
          group: 'payments',
          title: `#${p.id} · ${p.venueName}`,
          subtitle: `${p.userName} · ${p.type.toUpperCase()} · ${formatEur(p.totalAmountCents, locale)}`,
          status: p.status,
          to: `/dashboard/admin/payments?select=${p.id}`,
        })
      );
    }

    return out;
  }, [navItems, query, results, locale]);

  useEffect(() => {
    setActiveIndex(0);
  }, [flatItems.length]);

  const openItem = (item: FlatItem) => {
    setOpen(false);
    navigate(item.to);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(flatItems.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      openItem(flatItems[activeIndex]);
    }
  };

  const groupMeta: Record<FlatItem['group'], { label: string; icon: typeof Search }> = {
    modules: { label: gs.modules, icon: Compass },
    venues: { label: gs.venues, icon: Building2 },
    users: { label: gs.users, icon: Users },
    events: { label: gs.events, icon: Calendar },
    applications: { label: gs.applications, icon: ClipboardList },
    payments: { label: gs.payments, icon: CreditCard },
  };

  const groupedOrder: FlatItem['group'][] = ['venues', 'users', 'events', 'applications', 'payments', 'modules'];

  return (
    <>
      {/* Mobile/Tablet Compact Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={gs.triggerPlaceholder}
        className="lg:hidden w-8 h-8 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.09] border border-black/10 dark:border-white/10 flex items-center justify-center text-zinc-500 dark:text-zinc-300 shrink-0 cursor-pointer"
      >
        <Search className="w-4 h-4" />
      </button>

      {/* Desktop Centered Header Trigger Pill */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="admin-global-search-trigger"
        className="hidden lg:flex flex-1 min-w-0 max-w-md mx-2 px-3 py-1.5 rounded-xl bg-black/[0.04] dark:bg-white/[0.05] hover:bg-black/[0.07] dark:hover:bg-white/[0.09] border border-black/10 dark:border-white/10 hover:border-violet-500/40 items-center justify-between gap-2 text-xs text-zinc-500 transition-all cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          <span className="truncate">{gs.triggerPlaceholder}</span>
        </span>
        <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 rounded-md bg-black/8 dark:bg-white/10 text-[10px] font-mono font-bold text-zinc-500 dark:text-zinc-300 shrink-0">
          {gs.shortcutHint}
        </kbd>
      </button>

      {/* Command Palette Modal */}
      {open && (
        <div
          className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[10vh] p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#0C0C16] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[74vh]"
          >
            {/* Search Input */}
            <div className="px-4 py-3 border-b border-black/8 dark:border-white/10 flex items-center gap-3">
              {loading ? (
                <Loader2 className="w-4 h-4 text-violet-400 animate-spin shrink-0" />
              ) : (
                <Search className="w-4 h-4 text-violet-400 shrink-0" />
              )}
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={gs.modalPlaceholder}
                className="flex-1 bg-transparent text-sm font-medium focus:outline-none text-zinc-900 dark:text-white placeholder:text-zinc-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-[10px] font-mono font-bold text-zinc-500 cursor-pointer"
              >
                ESC
              </button>
            </div>

            {/* Results Body */}
            <div className="flex-1 overflow-y-auto p-2 space-y-3">
              {flatItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">{gs.noMatches}</div>
              ) : (
                groupedOrder.map((grp) => {
                  const items = flatItems.filter((it) => it.group === grp);
                  if (items.length === 0) return null;
                  const Meta = groupMeta[grp];
                  const Icon = Meta.icon;
                  return (
                    <div key={grp} className="space-y-0.5">
                      <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                        <Icon className="w-3 h-3 text-violet-400" />
                        {Meta.label} ({items.length})
                      </div>
                      {items.map((item) => {
                        const globalIdx = flatItems.findIndex((f) => f.key === item.key);
                        const isActive = globalIdx === activeIndex;
                        return (
                          <button
                            key={item.key}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={() => openItem(item)}
                            className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-violet-500/15 text-zinc-900 dark:text-white'
                                : 'text-zinc-700 dark:text-zinc-300 hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold truncate">{item.title}</div>
                              <div className="text-[11px] text-zinc-500 truncate">{item.subtitle}</div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {item.status && <StatusBadge status={item.status} />}
                              {item.badge && (
                                <span className="px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-[10px] font-bold uppercase">
                                  {item.badge}
                                </span>
                              )}
                              {isActive && <CornerDownLeft className="w-3.5 h-3.5 text-violet-400" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Key Hints */}
            <div className="px-4 py-2 border-t border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02] flex items-center justify-between text-[11px] text-zinc-500">
              <span>{gs.hintKeys}</span>
              <span className="font-mono">{flatItems.length}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
