import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flame, Zap, CheckCircle2 } from 'lucide-react';
import type { CrowdLevel, VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import { DashboardShell } from '../../components/DashboardShell';
import { ScannerPage } from '../ScannerPage';
import { hapticNotification } from '../../lib/native';

export function BouncerSuitePage() {
  const { section } = useParams();
  const active = section || 'scan';
  const qc = useQueryClient();
  const { toast } = useApp();

  const [memberToken, setMemberToken] = useState('ALLIANCE:8');
  const [selectedVenueId, setSelectedVenueId] = useState<number>(1);
  const [selectedBenefitId, setSelectedBenefitId] = useState<number>(1);
  const [waitMinutes, setWaitMinutes] = useState(10);

  const { data: venuesData } = useQuery({
    queryKey: ['venues-for-bouncer'],
    queryFn: () => apiFetch<{ venues: VenueListItemDTO[] }>('/api/v1/venues'),
  });

  const { data: allianceData } = useQuery({
    queryKey: ['alliance-for-bouncer'],
    queryFn: () => apiFetch<any>('/api/v1/alliance/overview'),
  });

  const redeemMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ message: string }>('/api/v1/alliance/redeem', {
        method: 'POST',
        body: JSON.stringify({
          venueId: selectedVenueId,
          benefitId: selectedBenefitId,
          memberToken,
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      toast(res.message, 'success');
    },
    onError: (e: any) => {
      hapticNotification('error');
      toast(e.message, 'error');
    },
  });

  const crowdMutation = useMutation({
    mutationFn: ({ venueId, crowdLevel }: { venueId: number; crowdLevel: CrowdLevel }) =>
      apiFetch(`/api/v1/venues/${venueId}/crowd`, {
        method: 'PATCH',
        body: JSON.stringify({ crowdLevel, waitMinutes }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Live-Auslastung aktualisiert!', 'success');
      qc.invalidateQueries({ queryKey: ['venues-for-bouncer'] });
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const partners = allianceData?.partners || [];
  const activePartner = partners.find((p: any) => p.id === selectedVenueId) || partners[0];

  return (
    <DashboardShell roleOverride="bouncer">
      {active === 'scan' && <ScannerPage />}

      {active === 'alliance' && (
        <div className="max-w-xl mx-auto glass-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Alliance Tür-Einlösung
            </span>
            <h1 className="text-2xl font-bold font-display mt-1">Member-Pass einlösen</h1>
            <p className="text-sm text-zinc-500 mt-1">
              QR-Code (`ALLIANCE:ID`), E-Mail oder Referral-Code des Gastes eingeben — Punkte werden sofort gutgeschrieben.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Partner-Location</label>
              <select
                value={activePartner?.id || selectedVenueId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setSelectedVenueId(id);
                  const found = partners.find((p: any) => p.id === id);
                  if (found?.benefits?.[0]) setSelectedBenefitId(found.benefits[0].id);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-sm"
              >
                {partners.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Benefit</label>
              <select
                value={selectedBenefitId}
                onChange={(e) => setSelectedBenefitId(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-sm"
              >
                {(activePartner?.benefits || []).map((b: any) => (
                  <option key={b.id} value={b.id}>
                    {b.name} (+{b.basePoints} Pkt · Tier {b.requiredTier}+)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Member QR-Token / E-Mail</label>
              <input
                value={memberToken}
                onChange={(e) => setMemberToken(e.target.value)}
                placeholder="z.B. ALLIANCE:8 oder user@clubify.test"
                className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-mono"
              />
            </div>

            <button
              type="button"
              disabled={redeemMutation.isPending}
              onClick={() => redeemMutation.mutate()}
              className="w-full py-3.5 rounded-2xl club-gradient text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {redeemMutation.isPending ? 'Prüfe...' : 'Benefit jetzt einlösen'}
            </button>
          </div>
        </div>
      )}

      {active === 'crowd' && (
        <div className="max-w-2xl mx-auto space-y-5">
          <div>
            <h1 className="text-2xl font-bold font-display flex items-center gap-2">
              <Flame className="w-6 h-6 text-amber-400" />
              Live Tür-Ampel &amp; Wartezeit
            </h1>
            <p className="text-sm text-zinc-500">
              Updates erscheinen sofort auf der Karte und der Location-Detailseite.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-zinc-500">Geschätzte Wartezeit (Min.)</label>
              <input
                type="number"
                min={0}
                max={180}
                value={waitMinutes}
                onChange={(e) => setWaitMinutes(Number(e.target.value))}
                className="w-24 px-3 py-1.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-bold text-center"
              />
            </div>

            <div className="space-y-3">
              {(venuesData?.venues || []).slice(0, 4).map((v) => (
                <div key={v.id} className="p-4 rounded-2xl border border-black/8 dark:border-white/8 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold">{v.name}</div>
                    <span className="text-xs text-zinc-500">
                      Aktuell: <strong className="uppercase">{v.crowdLevel}</strong> ({v.waitMinutes} Min)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'chill', label: 'Entspannt', cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
                        { id: 'busy', label: 'Gut voll', cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
                        { id: 'packed', label: 'Schlange', cls: 'bg-orange-500/15 text-orange-500 border-orange-500/30' },
                        { id: 'full', label: 'Stopp', cls: 'bg-rose-500/15 text-rose-500 border-rose-500/30' },
                      ] as const
                    ).map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => crowdMutation.mutate({ venueId: v.id, crowdLevel: lvl.id })}
                        className={`py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${lvl.cls}`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
