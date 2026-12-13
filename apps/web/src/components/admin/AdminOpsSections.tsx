import { useMemo, useState } from 'react';
import {
  Zap,
  CheckCircle2,
  Plus,
  History,
  Settings2,
  Pencil,
  Trash2,
  AlertTriangle,
  ScrollText,
  Settings,
  Megaphone,
  Shield,
  Sliders,
  Server,
  Users,
  TrendingUp,
  Car,
} from 'lucide-react';
import { formatEur, type UserRole } from '@clubify/shared';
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

export function AdminAllianceSection({
  allianceAdmin,
  onSettleMonth,
  settling,
  onOpenBenefitModal,
  onDeleteBenefitType,
  onToggleVenue,
  onMultiplierChange,
  onRemoveVenueBenefit,
  onAssignBenefit,
  onRefresh,
}: {
  allianceAdmin: any;
  onSettleMonth: () => void;
  settling: boolean;
  onOpenBenefitModal: (bt?: any) => void;
  onDeleteBenefitType: (id: number) => void;
  onToggleVenue: (venueId: number) => void;
  onMultiplierChange: (venueId: number, multiplier: number) => void;
  onRemoveVenueBenefit: (venueId: number, benefitId: number) => void;
  onAssignBenefit: (venue: { id: number; name: string }, btId: number, reqTier: number) => void;
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const tal = t.admin.alliance;

  const [tab, setTab] = useState<'overview' | 'settlements' | 'config'>('overview');
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'off'>('all');
  const [page, setPage] = useState(1);
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  const [assignBtId, setAssignBtId] = useState<number>(1);
  const [assignTier, setAssignTier] = useState<number>(1);

  const allVenues: any[] = allianceAdmin?.allVenues || [];
  const cities = useMemo(() => Array.from(new Set(allVenues.map((v) => v.city).filter(Boolean))).sort(), [allVenues]);

  const filteredPartners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allVenues.filter((v) => {
      if (cityFilter !== 'all' && v.city !== cityFilter) return false;
      if (activeFilter === 'active' && !v.allianceActive) return false;
      if (activeFilter === 'off' && v.allianceActive) return false;
      if (q) return v.name.toLowerCase().includes(q) || v.city.toLowerCase().includes(q);
      return true;
    });
  }, [allVenues, search, cityFilter, activeFilter]);

  const pageSize = 14;
  const paginatedPartners = filteredPartners.slice((page - 1) * pageSize, page * pageSize);
  const selectedVenue = allVenues.find((v) => v.id === selectedVenueId) || paginatedPartners[0] || null;
  const selectedPayout = (allianceAdmin?.venuePayouts || []).find((p: any) => p.venueId === selectedVenue?.id);

  if (!allianceAdmin) return <div className="h-64 rounded-2xl glass-card animate-pulse" />;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={tal.title}
        subtitle={tal.subtitle}
        icon={Zap}
        actions={
          <>
            <button
              type="button"
              disabled={settling}
              onClick={onSettleMonth}
              className="px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {tal.settleMonth}
            </button>
            <button
              type="button"
              onClick={() => onOpenBenefitModal()}
              className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {tal.newBenefit}
            </button>
          </>
        }
      />

      <AdminKpiBar
        items={[
          {
            id: 'members',
            label: tal.activeMembers,
            value: allianceAdmin.summary.activeMembersCount,
            sub: `${allianceAdmin.summary.explorerCount || 0} Exp · ${allianceAdmin.summary.premiumCount || 0} Prem · ${allianceAdmin.summary.eliteCount || 0} Elite`,
            icon: Users,
            accent: 'text-violet-400',
          },
          { id: 'mrr', label: tal.totalMrr, value: formatEur(allianceAdmin.summary.totalRevenueCents, locale), icon: TrendingUp, accent: 'text-pink-400' },
          { id: 'pool', label: `${allianceAdmin.summary.poolPct || 80}% ${tal.venuePool}`, value: formatEur(allianceAdmin.summary.alliancePoolCents, locale), icon: Zap, accent: 'text-amber-400' },
          { id: 'pt', label: tal.valuePerPoint, value: `€${allianceAdmin.summary.eurPerPoint.toFixed(2)}`, sub: `${allianceAdmin.summary.totalPoints} ${tal.points}`, icon: CheckCircle2, accent: 'text-emerald-400' },
        ]}
      />

      {/* 3 Uniform Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-black/10 dark:border-white/10 pb-2 shrink-0">
        {(
          [
            { id: 'overview', label: tal.tabOverview, icon: Zap },
            { id: 'settlements', label: `${tal.tabSettlements} (${allianceAdmin.settlementHistory?.length || 0})`, icon: History },
            { id: 'config', label: `${tal.tabConfig} (${allVenues.length})`, icon: Settings2 },
          ] as const
        ).map((tb) => {
          const Icon = tb.icon;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === tb.id ? 'club-gradient text-white shadow' : 'glass-card text-zinc-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tb.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="flex-1 min-h-0 glass-card rounded-2xl p-4 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center justify-between shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{tal.payoutProjection}</h2>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[11px] font-bold">
              {tal.payoutProtection}
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                  <th className="p-3">{tal.partnerTable}</th>
                  <th className="p-3">{tal.multiplier}</th>
                  <th className="p-3">{tal.redemptions}</th>
                  <th className="p-3">{tal.points}</th>
                  <th className="p-3 text-right">{tal.venuePool}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                {(allianceAdmin.venuePayouts || []).slice(0, 20).map((vp: any) => (
                  <tr key={vp.venueId}>
                    <td className="p-3">
                      <div className="font-bold">{vp.venueName}</div>
                      <div className="text-[11px] text-zinc-500">{vp.city} · {vp.benefitsCount} Benefits</div>
                    </td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded bg-violet-500/15 text-violet-400 font-mono font-bold text-xs">{vp.multiplier ?? 1}×</span></td>
                    <td className="p-3 font-mono">{vp.redemptionCount}</td>
                    <td className="p-3 font-mono font-bold">{vp.pointsRedeemed}</td>
                    <td className="p-3 text-right font-mono font-black text-emerald-400">{formatEur(vp.payoutCents, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settlements' && (
        <div className="flex-1 min-h-0 glass-card rounded-2xl p-4 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                  <th className="p-3">{tal.settlementId}</th>
                  <th className="p-3">{tal.period}</th>
                  <th className="p-3">{tal.points}</th>
                  <th className="p-3 text-right">{tal.venuePool}</th>
                  <th className="p-3 text-right">{tal.settledBy}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                {(allianceAdmin.settlementHistory || []).map((st: any) => (
                  <tr key={st.id}>
                    <td className="p-3 font-mono text-xs font-bold text-violet-400">{st.id}</td>
                    <td className="p-3 font-bold">{st.periodLabel}</td>
                    <td className="p-3 font-mono">{st.totalPoints}</td>
                    <td className="p-3 text-right font-mono font-black text-emerald-400">{formatEur(st.alliancePoolCents, locale)}</td>
                    <td className="p-3 text-right text-xs text-zinc-500">{st.settledBy} · {new Date(st.settledAt).toLocaleDateString(locale)}</td>
                  </tr>
                ))}
                {(allianceAdmin.settlementHistory || []).length === 0 && (
                  <tr><td colSpan={5} className="p-10 text-center text-xs text-zinc-500">{c.noResults}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'config' && (
        <div className="flex-1 min-h-0 flex flex-col gap-3">
          {/* Compact Benefit Library Strip */}
          <div className="glass-card rounded-xl px-3.5 py-2.5 space-y-2 shrink-0">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              {tal.benefitLibrary} ({allianceAdmin.benefitTypes.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {allianceAdmin.benefitTypes.map((bt: any) => (
                <div key={bt.id} className="px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] flex items-center gap-2 text-xs">
                  <span className="font-bold">{bt.name}</span>
                  <span className="font-mono text-[10px] text-violet-400 font-black">{bt.basePoints}pt</span>
                  <button type="button" onClick={() => onOpenBenefitModal(bt)} className="text-zinc-400 hover:text-white cursor-pointer"><Pencil className="w-3 h-3" /></button>
                  <button type="button" onClick={() => onDeleteBenefitType(bt.id)} className="text-zinc-400 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          </div>

          <AdminToolbar
            search={search}
            onSearchChange={(v) => { setSearch(v); setPage(1); }}
            totalCount={filteredPartners.length}
            hasActiveFilters={Boolean(search || cityFilter !== 'all' || activeFilter !== 'all')}
            onReset={() => { setSearch(''); setCityFilter('all'); setActiveFilter('all'); setPage(1); }}
            onRefresh={onRefresh}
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
                  value={activeFilter}
                  onChange={(val) => { setActiveFilter(val as any); setPage(1); }}
                  size="sm"
                  options={[
                    { value: 'all', label: c.allStatuses },
                    { value: 'active', label: c.active },
                    { value: 'off', label: 'Off' },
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
                        <th className="p-2.5">{tal.partnerTable}</th>
                        <th className="p-2.5">{tal.multiplier}</th>
                        <th className="p-2.5">{tal.activeBenefits}</th>
                        <th className="p-2.5 text-right">{c.status}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                      {paginatedPartners.map((v) => (
                        <tr
                          key={v.id}
                          onClick={() => setSelectedVenueId(v.id)}
                          className={`cursor-pointer transition-colors ${
                            selectedVenue?.id === v.id ? 'bg-violet-500/12' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="p-3.5">
                            <div className="font-bold">{v.name}</div>
                            <div className="text-[11px] text-zinc-500 uppercase">{v.city} · {v.kind}</div>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-violet-400">{v.multiplier ?? 1}×</td>
                          <td className="p-3.5 font-mono">{(v.benefits || []).length}</td>
                          <td className="p-3.5 text-right">
                            <StatusBadge status={v.allianceActive ? 'active' : 'draft'} label={v.allianceActive ? c.active : 'OFF'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <AdminPagination page={page} pageSize={pageSize} total={filteredPartners.length} onPageChange={setPage} />
              </>
            }
            inspector={
              !selectedVenue ? null : (
                <div className="space-y-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase text-amber-400">{selectedVenue.city} · {selectedVenue.kind}</span>
                      <h3 className="text-lg font-bold font-display">{selectedVenue.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleVenue(selectedVenue.id)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                        selectedVenue.allianceActive ? 'bg-amber-400 text-black' : 'bg-black/10 dark:bg-white/10 text-zinc-400'
                      }`}
                    >
                      {selectedVenue.allianceActive ? c.active : 'OFF'}
                    </button>
                  </div>

                  {selectedPayout && (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                        <div className="text-[10px] uppercase text-zinc-500 font-bold">{tal.redemptions}</div>
                        <div className="text-base font-black">{selectedPayout.redemptionCount} ({selectedPayout.pointsRedeemed}pt)</div>
                      </div>
                      <div className="p-3 rounded-xl bg-black/[0.03] dark:bg-white/[0.04]">
                        <div className="text-[10px] uppercase text-zinc-500 font-bold">{tal.venuePool}</div>
                        <div className="text-base font-black text-emerald-400">{formatEur(selectedPayout.payoutCents, locale)}</div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">{tal.multiplier}</label>
                    <select
                      value={selectedVenue.multiplier ?? 1}
                      onChange={(e) => onMultiplierChange(selectedVenue.id, Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10 font-bold"
                    >
                      {[0.5, 0.8, 1, 1.2, 1.5, 2].map((m) => (
                        <option key={m} value={m}>{m}×</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase text-zinc-500">{tal.activeBenefits}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedVenue.benefits || []).map((b: any) => (
                        <span key={b.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-400 font-bold">
                          {b.name} (T{b.requiredTier}+)
                          <button
                            type="button"
                            onClick={() => onRemoveVenueBenefit(selectedVenue.id, b.id)}
                            className="hover:text-rose-400 cursor-pointer ml-1"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {(selectedVenue.benefits || []).length === 0 && <span className="text-zinc-500">—</span>}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-black/10 dark:border-white/10 space-y-2">
                    <div className="font-bold">{tal.assignBenefit}</div>
                    <select
                      value={assignBtId}
                      onChange={(e) => setAssignBtId(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10"
                    >
                      {allianceAdmin.benefitTypes.map((bt: any) => (
                        <option key={bt.id} value={bt.id}>{bt.name} ({bt.basePoints}pt)</option>
                      ))}
                    </select>
                    <select
                      value={assignTier}
                      onChange={(e) => setAssignTier(Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10"
                    >
                      <option value={1}>Tier 1+ (Explorer)</option>
                      <option value={2}>Tier 2+ (Premium)</option>
                      <option value={3}>Tier 3 (Elite)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onAssignBenefit({ id: selectedVenue.id, name: selectedVenue.name }, assignBtId, assignTier)}
                      className="w-full py-2 rounded-xl club-gradient text-white font-bold cursor-pointer"
                    >
                      + {tal.assignBenefit}
                    </button>
                  </div>
                </div>
              )
            }
          />
        </div>
      )}
    </div>
  );
}

export function AdminSecuritySection({
  mode,
  fraudLogs,
  auditLogs,
  onRefresh,
}: {
  mode: 'fraud' | 'audit';
  fraudLogs: any[];
  auditLogs: any[];
  onRefresh: () => void;
}) {
  const { locale, t } = useApp();
  const c = t.admin.common;
  const ts = t.admin.security;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [reviewedFraudIds, setReviewedFraudIds] = useState<number[]>([]);

  const filteredFraud = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fraudLogs.filter((f) => {
      if (categoryFilter === 'duplicate' && !f.reason.toLowerCase().includes('gescannt')) return false;
      if (categoryFilter === 'invalid' && f.reason.toLowerCase().includes('gescannt')) return false;
      if (q) {
        return (
          (f.qrToken || '').toLowerCase().includes(q) ||
          (f.reason || '').toLowerCase().includes(q) ||
          (f.staffName || '').toLowerCase().includes(q) ||
          (f.ipAddress || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [fraudLogs, search, categoryFilter]);

  const entityTypes = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.entityType).filter(Boolean))).sort(), [auditLogs]);

  const filteredAudit = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (categoryFilter !== 'all' && l.entityType !== categoryFilter) return false;
      if (q) {
        return (
          (l.action || '').toLowerCase().includes(q) ||
          (l.entityType || '').toLowerCase().includes(q) ||
          (l.userName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, search, categoryFilter]);

  const pageSize = 15;
  const list = mode === 'fraud' ? filteredFraud : filteredAudit;
  const paginated = list.slice((page - 1) * pageSize, page * pageSize);
  const selected = list.find((x: any) => x.id === selectedId) || paginated[0] || null;

  const uniqueIps = new Set(fraudLogs.map((f) => f.ipAddress).filter(Boolean)).size;
  const dupCount = fraudLogs.filter((f) => (f.reason || '').toLowerCase().includes('gescannt')).length;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader
        title={mode === 'fraud' ? `${ts.fraudTitle} (${fraudLogs.length})` : `${ts.auditTitle} (${auditLogs.length})`}
        subtitle={mode === 'fraud' ? ts.fraudSubtitle : ts.auditSubtitle}
        icon={mode === 'fraud' ? AlertTriangle : ScrollText}
      />

      {mode === 'fraud' && (
        <AdminKpiBar
          items={[
            { id: 'all', label: ts.totalIncidents, value: fraudLogs.length, icon: AlertTriangle, accent: 'text-rose-400', active: categoryFilter === 'all', onClick: () => { setCategoryFilter('all'); setPage(1); } },
            { id: 'dup', label: ts.duplicateScans, value: dupCount, icon: Shield, accent: 'text-amber-400', active: categoryFilter === 'duplicate', onClick: () => { setCategoryFilter('duplicate'); setPage(1); } },
            { id: 'inv', label: ts.invalidSigs, value: fraudLogs.length - dupCount, icon: AlertTriangle, accent: 'text-pink-400', active: categoryFilter === 'invalid', onClick: () => { setCategoryFilter('invalid'); setPage(1); } },
            { id: 'ips', label: ts.uniqueIps, value: uniqueIps, icon: Server, accent: 'text-cyan-400' },
          ]}
        />
      )}

      <AdminToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        totalCount={list.length}
        hasActiveFilters={Boolean(search || categoryFilter !== 'all')}
        onReset={() => { setSearch(''); setCategoryFilter('all'); setPage(1); }}
        onRefresh={onRefresh}
        onExportCsv={() =>
          mode === 'fraud'
            ? downloadCsv('clubify-fraud.csv', ['ID', 'Token', 'Reason', 'Staff', 'IP', 'Date'], filteredFraud.map((f) => [f.id, f.qrToken, f.reason, f.staffName, f.ipAddress || '', f.createdAt]))
            : downloadCsv('clubify-audit.csv', ['ID', 'Action', 'Entity', 'EntityId', 'Actor', 'IP', 'Date'], filteredAudit.map((l) => [l.id, l.action, l.entityType, l.entityId || '', l.userName || 'System', l.ipAddress || '', l.createdAt]))
        }
        filters={
          mode === 'audit' ? (
            <CustomSelect
              value={categoryFilter}
              onChange={(val) => { setCategoryFilter(val); setPage(1); }}
              size="sm"
              options={[
                { value: 'all', label: c.allTypes },
                ...entityTypes.map((et) => ({ value: et, label: et })),
              ]}
            />
          ) : undefined
        }
      />

      <AdminMasterDetail
        list={
          <>
            <div className="flex-1 min-h-0 overflow-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D0D17]/95 backdrop-blur-md">
                  <tr className="border-b border-black/8 dark:border-white/[0.08] text-left text-[11px] uppercase text-zinc-500">
                    <th className="p-2.5">{mode === 'fraud' ? ts.incidentInspector : ts.action}</th>
                    <th className="p-2.5">{mode === 'fraud' ? ts.staffReporter : ts.actor}</th>
                    <th className="p-2.5">{ts.ipAddress}</th>
                    <th className="p-2.5 text-right">{c.date}</th>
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
                        {mode === 'fraud' ? (
                          <>
                            <div className="font-bold text-rose-400 truncate max-w-[260px]">{row.reason}</div>
                            <div className="font-mono text-[11px] text-zinc-500">{row.qrToken}</div>
                          </>
                        ) : (
                          <>
                            <div className="font-mono text-xs font-bold text-violet-400">{row.action}</div>
                            <div className="text-[11px] text-zinc-500">{row.entityType} {row.entityId ? `#${row.entityId}` : ''}</div>
                          </>
                        )}
                      </td>
                      <td className="p-3.5 text-xs text-zinc-400">{mode === 'fraud' ? row.staffName : row.userName || 'System'}</td>
                      <td className="p-3.5 font-mono text-xs text-zinc-500">{row.ipAddress || '—'}</td>
                      <td className="p-3.5 text-right text-xs text-zinc-500 whitespace-nowrap">
                        {new Date(row.createdAt).toLocaleString(locale)}
                      </td>
                    </tr>
                  ))}
                  {paginated.length === 0 && (
                    <tr><td colSpan={4} className="p-10 text-center text-xs text-zinc-500">{c.noResults}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <AdminPagination page={page} pageSize={pageSize} total={list.length} onPageChange={setPage} />
          </>
        }
        inspector={
          !selected ? null : mode === 'fraud' ? (
            <div className="space-y-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-black text-rose-400 uppercase">INCIDENT #{selected.id}</span>
                  <h3 className="text-base font-bold mt-0.5">{selected.reason}</h3>
                </div>
                <StatusBadge status={reviewedFraudIds.includes(selected.id) ? 'resolved' : 'open'} />
              </div>
              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-2">
                <div className="flex justify-between"><span className="text-zinc-500">QR Token</span><span className="font-mono font-bold">{selected.qrToken}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">{ts.staffReporter}</span><strong>{selected.staffName}</strong></div>
                <div className="flex justify-between"><span className="text-zinc-500">{ts.ipAddress}</span><span className="font-mono">{selected.ipAddress || '—'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">{c.date}</span><span>{new Date(selected.createdAt).toLocaleString(locale)}</span></div>
              </div>
              {!reviewedFraudIds.includes(selected.id) && (
                <button
                  type="button"
                  onClick={() => setReviewedFraudIds((p) => [...p, selected.id])}
                  className="w-full py-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold cursor-pointer"
                >
                  ✓ {ts.dismissFalsePositive}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <span className="font-mono text-violet-400 font-bold">{selected.action}</span>
                <h3 className="text-base font-bold mt-0.5">{selected.entityType} {selected.entityId ? `#${selected.entityId}` : ''}</h3>
              </div>
              <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] space-y-1.5">
                <div className="flex justify-between"><span className="text-zinc-500">{ts.actor}</span><strong>{selected.userName || 'System'}</strong></div>
                <div className="flex justify-between"><span className="text-zinc-500">{ts.ipAddress}</span><span className="font-mono">{selected.ipAddress || '—'}</span></div>
                <div className="flex justify-between"><span className="text-zinc-500">{c.date}</span><span>{new Date(selected.createdAt).toLocaleString(locale)}</span></div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-zinc-500">{ts.changesDiff}</div>
                <pre className="p-3 rounded-xl bg-black/80 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-60">
                  {(() => {
                    try {
                      return JSON.stringify(JSON.parse(selected.changes || '{}'), null, 2);
                    } catch {
                      return selected.changes || '{}';
                    }
                  })()}
                </pre>
              </div>
            </div>
          )
        }
      />
    </div>
  );
}

export function AdminSettingsSection({
  platForm,
  setPlatForm,
  onSaveSettings,
  savingSettings,
  integrations,
  broadcastHistory,
  usersCount,
  bcTitle,
  setBcTitle,
  bcMessage,
  setBcMessage,
  bcRole,
  setBcRole,
  onSendBroadcast,
  sendingBroadcast,
}: {
  platForm: any;
  setPlatForm: (fn: (prev: any) => any) => void;
  onSaveSettings: () => void;
  savingSettings: boolean;
  integrations: any[];
  broadcastHistory: any[];
  usersCount: number;
  bcTitle: string;
  setBcTitle: (v: string) => void;
  bcMessage: string;
  setBcMessage: (v: string) => void;
  bcRole: string;
  setBcRole: (v: string) => void;
  onSendBroadcast: () => void;
  sendingBroadcast: boolean;
}) {
  const { locale, t } = useApp();
  const st = t.admin.settings;
  const c = t.admin.common;

  const [tab, setTab] = useState<'general' | 'flags' | 'mobility' | 'integrations' | 'broadcast'>('general');

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3">
      <AdminPageHeader title={st.title} subtitle={st.subtitle} icon={Settings} />

      <div className="flex flex-wrap gap-2 border-b border-black/10 dark:border-white/10 pb-2 shrink-0">
        {(
          [
            { id: 'general', label: st.tabGeneral, icon: Sliders },
            { id: 'flags', label: st.tabFlags, icon: Shield },
            { id: 'mobility', label: 'Mobility & Affiliate', icon: Car },
            { id: 'integrations', label: st.tabIntegrations, icon: Server },
            { id: 'broadcast', label: `${st.tabBroadcast} (${broadcastHistory.length})`, icon: Megaphone },
          ] as const
        ).map((tb) => {
          const Icon = tb.icon;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === tb.id ? 'club-gradient text-white shadow' : 'glass-card text-zinc-500'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tb.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
      {tab === 'general' && (
        <form
          onSubmit={(e) => { e.preventDefault(); onSaveSettings(); }}
          className="glass-card rounded-2xl p-6 max-w-2xl space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{st.platformName}</label>
              <input value={platForm.platformName} onChange={(e) => setPlatForm((p) => ({ ...p, platformName: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{st.supportEmail}</label>
              <input type="email" value={platForm.supportEmail} onChange={(e) => setPlatForm((p) => ({ ...p, supportEmail: e.target.value }))} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{st.organizerSplitPct}</label>
              <input type="number" min={50} max={100} value={platForm.revenueSplit} onChange={(e) => setPlatForm((p) => ({ ...p, revenueSplit: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-bold" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{st.alliancePoolPct}</label>
              <input type="number" min={50} max={95} value={platForm.alliancePoolPct} onChange={(e) => setPlatForm((p) => ({ ...p, alliancePoolPct: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-bold" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{st.vatRatePct}</label>
              <input type="number" min={0} max={30} value={platForm.vatRatePct} onChange={(e) => setPlatForm((p) => ({ ...p, vatRatePct: Number(e.target.value) }))} className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-bold" />
            </div>
          </div>
          <button type="submit" disabled={savingSettings} className="px-6 py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
            {st.saveSettings}
          </button>
        </form>
      )}

      {tab === 'flags' && (
        <div className="glass-card rounded-2xl p-6 max-w-2xl space-y-3">
          {(
            [
              { key: 'registrationsOpen', label: st.flagRegistrations },
              { key: 'flashDealsEnabled', label: st.flagFlashDeals },
              { key: 'autoTranslateEnabled', label: st.flagAutoTranslate },
              { key: 'allianceEnabled', label: st.flagAlliance },
              { key: 'maintenanceMode', label: st.flagMaintenance },
            ] as const
          ).map((flg) => (
            <label key={flg.key} className="flex items-center justify-between p-3.5 rounded-xl border border-black/8 dark:border-white/8 cursor-pointer hover:border-violet-500/40">
              <span className="text-sm font-semibold">{flg.label}</span>
              <input
                type="checkbox"
                checked={Boolean(platForm[flg.key])}
                onChange={(e) => setPlatForm((p) => ({ ...p, [flg.key]: e.target.checked }))}
                className="w-5 h-5 accent-violet-600 cursor-pointer"
              />
            </label>
          ))}
          <button type="button" disabled={savingSettings} onClick={onSaveSettings} className="mt-2 px-6 py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
            {st.saveSettings}
          </button>
        </div>
      )}

      {tab === 'mobility' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveSettings();
          }}
          className="space-y-4 max-w-3xl"
        >
          {/* Live Click KPIs */}
          <div className="grid grid-cols-3 gap-3">
            <div className="glass-card rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-zinc-500">Uber Klicks</div>
              <div className="text-2xl font-black mt-1 text-white">{platForm.uberClicks ?? 0}</div>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-zinc-500">Bolt Klicks</div>
              <div className="text-2xl font-black mt-1 text-emerald-400">{platForm.boltClicks ?? 0}</div>
            </div>
            <div className="glass-card rounded-2xl p-4">
              <div className="text-[11px] font-bold uppercase text-zinc-500">Taxi Klicks</div>
              <div className="text-2xl font-black mt-1 text-amber-400">{platForm.taxiClicks ?? 0}</div>
            </div>
          </div>

          {/* Uber Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold">Uber Affiliate / Deep-Link</div>
                <div className="text-xs text-zinc-500">
                  Ziel-Lokal wird automatisch vorausgefüllt. Optional Impact/Uber Client-ID oder Tracking-URL hinterlegen.
                </div>
              </div>
              <input
                type="checkbox"
                checked={platForm.uberEnabled !== false}
                onChange={(e) => setPlatForm((p) => ({ ...p, uberEnabled: e.target.checked }))}
                className="w-5 h-5 accent-violet-600 cursor-pointer shrink-0"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Uber Client ID (optional)
                </label>
                <input
                  value={platForm.uberClientId || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, uberClientId: e.target.value }))}
                  placeholder="z.B. clubify_at_partner"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Custom Affiliate URL (optional)
                </label>
                <input
                  value={platForm.uberAffiliateUrl || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, uberAffiliateUrl: e.target.value }))}
                  placeholder="https://m.uber.com/... (überschreibt Standard-Link)"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Bolt Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold">Bolt Partner & Promo-Code</div>
                <div className="text-xs text-zinc-500">
                  Öffnet Bolt mit Zielkoordinaten oder deinem Partner-Link + optionalem Promo-Code-Badge im Navi.
                </div>
              </div>
              <input
                type="checkbox"
                checked={platForm.boltEnabled !== false}
                onChange={(e) => setPlatForm((p) => ({ ...p, boltEnabled: e.target.checked }))}
                className="w-5 h-5 accent-violet-600 cursor-pointer shrink-0"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Bolt Partner / Affiliate URL (optional)
                </label>
                <input
                  value={platForm.boltAffiliateUrl || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, boltAffiliateUrl: e.target.value }))}
                  placeholder="https://bolt.eu/... (leer = direkter App-Deep-Link)"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Bolt Promo-Code (optional)
                </label>
                <input
                  value={platForm.boltPromoCode || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, boltPromoCode: e.target.value }))}
                  placeholder="z.B. CLUBIFY10"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          {/* Local Taxi Partner Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold">Lokaler Taxi-Partner (z. B. Taxi 40100 / FREE NOW)</div>
                <div className="text-xs text-zinc-500">
                  Ideal für fixe Placement-Deals in Wien, Graz, Salzburg oder München.
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(platForm.taxiEnabled)}
                onChange={(e) => setPlatForm((p) => ({ ...p, taxiEnabled: e.target.checked }))}
                className="w-5 h-5 accent-violet-600 cursor-pointer shrink-0"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Button-Name
                </label>
                <input
                  value={platForm.taxiLabel || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, taxiLabel: e.target.value }))}
                  placeholder="Taxi 40100"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">
                  Link oder Telefon (tel:+43...)
                </label>
                <input
                  value={platForm.taxiUrl || ''}
                  onChange={(e) => setPlatForm((p) => ({ ...p, taxiUrl: e.target.value }))}
                  placeholder="tel:+43140100 oder https://..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="px-6 py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer"
          >
            {st.saveSettings}
          </button>
        </form>
      )}

      {tab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {integrations.map((it) => (
            <div key={it.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-sm">{it.name}</div>
                <StatusBadge status="active" label={it.status} />
              </div>
              <p className="text-xs text-zinc-500">{it.detail}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => { e.preventDefault(); onSendBroadcast(); }}
            className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-pink-400" />
                {st.broadcastTitle}
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">{st.broadcastSub}</p>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">{st.targetAudience}</label>
              <select value={bcRole} onChange={(e) => setBcRole(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D0D18] border border-black/10 dark:border-white/10 text-xs font-bold">
                <option value="all">{c.all} ({usersCount})</option>
                {ALL_ROLES.map((r) => <option key={r} value={r}>{c.role}: {r}</option>)}
              </select>
            </div>
            <input value={bcTitle} onChange={(e) => setBcTitle(e.target.value)} required placeholder={st.subject} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm" />
            <textarea rows={3} value={bcMessage} onChange={(e) => setBcMessage(e.target.value)} required placeholder={st.message} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm" />
            <button type="submit" disabled={sendingBroadcast} className="w-full py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
              {st.sendBroadcast}
            </button>
          </form>

          <div className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{st.broadcastHistory}</h2>
            <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
              {broadcastHistory.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-sm">{b.title}</div>
                    <div className="text-zinc-500">{b.sentBy} · {b.targetRole} · {new Date(b.createdAt).toLocaleString(locale)}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-400 font-bold shrink-0">
                    {b.recipientsCount} {st.recipients}
                  </span>
                </div>
              ))}
              {broadcastHistory.length === 0 && (
                <p className="py-8 text-center text-xs text-zinc-500">{c.noResults}</p>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
