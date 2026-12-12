import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Music2,
  Wine,
  Calendar,
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  Star,
  Zap,
  Globe,
  ShieldAlert,
  Eye,
  EyeOff,
  Check,
  X,
  MessageSquare,
  CheckSquare,
  Megaphone,
} from 'lucide-react';
import type { AuthUser } from '@clubify/shared';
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
import { AdminVenueEditDrawer } from './AdminVenueEditDrawer';
import { CustomSelect } from '../ui/CustomSelect';

export function AdminVenuesEventsSection({
  venuesList,
  eventsList,
  usersList,
  isAdmin,
  onStatusChange,
  onOwnerChange,
  onPromoteVenue,
  promotingVenue,
  onDeleteVenue,
  onEventPatch,
  onDeleteEvent,
  onRefresh,
}: {
  venuesList: any[];
  eventsList: any[];
  usersList: AuthUser[];
  isAdmin: boolean;
  onStatusChange: (id: number, status: 'active' | 'pending' | 'suspended') => void;
  onOwnerChange: (id: number, ownerId: number) => void;
  onPromoteVenue: (payload: { id: number; active: boolean; type?: string; days?: number }) => void;
  promotingVenue?: boolean;
  onDeleteVenue: (id: number) => void;
  onEventPatch: (id: number, patch: Record<string, any>) => void;
  onDeleteEvent: (id: number) => void;
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const tv = t.admin.venues;
  const ie = t.admin.inlineEdit;
  const pr = t.admin.promo;
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'clubs' | 'bars' | 'events'>('clubs');
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [allianceFilter, setAllianceFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [promoOnly, setPromoOnly] = useState(false);
  const [promoTier, setPromoTier] = useState('spotlight');
  const [promoDays, setPromoDays] = useState('7');
  const [sortBy, setSortBy] = useState<'views' | 'name' | 'newest'>('views');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(venuesList[0]?.id ?? null);
  const [selectedBulk, setSelectedBulk] = useState<number[]>([]);
  const [inlineEditVenue, setInlineEditVenue] = useState<{ id: number; slug: string; name: string } | null>(null);

  useEffect(() => {
    const qTab = searchParams.get('tab');
    const qSelect = Number(searchParams.get('select'));
    if (qTab === 'clubs' || qTab === 'bars' || qTab === 'events') {
      setTab(qTab);
    }
    if (qSelect) {
      setSelectedId(qSelect);
      setPage(1);
    }
  }, [searchParams]);

  const cities = useMemo(() => Array.from(new Set(venuesList.map((v) => v.city).filter(Boolean))).sort(), [venuesList]);

  const filteredVenues = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = venuesList
      .filter((v) => v.kind === (tab === 'bars' ? 'bar' : 'club'))
      .filter((v) => {
        if (cityFilter !== 'all' && v.city !== cityFilter) return false;
        if (statusFilter !== 'all' && v.status !== statusFilter) return false;
        if (allianceFilter === 'yes' && !v.allianceActive) return false;
        if (allianceFilter === 'no' && v.allianceActive) return false;
        if (promoOnly && !v.isPromoted) return false;
        if (q) {
          return (
            v.name.toLowerCase().includes(q) ||
            v.city.toLowerCase().includes(q) ||
            (v.ownerName || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
    if (sortBy === 'views') return [...list].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [venuesList, tab, cityFilter, statusFilter, allianceFilter, promoOnly, search, sortBy]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return eventsList.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (cityFilter !== 'all' && ev.venueCity !== cityFilter) return false;
      if (promoOnly && !ev.featured) return false;
      if (q) {
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.venueName || '').toLowerCase().includes(q) ||
          (ev.genre || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [eventsList, statusFilter, cityFilter, promoOnly, search]);

  const pageSize = 15;
  const activeList = tab === 'events' ? filteredEvents : filteredVenues;
  const paginated = activeList.slice((page - 1) * pageSize, page * pageSize);

  const selectedVenue = tab !== 'events' ? venuesList.find((v) => v.id === selectedId) || null : null;
  const selectedEvent = tab === 'events' ? eventsList.find((e) => e.id === selectedId) || null : null;

  const clubsCount = venuesList.filter((v) => v.kind === 'club').length;
  const barsCount = venuesList.filter((v) => v.kind === 'bar').length;
  const allianceCount = venuesList.filter((v) => v.allianceActive).length;
  const promotedCount =
    venuesList.filter((v) => v.isPromoted).length + eventsList.filter((e) => e.featured).length;
  const nonActiveCount = venuesList.filter((v) => v.status !== 'active').length;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={tv.title}
        subtitle={tv.subtitle}
        icon={Building2}
        actions={
          <Link
            to="/organizer/venues/new"
            className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-violet-500/20"
          >
            <Plus className="w-4 h-4" />
            {tv.newVenue}
          </Link>
        }
      />

      <AdminKpiBar
        items={[
          { id: 'clubs', label: tv.clubs, value: clubsCount, icon: Music2, accent: 'text-violet-400', active: tab === 'clubs', onClick: () => { setTab('clubs'); setPage(1); setSelectedId(venuesList.find((v) => v.kind === 'club')?.id ?? null); } },
          { id: 'bars', label: tv.bars, value: barsCount, icon: Wine, accent: 'text-pink-400', active: tab === 'bars', onClick: () => { setTab('bars'); setPage(1); setSelectedId(venuesList.find((v) => v.kind === 'bar')?.id ?? null); } },
          { id: 'events', label: tv.events, value: eventsList.length, icon: Calendar, accent: 'text-amber-400', active: tab === 'events', onClick: () => { setTab('events'); setPage(1); setSelectedId(eventsList[0]?.id ?? null); } },
          { id: 'promoted', label: pr.promotedKpi, value: promotedCount, icon: Megaphone, accent: 'text-pink-400', active: promoOnly, onClick: () => { setPromoOnly((v) => !v); setPage(1); } },
          { id: 'alliance', label: tv.alliancePartners, value: allianceCount, icon: Zap, accent: 'text-amber-300', active: allianceFilter === 'yes', onClick: () => { setAllianceFilter(allianceFilter === 'yes' ? 'all' : 'yes'); setPage(1); } },
          { id: 'pending', label: tv.suspendedCount, value: nonActiveCount, icon: ShieldAlert, accent: 'text-rose-400', onClick: () => { setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending'); setPage(1); } },
        ]}
      />

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={activeList.length}
        hasActiveFilters={Boolean(search || cityFilter !== 'all' || statusFilter !== 'all' || allianceFilter !== 'all' || promoOnly)}
        onReset={() => { setSearch(''); setCityFilter('all'); setStatusFilter('all'); setAllianceFilter('all'); setPromoOnly(false); setPage(1); }}
        onRefresh={onRefresh}
        onExportCsv={() =>
          tab === 'events'
            ? downloadCsv('clubify-events.csv', ['ID', 'Title', 'Venue', 'City', 'Date', 'Status'], filteredEvents.map((e) => [e.id, e.title, e.venueName, e.venueCity || '', e.startTime, e.status]))
            : downloadCsv('clubify-venues.csv', ['ID', 'Name', 'Kind', 'City', 'Owner', 'Views', 'Languages', 'Status'], filteredVenues.map((v) => [v.id, v.name, v.kind, v.city, v.ownerName, v.viewCount, `${v.translationCount || 1}/5`, v.status]))
        }
        filters={
          <>
            <CustomSelect
              value={cityFilter}
              onChange={(val) => { setCityFilter(val); setPage(1); }}
              size="sm"
              options={[
                { value: 'all', label: c.allCities },
                ...cities.map((ct) => ({ value: ct, label: ct })),
              ]}
            />
            <CustomSelect
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); setPage(1); }}
              size="sm"
              options={
                tab === 'events'
                  ? [
                      { value: 'all', label: c.allStatuses },
                      { value: 'published', label: 'Live' },
                      { value: 'draft', label: 'Draft' },
                      { value: 'cancelled', label: 'Cancelled' },
                    ]
                  : [
                      { value: 'all', label: c.allStatuses },
                      { value: 'active', label: c.active },
                      { value: 'pending', label: c.pending },
                      { value: 'suspended', label: c.suspended },
                    ]
              }
            />
            {tab !== 'events' && (
              <CustomSelect
                value={sortBy}
                onChange={(val) => setSortBy(val as any)}
                size="sm"
                options={[
                  { value: 'views', label: tv.views },
                  { value: 'name', label: c.nameAZ },
                  { value: 'newest', label: c.newest },
                ]}
              />
            )}
            {selectedBulk.length > 0 && tab !== 'events' && (
              <button
                type="button"
                onClick={() => {
                  selectedBulk.forEach((id) => onStatusChange(id, 'active'));
                  setSelectedBulk([]);
                }}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                {tv.bulkApprove} ({selectedBulk.length})
              </button>
            )}
          </>
        }
      />

      <AdminMasterDetail
        list={
          <>
            <div className="flex-1 min-h-0 overflow-auto">
              {tab !== 'events' ? (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                    <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                      <th className="p-2.5 w-8" />
                      <th className="p-2.5">{c.details}</th>
                      <th className="p-2.5">{tv.owner}</th>
                      <th className="p-2.5">{tv.languages}</th>
                      <th className="p-2.5">{tv.views}</th>
                      <th className="p-2.5 text-right">{c.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                    {paginated.map((v: any) => (
                      <tr
                        key={v.id}
                        onClick={() => setSelectedId(v.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedId === v.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedBulk.includes(v.id)}
                            onChange={(e) =>
                              setSelectedBulk((prev) =>
                                e.target.checked ? [...prev, v.id] : prev.filter((x) => x !== v.id)
                              )
                            }
                            className="accent-violet-600 cursor-pointer"
                          />
                        </td>
                        <td className="p-2.5">
                          <div className="font-bold flex items-center gap-1.5">
                            <span className="truncate max-w-[165px]">{v.name}</span>
                            {v.isPromoted && (
                              <span className="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-400 text-[9px] font-black uppercase shrink-0">
                                {pr.promoted}
                              </span>
                            )}
                            {v.allianceActive && <Zap className="w-3 h-3 text-amber-400 shrink-0" />}
                          </div>
                          <div className="text-[11px] text-zinc-500">{v.city} · {t.ui.crowd[(v.crowdLevel as keyof typeof t.ui.crowd) || 'busy']}</div>
                        </td>
                        <td className="p-2.5 text-xs text-zinc-400 truncate max-w-[140px]">{v.ownerName}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${(v.translationCount || 1) >= 5 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                            {v.translationCount || 1}/5
                          </span>
                        </td>
                        <td className="p-2.5 font-mono font-bold text-xs">{v.viewCount}</td>
                        <td className="p-2.5 text-right"><StatusBadge status={v.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-xs sm:text-sm">
                  <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                    <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                      <th className="p-2.5">{tv.events}</th>
                      <th className="p-2.5">{c.city}</th>
                      <th className="p-2.5">{c.date}</th>
                      <th className="p-2.5 text-right">{c.status}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                    {paginated.map((ev: any) => (
                      <tr
                        key={ev.id}
                        onClick={() => setSelectedId(ev.id)}
                        className={`cursor-pointer transition-colors ${
                          selectedId === ev.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="p-2.5">
                          <div className="font-bold flex items-center gap-1.5">
                            {ev.featured && <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />}
                            <span className="truncate max-w-[230px]">{ev.title}</span>
                          </div>
                          <div className="text-[11px] text-zinc-500">{ev.venueName} · {ev.genre}</div>
                        </td>
                        <td className="p-2.5 text-xs text-zinc-400">{ev.venueCity || '—'}</td>
                        <td className="p-2.5 text-xs text-zinc-500">{new Date(ev.startTime).toLocaleDateString(locale)}</td>
                        <td className="p-2.5 text-right"><StatusBadge status={ev.status} /></td>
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
          selectedVenue ? (
            <div className="space-y-4 text-xs">
              {selectedVenue.coverImageUrl && (
                <div className="relative h-36 rounded-xl overflow-hidden bg-zinc-900">
                  <img src={selectedVenue.coverImageUrl} alt={selectedVenue.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-white flex items-end justify-between">
                    <div>
                      <div className="font-bold text-base leading-tight">{selectedVenue.name}</div>
                      <div className="text-[11px] text-zinc-300">{selectedVenue.address}, {selectedVenue.city}</div>
                    </div>
                    <StatusBadge status={selectedVenue.status} />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">{tv.views}</div>
                  <div className="text-base font-black">{selectedVenue.viewCount}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">{tv.capacity}</div>
                  <div className="text-base font-black">{selectedVenue.capacity}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                  <div className="text-[10px] uppercase text-zinc-500 font-bold">{tv.languages}</div>
                  <div className="text-base font-black text-emerald-400 flex items-center justify-center gap-1">
                    <Globe className="w-3.5 h-3.5" /> {selectedVenue.translationCount || 1}/5
                  </div>
                </div>
              </div>

              {/* Dedicated Promotion & Sponsored Boost Control */}
              <div className="p-3.5 rounded-2xl border border-pink-500/25 bg-gradient-to-br from-pink-500/[0.08] via-violet-500/[0.05] to-transparent space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1.5 text-pink-400">
                    <Megaphone className="w-3.5 h-3.5" />
                    {pr.title}
                  </span>
                  <StatusBadge
                    status={selectedVenue.isPromoted ? 'active' : 'draft'}
                    label={selectedVenue.isPromoted ? pr.promoted : pr.notPromoted}
                  />
                </div>

                {selectedVenue.isPromoted && selectedVenue.activePromo?.endsAt && (
                  <div className="text-[11px] text-zinc-400">
                    {pr.activeUntil}:{' '}
                    <strong className="text-zinc-900 dark:text-white">
                      {new Date(selectedVenue.activePromo.endsAt).toLocaleDateString(locale)}
                    </strong>{' '}
                    ({selectedVenue.activePromo.type})
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CustomSelect
                    value={promoTier}
                    onChange={setPromoTier}
                    size="sm"
                    className="w-full"
                    options={[
                      { value: 'spotlight', label: pr.tierSpotlight },
                      { value: 'top_list', label: pr.tierTopList },
                      { value: 'map_highlight', label: pr.tierMap },
                    ]}
                  />
                  <CustomSelect
                    value={promoDays}
                    onChange={setPromoDays}
                    size="sm"
                    className="w-full"
                    options={[
                      { value: '1', label: `1 ${pr.days}` },
                      { value: '7', label: `7 ${pr.days}` },
                      { value: '14', label: `14 ${pr.days}` },
                      { value: '30', label: `30 ${pr.days}` },
                    ]}
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={promotingVenue}
                    onClick={() =>
                      onPromoteVenue({
                        id: selectedVenue.id,
                        active: true,
                        type: promoTier,
                        days: Number(promoDays),
                      })
                    }
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95 disabled:opacity-50"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    {pr.boostNow}
                  </button>
                  {selectedVenue.isPromoted && (
                    <button
                      type="button"
                      disabled={promotingVenue}
                      onClick={() => onPromoteVenue({ id: selectedVenue.id, active: false })}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                    >
                      {pr.stopBoost}
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">{c.status}</label>
                  <CustomSelect
                    value={selectedVenue.status}
                    onChange={(val) => onStatusChange(selectedVenue.id, val as any)}
                    className="w-full"
                    options={[
                      { value: 'active', label: c.active },
                      { value: 'pending', label: c.pending },
                      { value: 'suspended', label: c.suspended },
                    ]}
                  />
                </div>

                {isAdmin && (
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">{tv.owner}</label>
                    <CustomSelect
                      value={String(selectedVenue.ownerId)}
                      onChange={(val) => onOwnerChange(selectedVenue.id, Number(val))}
                      className="w-full"
                      options={usersList.map((u) => ({ value: String(u.id), label: `${u.name} (${u.role})` }))}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setInlineEditVenue({ id: selectedVenue.id, slug: selectedVenue.slug, name: selectedVenue.name })
                  }
                  className="w-full py-2.5 rounded-xl club-gradient text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-violet-500/20"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {ie.quickEditBtn}
                </button>
                <div className="flex gap-2">
                  <Link
                    to={`/organizer/venues/${selectedVenue.slug}/edit`}
                    className="flex-1 py-2 rounded-xl border border-black/10 dark:border-white/10 font-bold inline-flex items-center justify-center gap-1 hover:border-violet-500/40 text-[11px]"
                  >
                    {tv.editWizard}
                  </Link>
                  <Link
                    to={`/venues/${selectedVenue.slug}`}
                    className="flex-1 py-2 rounded-xl border border-black/10 dark:border-white/10 font-bold inline-flex items-center justify-center gap-1 hover:border-violet-500/40 text-[11px]"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {tv.openPublic}
                  </Link>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`${c.delete}: ${selectedVenue.name}?`)) {
                          onDeleteVenue(selectedVenue.id);
                          setSelectedId(null);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-400 font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : selectedEvent ? (
            <div className="space-y-4 text-xs">
              <div>
                <div className="text-[10px] font-black uppercase text-amber-400">{selectedEvent.genre || 'EVENT'}</div>
                <h3 className="text-lg font-bold font-display leading-snug mt-0.5">{selectedEvent.title}</h3>
                <p className="text-zinc-500">{selectedEvent.venueName} · {new Date(selectedEvent.startTime).toLocaleString(locale)}</p>
              </div>
              <div className="space-y-2.5">
                <label className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border border-pink-500/25 bg-pink-500/[0.06] cursor-pointer">
                  <div>
                    <div className="font-bold text-pink-400 flex items-center gap-1.5">
                      <Megaphone className="w-3.5 h-3.5" />
                      {pr.eventBoostLabel}
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{pr.eventBoostHint}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedEvent.featured)}
                    onChange={(e) => onEventPatch(selectedEvent.id, { featured: e.target.checked })}
                    className="w-4 h-4 accent-pink-500 cursor-pointer mt-0.5 shrink-0"
                  />
                </label>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">{c.status}</label>
                  <CustomSelect
                    value={selectedEvent.status}
                    onChange={(val) => onEventPatch(selectedEvent.id, { status: val })}
                    className="w-full"
                    options={[
                      { value: 'published', label: 'Live (Published)' },
                      { value: 'draft', label: 'Draft' },
                      { value: 'cancelled', label: 'Cancelled' },
                    ]}
                  />
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`${c.delete}: ${selectedEvent.title}?`)) {
                      onDeleteEvent(selectedEvent.id);
                      setSelectedId(null);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500/15 text-rose-400 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {c.delete}
                </button>
              )}
            </div>
          ) : null
        }
      />

      {inlineEditVenue && (
        <AdminVenueEditDrawer
          venueSummary={inlineEditVenue}
          onClose={() => setInlineEditVenue(null)}
          onSaved={onRefresh}
        />
      )}
    </div>
  );
}

export function AdminModerationSection({
  reportsList,
  reviewsList,
  commentsList,
  onReportStatus,
  onReviewApproval,
  onCommentStatus,
  onRefresh,
}: {
  reportsList: any[];
  reviewsList: any[];
  commentsList: any[];
  onReportStatus: (id: number, status: 'resolved' | 'dismissed') => void;
  onReviewApproval: (id: number, approved: boolean) => void;
  onCommentStatus: (id: number, status: 'visible' | 'hidden') => void;
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const tm = t.admin.moderation;

  const [tab, setTab] = useState<'reports' | 'reviews' | 'comments'>('reports');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(reportsList[0]?.id ?? null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (tab === 'reports') {
      return reportsList.filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (q) return (r.reason || '').toLowerCase().includes(q) || (r.reporterName || '').toLowerCase().includes(q) || (r.targetType || '').toLowerCase().includes(q);
        return true;
      });
    }
    if (tab === 'reviews') {
      return reviewsList.filter((r) => {
        if (statusFilter === 'visible' && !r.approved) return false;
        if (statusFilter === 'hidden' && r.approved) return false;
        if (ratingFilter !== 'all' && r.rating !== Number(ratingFilter)) return false;
        if (q) return (r.body || '').toLowerCase().includes(q) || (r.venueName || '').toLowerCase().includes(q) || (r.userName || '').toLowerCase().includes(q);
        return true;
      });
    }
    return commentsList.filter((cm) => {
      if (statusFilter !== 'all' && cm.status !== statusFilter) return false;
      if (q) return (cm.body || '').toLowerCase().includes(q) || (cm.userName || '').toLowerCase().includes(q);
      return true;
    });
  }, [tab, reportsList, reviewsList, commentsList, search, statusFilter, ratingFilter]);

  const pageSize = 15;
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selected = filtered.find((x: any) => x.id === selectedId) || paginated[0] || null;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader title={tm.title} subtitle={tm.subtitle} icon={ShieldAlert} />

      <AdminKpiBar
        items={[
          { id: 'reports', label: tm.openReports, value: reportsList.filter((r) => r.status === 'open').length, sub: `${reportsList.length} ${c.all}`, icon: ShieldAlert, accent: 'text-rose-400', active: tab === 'reports', onClick: () => { setTab('reports'); setStatusFilter('all'); setPage(1); } },
          { id: 'reviews', label: tm.tabReviews, value: reviewsList.length, sub: `${reviewsList.filter((r) => !r.approved).length} ${tm.hiddenReviews}`, icon: Star, accent: 'text-amber-400', active: tab === 'reviews', onClick: () => { setTab('reviews'); setStatusFilter('all'); setPage(1); } },
          { id: 'comments', label: tm.totalComments, value: commentsList.length, icon: MessageSquare, accent: 'text-violet-400', active: tab === 'comments', onClick: () => { setTab('comments'); setStatusFilter('all'); setPage(1); } },
        ]}
      />

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={filtered.length}
        hasActiveFilters={Boolean(search || statusFilter !== 'all' || ratingFilter !== 'all')}
        onReset={() => { setSearch(''); setStatusFilter('all'); setRatingFilter('all'); setPage(1); }}
        onRefresh={onRefresh}
        filters={
          <>
            <CustomSelect
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); setPage(1); }}
              size="sm"
              options={
                tab === 'reports'
                  ? [
                      { value: 'all', label: c.allStatuses },
                      { value: 'open', label: c.open },
                      { value: 'resolved', label: c.resolved },
                      { value: 'dismissed', label: c.dismissed },
                    ]
                  : [
                      { value: 'all', label: c.allStatuses },
                      { value: 'visible', label: c.visible },
                      { value: 'hidden', label: c.hidden },
                    ]
              }
            />
            {tab === 'reviews' && (
              <CustomSelect
                value={ratingFilter}
                onChange={(val) => { setRatingFilter(val); setPage(1); }}
                size="sm"
                options={[
                  { value: 'all', label: `${tm.minRating}: ${c.all}` },
                  ...[5, 4, 3, 2, 1].map((s) => ({ value: String(s), label: `${s} ★` })),
                ]}
              />
            )}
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
                    <th className="p-2.5">{tab === 'reports' ? tm.reason : c.details}</th>
                    <th className="p-2.5">{tab === 'reports' ? tm.reporter : tm.target}</th>
                    <th className="p-2.5">{c.date}</th>
                    <th className="p-2.5 text-right">{c.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                  {paginated.map((row: any) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                      className={`cursor-pointer transition-colors ${
                        selected?.id === row.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="p-3.5">
                        {tab === 'reports' ? (
                          <>
                            <div className="font-bold">{row.reason}</div>
                            <div className="text-[11px] text-zinc-500 uppercase">{row.targetType} #{row.targetId}</div>
                          </>
                        ) : tab === 'reviews' ? (
                          <>
                            <div className="font-bold truncate max-w-[260px]">{row.body}</div>
                            <div className="text-[11px] text-amber-400 font-bold">{row.rating}/5 ★ · {row.userName}</div>
                          </>
                        ) : (
                          <div className="font-semibold truncate max-w-[260px]">{row.body}</div>
                        )}
                      </td>
                      <td className="p-3.5 text-xs text-zinc-400">
                        {tab === 'reports' ? row.reporterName : tab === 'reviews' ? row.venueName : row.userName}
                      </td>
                      <td className="p-3.5 text-xs text-zinc-500">{new Date(row.createdAt).toLocaleDateString(locale)}</td>
                      <td className="p-3.5 text-right">
                        <StatusBadge
                          status={tab === 'reviews' ? (row.approved ? 'visible' : 'hidden') : row.status}
                        />
                      </td>
                    </tr>
                  ))}
                  {paginated.length === 0 && (
                    <tr><td colSpan={4} className="p-10 text-center text-xs text-zinc-500">{c.noResults}</td></tr>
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
              {tab === 'reports' && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase text-rose-400">{selected.targetType} #{selected.targetId}</span>
                      <h3 className="text-base font-bold mt-0.5">{selected.reason}</h3>
                    </div>
                    <StatusBadge status={selected.status} />
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1">
                    <div className="text-[10px] font-bold uppercase text-zinc-500">{tm.reporter}</div>
                    <div className="font-bold">{selected.reporterName}</div>
                    <p className="text-zinc-400 pt-1">{selected.description || selected.details || '—'}</p>
                  </div>
                  {selected.status === 'open' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onReportStatus(selected.id, 'resolved')}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> {tm.resolve}
                      </button>
                      <button
                        type="button"
                        onClick={() => onReportStatus(selected.id, 'dismissed')}
                        className="px-4 py-2.5 rounded-xl bg-black/5 dark:bg-white/10 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> {tm.dismiss}
                      </button>
                    </div>
                  )}
                </>
              )}

              {tab === 'reviews' && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-amber-400 font-black">{selected.rating}/5 ★</div>
                      <h3 className="text-base font-bold">{selected.venueName}</h3>
                      <div className="text-zinc-500">{selected.userName}</div>
                    </div>
                    <StatusBadge status={selected.approved ? 'visible' : 'hidden'} />
                  </div>
                  <p className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] leading-relaxed">{selected.body}</p>
                  {Array.isArray(selected.editHistory) && selected.editHistory.length > 0 && (
                    <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-1">
                      <div className="font-bold text-amber-400">{tm.editHistory} ({selected.editHistory.length}×)</div>
                      {selected.editHistory.map((h: any, idx: number) => (
                        <div key={idx} className="text-zinc-300">“{h.oldBody}”</div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onReviewApproval(selected.id, !selected.approved)}
                    className={`w-full py-2.5 rounded-xl font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      selected.approved ? 'bg-rose-500/15 text-rose-400' : 'bg-emerald-500 text-white'
                    }`}
                  >
                    {selected.approved ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {selected.approved ? tm.hide : tm.show}
                  </button>
                </>
              )}

              {tab === 'comments' && (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-sm">{selected.userName}</div>
                    <StatusBadge status={selected.status} />
                  </div>
                  <p className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">{selected.body}</p>
                  <button
                    type="button"
                    onClick={() => onCommentStatus(selected.id, selected.status === 'visible' ? 'hidden' : 'visible')}
                    className="w-full py-2.5 rounded-xl club-gradient text-white font-bold cursor-pointer"
                  >
                    {selected.status === 'visible' ? tm.hide : tm.show}
                  </button>
                </>
              )}
            </div>
          )
        }
      />
    </div>
  );
}
