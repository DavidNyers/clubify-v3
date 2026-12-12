import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
  TrendingUp,
  Ticket,
  Calendar,
  Armchair,
  Plus,
  Trash2,
  Check,
  X,
  Users,
  Flame,
  Sparkles,
  Zap,
  ExternalLink,
  CheckCircle2,
  ListChecks,
  Copy,
  Code2,
  Clock,
  Sliders,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase, type CrowdLevel, type LocalizedFields, type UserRole } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import { DashboardShell } from '../../components/DashboardShell';
import { MultiLangField } from '../../components/MultiLangField';
import { SubscriptionsPage } from '../SubscriptionsPage';
import { hapticNotification, hapticTap } from '../../lib/native';

const TIMELINE_HOURS = ['18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00', '03:00'];

export function VenueOwnerSuitePage({
  roleMode,
}: {
  roleMode: Extract<UserRole, 'club_owner' | 'bar_owner' | 'event_manager'>;
}) {
  const { section } = useParams();
  const active = section || 'overview';
  const qc = useQueryClient();
  const { user, locale, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  const [tableSubTab, setTableSubTab] = useState<'board' | 'timeline' | 'inventory' | 'integrations'>('board');

  // Inline Single-Venue Quick Edit State
  const [vName, setVName] = useState('');
  const [vDesc, setVDesc] = useState('');
  const [vDresscode, setVDresscode] = useState('');
  const [vMinAge, setVMinAge] = useState(18);
  const [vCapacity, setVCapacity] = useState(400);
  const [vTranslations, setVTranslations] = useState<LocalizedFields>({});
  const [fdTranslations, setFdTranslations] = useState<LocalizedFields>({});

  // Table Management form state
  const [zoneName, setZoneName] = useState('');
  const [zoneColor, setZoneColor] = useState('#8b5cf6');
  const [tableLabel, setTableLabel] = useState('');
  const [tableCap, setTableCap] = useState(6);
  const [tableMinSpendEur, setTableMinSpendEur] = useState('250');
  const [tableZoneId, setTableZoneId] = useState<number | ''>('');
  const [walkInName, setWalkInName] = useState('');
  const [walkInGuests, setWalkInGuests] = useState(4);
  const [walkInTableId, setWalkInTableId] = useState<number | ''>('');

  // Staff inline
  const [staffEmail, setStaffEmail] = useState('');

  // Alliance Scanner
  const [memberToken, setMemberToken] = useState('ALLIANCE:8');
  const [selectedBenefitId, setSelectedBenefitId] = useState<number>(1);

  // Happy Hour & Phase-2 #5 Flash Deal
  const [hhStart, setHhStart] = useState('18:00');
  const [hhEnd, setHhEnd] = useState('21:00');
  const [hhDesc, setHhDesc] = useState('2-for-1 Signature Cocktails & Prosecco');
  const [fdTitle, setFdTitle] = useState('Gratis Eintritt bis 00:30');
  const [fdBadge, setFdBadge] = useState('FREE ENTRY');
  const [fdMinutes, setFdMinutes] = useState(60);
  const [fdMaxClaims, setFdMaxClaims] = useState(30);

  const kindParam = roleMode === 'bar_owner' ? '?kind=bar' : roleMode === 'club_owner' ? '?kind=club' : '';

  const { data, isLoading } = useQuery({
    queryKey: ['organizer-dashboard', roleMode],
    queryFn: () => apiFetch<any>(`/api/v1/organizer/dashboard${kindParam}`),
    enabled: Boolean(user),
  });

  // Single-Venue First: pick user's primary venue (or Admin's selected preview venue)
  const primaryVenue =
    data?.venues?.find((v: any) => v.id === selectedVenueId) || data?.venues?.[0] || null;

  useEffect(() => {
    if (primaryVenue) {
      setVName(primaryVenue.name || '');
      setVDesc(primaryVenue.description || '');
      setVDresscode(primaryVenue.dresscode || 'Smart Casual');
      setVMinAge(primaryVenue.minAge || 18);
      setVCapacity(primaryVenue.capacity || 400);
      setVTranslations(primaryVenue.translationsParsed || {});
      if (primaryVenue.happyHourParsed) {
        setHhStart(primaryVenue.happyHourParsed.startTime || '18:00');
        setHhEnd(primaryVenue.happyHourParsed.endTime || '21:00');
        setHhDesc(primaryVenue.happyHourParsed.description || '');
      }
    }
  }, [primaryVenue?.id]);

  const { data: tableData, refetch: refetchTables } = useQuery({
    queryKey: ['venue-tables-mgmt', primaryVenue?.id],
    queryFn: () => apiFetch<any>(`/api/v1/tables/venue/${primaryVenue!.id}`),
    enabled: Boolean(primaryVenue?.id && active === 'tables'),
  });

  const { data: staffData, refetch: refetchStaff } = useQuery({
    queryKey: ['venue-staff', primaryVenue?.id],
    queryFn: () => apiFetch<{ staff: any[] }>(`/api/v1/venues/${primaryVenue!.id}/staff`),
    enabled: Boolean(primaryVenue?.id && active === 'venue'),
  });

  const { data: allianceOverview } = useQuery({
    queryKey: ['alliance-owner-scan'],
    queryFn: () => apiFetch<any>('/api/v1/alliance/overview'),
    enabled: active === 'alliance',
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['organizer-dashboard', roleMode] });
    refetchTables();
    refetchStaff();
  };

  const crowdMutation = useMutation({
    mutationFn: ({ venueId, crowdLevel, waitMinutes }: { venueId: number; crowdLevel: CrowdLevel; waitMinutes: number }) =>
      apiFetch(`/api/v1/venues/${venueId}/crowd`, {
        method: 'PATCH',
        body: JSON.stringify({ crowdLevel, waitMinutes }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Live Tür-Ampel aktualisiert!', 'success');
      refresh();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const saveQuickVenueMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/venues/${primaryVenue!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          kind: primaryVenue!.kind,
          name: vName,
          description: vDesc,
          address: primaryVenue!.address,
          city: primaryVenue!.city,
          country: primaryVenue!.country || 'AT',
          lat: primaryVenue!.lat,
          lng: primaryVenue!.lng,
          capacity: vCapacity,
          priceLevel: primaryVenue!.priceLevel || 2,
          minAge: vMinAge,
          dresscode: vDresscode,
          translations: vTranslations,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Location-Daten gespeichert!', 'success');
      refresh();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const launchFlashDealMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/social/flash-deals', {
        method: 'POST',
        body: JSON.stringify({
          venueId: primaryVenue!.id,
          title: fdTitle,
          discountLabel: fdBadge,
          durationMinutes: fdMinutes,
          maxClaims: fdMaxClaims,
          translations: fdTranslations,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('⚡ Flash-Deal gestartet & Geo-Push an Gäste gesendet!', 'success');
      refresh();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const stopFlashDealMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/social/flash-deals/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast('Flash-Deal beendet.', 'success');
      refresh();
    },
  });

  const verifyEventMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'approved' | 'rejected' }) =>
      apiFetch(`/api/v1/events/${id}/verify`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Event-Anfrage bearbeitet!', 'success');
      refresh();
    },
  });

  const addZoneMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/tables/venue/${primaryVenue!.id}/zones`, {
        method: 'POST',
        body: JSON.stringify({ name: zoneName, color: zoneColor }),
      }),
    onSuccess: () => {
      setZoneName('');
      toast('Bereich erstellt!', 'success');
      refetchTables();
    },
  });

  const deleteZoneMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/tables/zones/${id}`, { method: 'DELETE' }),
    onSuccess: () => refetchTables(),
  });

  const addTableMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/tables/venue/${primaryVenue!.id}/tables`, {
        method: 'POST',
        body: JSON.stringify({
          label: tableLabel,
          capacity: tableCap,
          zoneId: tableZoneId || null,
          minSpendCents: Math.round((Number(tableMinSpendEur) || 0) * 100),
        }),
      }),
    onSuccess: () => {
      setTableLabel('');
      toast('Tisch hinzugefügt!', 'success');
      refetchTables();
    },
  });

  const deleteTableMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/tables/tables/${id}`, { method: 'DELETE' }),
    onSuccess: () => refetchTables(),
  });

  const walkInMutation = useMutation({
    mutationFn: () => {
      const now = new Date();
      return apiFetch(`/api/v1/tables/venue/${primaryVenue!.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({
          tableId: walkInTableId || null,
          reservedDate: now.toISOString().slice(0, 10),
          reservedTime: now.toTimeString().slice(0, 5),
          guestCount: walkInGuests,
          durationMinutes: 120,
          source: 'walk-in',
          contactName: walkInName || 'Walk-in Gast',
        }),
      });
    },
    onSuccess: () => {
      setWalkInName('');
      hapticNotification('success');
      toast('Walk-in eingecheckt!', 'success');
      refetchTables();
    },
  });

  const resStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show' }) =>
      apiFetch(`/api/v1/tables/reservations/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      toast('Status aktualisiert.', 'success');
      refetchTables();
    },
  });

  const staffAddMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/venues/${primaryVenue!.id}/staff`, {
        method: 'POST',
        body: JSON.stringify({ email: staffEmail, staffRole: 'bouncer' }),
      }),
    onSuccess: () => {
      setStaffEmail('');
      toast('Türsteher zugewiesen!', 'success');
      refetchStaff();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const staffRemoveMutation = useMutation({
    mutationFn: (staffId: number) =>
      apiFetch(`/api/v1/venues/${primaryVenue!.id}/staff/${staffId}`, { method: 'DELETE' }),
    onSuccess: () => refetchStaff(),
  });

  const redeemAllianceMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ message: string }>('/api/v1/alliance/redeem', {
        method: 'POST',
        body: JSON.stringify({
          venueId: primaryVenue?.id || 1,
          benefitId: selectedBenefitId,
          memberToken,
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      toast(res.message, 'success');
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const saveHappyHourMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/venues/${primaryVenue!.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          kind: primaryVenue!.kind,
          name: primaryVenue!.name,
          description: primaryVenue!.description || '',
          address: primaryVenue!.address,
          city: primaryVenue!.city,
          country: primaryVenue!.country || 'AT',
          lat: primaryVenue!.lat,
          lng: primaryVenue!.lng,
          capacity: primaryVenue!.capacity || 400,
          priceLevel: primaryVenue!.priceLevel || 2,
          minAge: primaryVenue!.minAge || 18,
          dresscode: primaryVenue!.dresscode || 'Smart Casual',
          happyHour: { enabled: true, startTime: hhStart, endTime: hhEnd, description: hhDesc },
          translations: vTranslations,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast('Happy Hour gespeichert!', 'success');
      refresh();
    },
  });

  const allowedRoles: UserRole[] = ['admin', 'club_owner', 'bar_owner', 'event_manager'];
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <DashboardShell roleOverride={roleMode}>
        <div className="glass-card rounded-3xl p-8 text-center space-y-3">
          <p className="text-zinc-500">Bitte melde dich mit einem Partner-Account an.</p>
          <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl club-gradient text-white text-sm font-bold">
            Anmelden
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const venueDeals = (data?.flashDeals || []).filter((d: any) => !primaryVenue || d.venueId === primaryVenue.id);
  const reserveUrl = primaryVenue ? `${window.location.origin}/reserve/${primaryVenue.slug}` : '';
  const embedCode = primaryVenue
    ? `<iframe src="${reserveUrl}" width="100%" height="720" style="border:0;border-radius:20px" title="${primaryVenue.name} Tischreservierung"></iframe>`
    : '';

  return (
    <DashboardShell roleOverride={roleMode}>
      {isLoading || !data ? (
        <div className="h-96 rounded-3xl glass-card animate-pulse" />
      ) : !primaryVenue && roleMode !== 'event_manager' ? (
        <div className="max-w-lg mx-auto glass-card rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold font-display">Starte dein {roleMode === 'bar_owner' ? 'Bar' : 'Club'}-Profil</h1>
          <p className="text-sm text-zinc-500">Lege jetzt deine Location an, um Tickets, Tische und Flash-Deals freizuschalten.</p>
          <Link to="/organizer/venues/new" className="inline-block px-6 py-3 rounded-2xl club-gradient text-white text-sm font-bold">
            Location jetzt einrichten
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* SINGLE-VENUE IDENTITY HEADER (With subtle switcher ONLY if Admin or multi-venue owner!) */}
          {primaryVenue && roleMode !== 'event_manager' && (
            <div className="relative rounded-3xl overflow-hidden border border-black/10 dark:border-white/10 bg-[#0A0A14] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {primaryVenue.coverImageUrl && (
                <img
                  src={primaryVenue.coverImageUrl}
                  alt={primaryVenue.name}
                  className="absolute inset-0 w-full h-full object-cover opacity-20"
                />
              )}
              <div className="relative z-10 flex items-center gap-4">
                {primaryVenue.coverImageUrl && (
                  <img
                    src={primaryVenue.coverImageUrl}
                    alt={primaryVenue.name}
                    className="w-14 h-14 rounded-2xl object-cover border border-white/15 shrink-0"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                      {primaryVenue.status}
                    </span>
                    <span className="text-[11px] font-bold uppercase text-violet-300">
                      Plan {primaryVenue.currentPlan}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold font-display">{primaryVenue.name}</h1>
                  <p className="text-xs text-zinc-300">
                    {primaryVenue.address}, {primaryVenue.city}
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center gap-2">
                {data.venues.length > 1 && (
                  <select
                    value={primaryVenue.id}
                    onChange={(e) => setSelectedVenueId(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    {data.venues.map((v: any) => (
                      <option key={v.id} value={v.id} className="bg-[#0B0B14]">
                        Location: {v.name}
                      </option>
                    ))}
                  </select>
                )}
                <Link
                  to={`/organizer/venues/${primaryVenue.id}/events/new`}
                  className="px-3.5 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Neues Event
                </Link>
                <Link
                  to={`/venues/${primaryVenue.slug}`}
                  className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Öffentliche Seite
                </Link>
              </div>
            </div>
          )}

          {/* OVERVIEW */}
          {active === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Netto-Auszahlung', val: formatEur(data.stats.netPayoutCents, locale), icon: TrendingUp, accent: 'text-emerald-500' },
                  { label: 'Tickets verkauft', val: String(data.stats.ticketsSold), icon: Ticket, accent: 'text-violet-500' },
                  { label: 'Tischreservierungen', val: String(data.stats.reservationsCount), icon: Armchair, accent: 'text-pink-500' },
                  { label: 'Check-in Quote', val: `${data.stats.checkinRate}%`, icon: CheckCircle2, accent: 'text-amber-500' },
                ].map((k) => {
                  const Icon = k.icon;
                  return (
                    <div key={k.label} className="glass-card rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold uppercase text-zinc-500">
                        <span>{k.label}</span>
                        <Icon className={`w-4 h-4 ${k.accent}`} />
                      </div>
                      <div className="text-2xl sm:text-3xl font-black">{k.val}</div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 glass-card rounded-3xl p-6 space-y-4">
                  <h2 className="text-lg font-bold">Umsatzentwicklung (14 Tage)</h2>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.chart}>
                        <defs>
                          <linearGradient id="ownerNet" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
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
                        <Area type="monotone" dataKey="netEur" name="Netto €" stroke="#ec4899" fill="url(#ownerNet)" strokeWidth={2.5} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {primaryVenue && roleMode !== 'event_manager' && (
                  <div className="lg:col-span-4 space-y-5">
                    <div className="glass-card rounded-3xl p-6 space-y-4">
                      <div className="flex items-center gap-2 font-bold text-base">
                        <Flame className="w-5 h-5 text-amber-400" />
                        Live Tür-Ampel
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {(
                          [
                            { id: 'chill', label: 'Entspannt (0m)', wait: 0, cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' },
                            { id: 'busy', label: 'Gut voll (10m)', wait: 10, cls: 'bg-amber-500/15 text-amber-500 border-amber-500/30' },
                            { id: 'packed', label: 'Schlange (25m)', wait: 25, cls: 'bg-orange-500/15 text-orange-500 border-orange-500/30' },
                            { id: 'full', label: 'Einlassstopp', wait: 45, cls: 'bg-rose-500/15 text-rose-500 border-rose-500/30' },
                          ] as const
                        ).map((lvl) => (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() =>
                              crowdMutation.mutate({ venueId: primaryVenue.id, crowdLevel: lvl.id, waitMinutes: lvl.wait })
                            }
                            className={`p-3 rounded-xl border text-xs font-bold cursor-pointer ${lvl.cls} ${
                              primaryVenue.crowdLevel === lvl.id ? 'ring-2 ring-white/50' : ''
                            }`}
                          >
                            {lvl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-3xl p-6 border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-violet-500/10 space-y-3">
                      <div className="font-bold text-sm flex items-center gap-1.5 text-amber-400">
                        <Zap className="w-4 h-4" />
                        Last-Minute Flash-Deal
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-300">
                        Noch Platz auf dem Floor? Sende ein 60-Minuten-Special direkt als Push an Gäste in der Nähe.
                      </p>
                      <Link
                        to={`/dashboard/${roleMode === 'bar_owner' ? 'bar-owner' : 'club-owner'}/deals`}
                        className="inline-block px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold"
                      >
                        Flash-Deal starten →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* SINGLE-VENUE DIRECT EDITOR + INLINE STAFF MANAGER */}
          {(active === 'venue' || active === 'venues') && primaryVenue && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveQuickVenueMutation.mutate();
                }}
                className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-bold font-display flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-violet-500" />
                    {roleMode === 'bar_owner' ? L('Meine Bar bearbeiten') : L('Meinen Club bearbeiten')}
                  </h2>
                  <Link
                    to={`/organizer/venues/${primaryVenue.slug}/edit`}
                    className="text-xs font-bold text-violet-500 hover:underline"
                  >
                    {L('Voll-Wizard (Bilder, Zeiten & VIP-Pakete) →')}
                  </Link>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Name</label>
                  <input
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
                <MultiLangField
                  label={L('Beschreibung (5 Sprachen)')}
                  fieldKey="description"
                  baseValue={vDesc}
                  onBaseChange={setVDesc}
                  translations={vTranslations}
                  onTranslationsChange={setVTranslations}
                  multiline
                  rows={3}
                />
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{L('Dresscode')}</label>
                    <input
                      value={vDresscode}
                      onChange={(e) => setVDresscode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{L('Mindestalter')}</label>
                    <input
                      type="number"
                      value={vMinAge}
                      onChange={(e) => setVMinAge(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">{L('Kapazität')}</label>
                    <input
                      type="number"
                      value={vCapacity}
                      onChange={(e) => setVCapacity(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={saveQuickVenueMutation.isPending}
                  className="px-6 py-3 rounded-2xl club-gradient text-white text-sm font-bold cursor-pointer"
                >
                  {L('Änderungen speichern')}
                </button>
              </form>

              {/* Inline Staff / Bouncer Manager */}
              <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <Users className="w-5 h-5 text-pink-500" />
                  {L('Türsteher & Team')} ({staffData?.staff?.length || 0})
                </h2>
                <p className="text-xs text-zinc-500">
                  {L('Zugewiesene Mitarbeiter erhalten Zugriff auf den QR-Scanner & die Live Tür-Ampel.')}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    staffAddMutation.mutate();
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="email"
                    required
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    placeholder="staff@clubify.test"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                  />
                  <button type="submit" className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
                    {L('Zuweisen')}
                  </button>
                </form>
                <div className="space-y-2">
                  {(staffData?.staff || []).map((st: any) => (
                    <div key={st.id} className="p-3 rounded-2xl border border-black/8 dark:border-white/8 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-sm">{st.userName}</div>
                        <div className="text-zinc-500">{st.userEmail}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => staffRemoveMutation.mutate(st.id)}
                        className="text-rose-500 font-bold cursor-pointer"
                      >
                        {L('Entfernen')}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TABLE MANAGEMENT COMMAND CENTER (4 Sub-Tabs: Board, Timeline, Inventory, Integrations) */}
          {active === 'tables' && primaryVenue && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold font-display flex items-center gap-2">
                    <Armchair className="w-6 h-6 text-violet-500" />
                    Tisch-Management — {primaryVenue.name}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    {tableData?.tables?.length || 0} Tische ·{' '}
                    {(tableData?.reservations || []).filter((r: any) => r.status === 'seated').length} aktuell besetzt
                  </p>
                </div>

                <div className="flex gap-1.5 bg-black/[0.04] dark:bg-white/[0.04] p-1 rounded-2xl border border-black/8 dark:border-white/8">
                  {(
                    [
                      { id: 'board', label: 'Live Board' },
                      { id: 'timeline', label: 'Kalender-Timeline' },
                      { id: 'inventory', label: 'Zonen & Tische' },
                      { id: 'integrations', label: 'Embed & Link' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setTableSubTab(st.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        tableSubTab === st.id
                          ? 'club-gradient text-white shadow'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {tableSubTab === 'board' && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      walkInMutation.mutate();
                    }}
                    className="glass-card rounded-3xl p-5 flex flex-wrap items-end gap-3"
                  >
                    <div className="flex-1 min-w-[160px]">
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">Walk-in Gastname</label>
                      <input
                        value={walkInName}
                        onChange={(e) => setWalkInName(e.target.value)}
                        placeholder="z.B. Gruppe Markus"
                        required
                        className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                      />
                    </div>
                    <div className="w-24">
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">Gäste</label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={walkInGuests}
                        onChange={(e) => setWalkInGuests(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                      />
                    </div>
                    <div className="w-44">
                      <label className="block text-[11px] font-bold uppercase text-zinc-500 mb-1">Tisch</label>
                      <select
                        value={walkInTableId}
                        onChange={(e) => setWalkInTableId(e.target.value ? Number(e.target.value) : '')}
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-sm"
                      >
                        <option value="">Automatisch</option>
                        {(tableData?.tables || []).map((t: any) => (
                          <option key={t.id} value={t.id}>
                            {t.label} ({t.capacity}P)
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="px-5 py-2.5 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
                      + Walk-in platzieren
                    </button>
                  </form>

                  <div className="glass-card rounded-3xl p-6 space-y-3">
                    <h3 className="text-base font-bold">Reservierungen ({tableData?.reservations?.length || 0})</h3>
                    {(tableData?.reservations || []).map((r: any) => (
                      <div
                        key={r.id}
                        className="p-4 rounded-2xl border border-black/8 dark:border-white/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold">{r.contactName}</span>
                            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-500 text-[11px] font-bold">
                              {r.guestCount} Gäste
                            </span>
                            {r.tableLabel && (
                              <span className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[11px] font-bold">
                                {r.tableLabel}
                              </span>
                            )}
                            <span className="text-[11px] uppercase font-bold text-zinc-500">{r.source}</span>
                          </div>
                          <div className="text-xs text-zinc-500 mt-0.5">
                            {r.reservedDate} · {r.reservedTime} Uhr {r.notes ? `· "${r.notes}"` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(['confirmed', 'seated', 'completed', 'no_show'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => resStatusMutation.mutate({ id: r.id, status: st })}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                                r.status === st ? 'club-gradient text-white' : 'bg-black/5 dark:bg-white/10 text-zinc-500'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tableSubTab === 'timeline' && (
                <div className="glass-card rounded-3xl p-6 overflow-x-auto space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Clock className="w-4 h-4 text-violet-500" />
                    Tisch-Belegungszeitachse (18:00 – 03:00)
                  </div>
                  <div className="min-w-[780px] space-y-2">
                    <div className="grid grid-cols-11 gap-1 text-[11px] font-bold text-zinc-500 pb-2 border-b border-black/8 dark:border-white/8">
                      <div>Tisch</div>
                      {TIMELINE_HOURS.map((h) => (
                        <div key={h} className="text-center">
                          {h}
                        </div>
                      ))}
                    </div>
                    {(tableData?.tables || []).map((tbl: any) => {
                      const tRes = (tableData?.reservations || []).filter((r: any) => r.tableId === tbl.id && r.status !== 'cancelled');
                      return (
                        <div key={tbl.id} className="grid grid-cols-11 gap-1 items-center py-2 border-b border-black/5 dark:border-white/5">
                          <div className="text-xs font-bold">
                            {tbl.label} <span className="text-zinc-500 font-normal">({tbl.capacity}P)</span>
                          </div>
                          {TIMELINE_HOURS.map((h) => {
                            const match = tRes.find((r: any) => (r.reservedTime || '').slice(0, 2) === h.slice(0, 2));
                            return (
                              <div key={h} className="h-9 rounded-lg bg-black/[0.03] dark:bg-white/[0.03] p-0.5 flex items-center">
                                {match && (
                                  <div
                                    className="w-full h-full rounded-md club-gradient text-white text-[10px] font-bold px-1.5 flex items-center truncate"
                                    title={`${match.contactName} (${match.guestCount}P)`}
                                  >
                                    {match.contactName.split(' ')[0]}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tableSubTab === 'inventory' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-card rounded-3xl p-6 space-y-4">
                    <h3 className="text-lg font-bold">Bereiche / Zonen ({tableData?.zones?.length || 0})</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addZoneMutation.mutate();
                      }}
                      className="flex gap-2"
                    >
                      <input
                        value={zoneName}
                        onChange={(e) => setZoneName(e.target.value)}
                        required
                        placeholder="z.B. VIP Empore"
                        className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                      />
                      <input
                        type="color"
                        value={zoneColor}
                        onChange={(e) => setZoneColor(e.target.value)}
                        className="w-10 h-10 rounded-xl cursor-pointer bg-transparent"
                      />
                      <button type="submit" className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
                        + Zone
                      </button>
                    </form>
                    <div className="space-y-2">
                      {(tableData?.zones || []).map((z: any) => (
                        <div key={z.id} className="p-3 rounded-xl border border-black/8 dark:border-white/8 flex items-center justify-between">
                          <span className="font-bold text-sm inline-flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: z.color }} />
                            {z.name}
                          </span>
                          <button type="button" onClick={() => deleteZoneMutation.mutate(z.id)} className="text-zinc-400 hover:text-rose-500 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card rounded-3xl p-6 space-y-4">
                    <h3 className="text-lg font-bold">Tische ({tableData?.tables?.length || 0})</h3>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        addTableMutation.mutate();
                      }}
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                    >
                      <input
                        value={tableLabel}
                        onChange={(e) => setTableLabel(e.target.value)}
                        required
                        placeholder="VIP-4"
                        className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                      />
                      <input
                        type="number"
                        min={1}
                        value={tableCap}
                        onChange={(e) => setTableCap(Number(e.target.value))}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                      />
                      <input
                        type="number"
                        min={0}
                        value={tableMinSpendEur}
                        onChange={(e) => setTableMinSpendEur(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                      />
                      <select
                        value={tableZoneId}
                        onChange={(e) => setTableZoneId(e.target.value ? Number(e.target.value) : '')}
                        className="px-2 py-2 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-xs"
                      >
                        <option value="">Zone</option>
                        {(tableData?.zones || []).map((z: any) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="col-span-2 sm:col-span-4 py-2 rounded-xl club-gradient text-white text-xs font-bold cursor-pointer">
                        + Tisch hinzufügen
                      </button>
                    </form>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {(tableData?.tables || []).map((t: any) => (
                        <div key={t.id} className="p-3 rounded-xl border border-black/8 dark:border-white/8 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-sm">{t.label}</span>
                            <span className="text-zinc-500 ml-2">
                              {t.zoneName} · {t.capacity}P · {formatEur(t.minSpendCents, locale)}
                            </span>
                          </div>
                          <button type="button" onClick={() => deleteTableMutation.mutate(t.id)} className="text-zinc-400 hover:text-rose-500 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tableSubTab === 'integrations' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-card rounded-3xl p-6 space-y-3">
                    <h3 className="font-bold text-base">Direkt-Link (Instagram Bio / Google Maps)</h3>
                    <div className="flex gap-2">
                      <input readOnly value={reserveUrl} className="flex-1 px-3 py-2 rounded-xl bg-black/5 dark:bg-white/5 text-xs font-mono" />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(reserveUrl);
                          hapticTap('light');
                          toast('Link kopiert!', 'success');
                        }}
                        className="px-3.5 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Kopieren
                      </button>
                    </div>
                  </div>
                  <div className="glass-card rounded-3xl p-6 space-y-3">
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-violet-500" />
                      Website-Widget Embed Code
                    </h3>
                    <textarea readOnly rows={3} value={embedCode} className="w-full p-3 rounded-xl bg-black/5 dark:bg-white/5 text-xs font-mono" />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EVENTS & EXTERNAL EVENT REQUESTS */}
          {(active === 'events' || active === 'requests') && (
            <div className="space-y-6">
              {data.eventRequests.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-xl font-bold font-display text-amber-400">
                    Offene Event-Anfragen ({data.eventRequests.length})
                  </h2>
                  {data.eventRequests.map((req: any) => (
                    <div key={req.id} className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-amber-500/30">
                      <div>
                        <div className="font-bold text-lg">{req.title}</div>
                        <div className="text-xs text-zinc-500">
                          Von {req.organizerName || 'Event Manager'} · {req.venueName} · {new Date(req.startTime).toLocaleString(locale)}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => verifyEventMutation.mutate({ id: req.id, status: 'approved' })}
                          className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Freigeben
                        </button>
                        <button
                          type="button"
                          onClick={() => verifyEventMutation.mutate({ id: req.id, status: 'rejected' })}
                          className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Ablehnen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold font-display">Events ({data.events.length})</h2>
                  {primaryVenue && (
                    <Link
                      to={`/organizer/venues/${primaryVenue.id}/events/new`}
                      className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      Event erstellen
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {data.events.map((ev: any) => (
                    <div key={ev.id} className="glass-card rounded-2xl p-5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-bold truncate">{ev.title}</div>
                        <div className="text-xs text-zinc-500">
                          {new Date(ev.startTime).toLocaleString(locale)} · {ev.totalSold}/{ev.totalCapacity} Tickets
                        </div>
                      </div>
                      <Link
                        to={`/venues/${ev.venueSlug}/events/${ev.slug}`}
                        className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold shrink-0"
                      >
                        Ansehen
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* HAPPY HOURS & PHASE 2 #5 FLASH DEALS */}
          {(active === 'deals' || active === 'happy-hours') && primaryVenue && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Flash Deal Launcher */}
              <div className="glass-card rounded-3xl p-6 space-y-4 border-amber-500/30">
                <h2 className="text-xl font-bold font-display flex items-center gap-2 text-amber-400">
                  <Zap className="w-5 h-5" />
                  Last-Minute Flash-Deal starten
                </h2>
                <p className="text-xs text-zinc-500">
                  Erscheint sofort live auf der Startseite &amp; sendet eine Push-Nachricht an aktive Clubify-Gäste.
                </p>
                <div className="space-y-3">
                  <MultiLangField
                    label="Flash-Deal Titel (5 Sprachen)"
                    fieldKey="title"
                    baseValue={fdTitle}
                    onBaseChange={setFdTitle}
                    translations={fdTranslations}
                    onTranslationsChange={setFdTranslations}
                    placeholder="z.B. Gratis Eintritt bis 00:30"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={fdBadge}
                      onChange={(e) => setFdBadge(e.target.value)}
                      placeholder="Badge"
                      className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs font-bold"
                    />
                    <select
                      value={fdMinutes}
                      onChange={(e) => setFdMinutes(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-xs font-bold"
                    >
                      <option value={30}>30 Min.</option>
                      <option value={60}>60 Min.</option>
                      <option value={90}>90 Min.</option>
                      <option value={120}>120 Min.</option>
                    </select>
                    <input
                      type="number"
                      min={5}
                      value={fdMaxClaims}
                      onChange={(e) => setFdMaxClaims(Number(e.target.value))}
                      placeholder="Plätze"
                      className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={launchFlashDealMutation.isPending}
                    onClick={() => launchFlashDealMutation.mutate()}
                    className="w-full py-3 rounded-2xl club-gradient text-white text-sm font-bold cursor-pointer shadow-lg shadow-violet-500/25"
                  >
                    ⚡ Flash-Deal jetzt live schalten
                  </button>
                </div>

                {venueDeals.length > 0 && (
                  <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-2">
                    <div className="text-xs font-bold uppercase text-zinc-500">Aktive / Letzte Flash-Deals</div>
                    {venueDeals.map((d: any) => (
                      <div key={d.id} className="p-3 rounded-xl border border-black/8 dark:border-white/8 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold">{d.title}</div>
                          <div className="text-zinc-500">
                            {d.claimedCount}/{d.maxClaims} eingelöst · {d.active ? 'Aktiv' : 'Beendet'}
                          </div>
                        </div>
                        {d.active && (
                          <button
                            type="button"
                            onClick={() => stopFlashDealMutation.mutate(d.id)}
                            className="text-rose-500 font-bold cursor-pointer"
                          >
                            Stoppen
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recurring Happy Hour */}
              <div className="glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-pink-500" />
                  Happy Hour Einstellungen
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Start</label>
                    <input
                      type="time"
                      value={hhStart}
                      onChange={(e) => setHhStart(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Ende</label>
                    <input
                      type="time"
                      value={hhEnd}
                      onChange={(e) => setHhEnd(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                    />
                  </div>
                </div>
                <MultiLangField
                  label={L('Happy Hour Angebot (5 Sprachen)')}
                  fieldKey="happyHourDesc"
                  baseValue={hhDesc}
                  onBaseChange={setHhDesc}
                  translations={vTranslations}
                  onTranslationsChange={setVTranslations}
                  multiline
                  rows={3}
                />
                <button
                  type="button"
                  onClick={() => saveHappyHourMutation.mutate()}
                  className="w-full py-3 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-sm font-bold cursor-pointer"
                >
                  {L('Happy Hour speichern')}
                </button>
              </div>
            </div>
          )}

          {/* WAITLIST */}
          {active === 'waitlist' && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold font-display flex items-center gap-2">
                <ListChecks className="w-6 h-6 text-violet-500" />
                Event-Wartelisten ({data.waitlist.length})
              </h2>
              <div className="glass-card rounded-3xl divide-y divide-black/8 dark:divide-white/8">
                {data.waitlist.length === 0 ? (
                  <p className="p-6 text-sm text-zinc-500">Noch keine Wartelisten-Einträge.</p>
                ) : (
                  data.waitlist.map((w: any) => (
                    <div key={w.id} className="p-4 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-bold">{w.userName} ({w.userEmail})</div>
                        <div className="text-xs text-zinc-500">Event: {w.eventTitle}</div>
                      </div>
                      <span className="text-xs text-zinc-500">{new Date(w.createdAt).toLocaleDateString(locale)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* BOOKINGS & REVENUE */}
          {active === 'bookings' && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold font-display">Buchungen &amp; Einnahmen ({data.bookings.length})</h2>
              <div className="glass-card rounded-3xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8 dark:border-white/8 text-left text-xs uppercase text-zinc-500">
                      <th className="p-4">#</th>
                      <th className="p-4">Event / Paket</th>
                      <th className="p-4">Menge</th>
                      <th className="p-4">Brutto</th>
                      <th className="p-4">Dein Netto</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/5 dark:divide-white/5">
                    {data.bookings.map((b: any) => (
                      <tr key={b.id}>
                        <td className="p-4 font-mono text-xs">#{b.id}</td>
                        <td className="p-4 font-bold">{b.eventTitle || b.bottlePackageName || b.venueName}</td>
                        <td className="p-4">{b.quantity}×</td>
                        <td className="p-4">{formatEur(b.totalAmountCents, locale)}</td>
                        <td className="p-4 font-bold text-emerald-500">{formatEur(b.organizerAmountCents, locale)}</td>
                        <td className="p-4 uppercase text-xs font-bold">{b.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ALLIANCE SCANNER + BOOSTS */}
          {(active === 'alliance' || active === 'boosts' || active === 'alliance-scan') && (
            <div className="space-y-8">
              <div className="max-w-xl glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-xl font-bold font-display flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  Alliance Member-Scanner
                </h2>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Benefit</label>
                  <select
                    value={selectedBenefitId}
                    onChange={(e) => setSelectedBenefitId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 text-sm"
                  >
                    {(
                      allianceOverview?.partners?.find((p: any) => p.id === primaryVenue?.id)?.benefits ||
                      allianceOverview?.partners?.[0]?.benefits ||
                      []
                    ).map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name} (+{b.basePoints} Pkt)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Member QR / E-Mail</label>
                  <input
                    value={memberToken}
                    onChange={(e) => setMemberToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => redeemAllianceMutation.mutate()}
                  className="w-full py-3 rounded-2xl club-gradient text-white text-sm font-bold cursor-pointer"
                >
                  Benefit einlösen
                </button>
              </div>
              <SubscriptionsPage />
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
