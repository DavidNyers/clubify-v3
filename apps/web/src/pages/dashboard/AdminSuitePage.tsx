import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AllianceTier, AuthUser, UserRole } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import { DashboardShell } from '../../components/DashboardShell';
import { ClubifyLoader } from '../../components/ClubifyLogo';
import { UserLiveMap } from '../../components/UserLiveMap';
import { AdminPageHeader } from '../../components/admin/AdminUI';
import {
  AdminApplicationsSection,
  AdminOverviewSection,
  AdminUsersSection,
} from '../../components/admin/AdminCoreSections';
import {
  AdminModerationSection,
  AdminVenuesEventsSection,
} from '../../components/admin/AdminCatalogSections';
import {
  AdminAnalyticsSection,
  AdminFinanceSection,
} from '../../components/admin/AdminInsightsFinanceSections';
import {
  AdminAllianceSection,
  AdminSecuritySection,
  AdminSettingsSection,
} from '../../components/admin/AdminOpsSections';
import { hapticNotification } from '../../lib/native';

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

export function AdminSuitePage({ mode = 'admin' }: { mode?: 'admin' | 'moderator' }) {
  const { section } = useParams();
  const navigate = useNavigate();
  const activeSection = section || 'overview';
  const qc = useQueryClient();
  const { user, toast, t } = useApp();
  const c = t.admin.common;

  const [splitVal, setSplitVal] = useState<number | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<'24h' | '7d' | '30d' | '1y'>('7d');
  const [focusedUserId, setFocusedUserId] = useState<number | null>(null);

  // User Create / Edit Modal
  const [userModalMode, setUserModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPhone, setUPhone] = useState('');
  const [uRole, setURole] = useState<UserRole>('user');
  const [uPassword, setUPassword] = useState('');
  const [uAlliance, setUAlliance] = useState<AllianceTier>('none');

  // Gift Alliance Modal
  const [giftTarget, setGiftTarget] = useState<AuthUser | null>(null);
  const [giftTier, setGiftTier] = useState<AllianceTier>('premium');
  const [giftMonths, setGiftMonths] = useState(3);

  // Benefit Type CRUD Modal
  const [btModalOpen, setBtModalOpen] = useState(false);
  const [editingBtId, setEditingBtId] = useState<number | null>(null);
  const [btName, setBtName] = useState('');
  const [btDesc, setBtDesc] = useState('');
  const [btCat, setBtCat] = useState('entry');
  const [btPoints, setBtPoints] = useState(15);

  // Platform Settings & Broadcast
  const [platForm, setPlatForm] = useState({
    platformName: 'Clubify',
    supportEmail: 'support@clubify.at',
    revenueSplit: 80,
    alliancePoolPct: 80,
    vatRatePct: 20,
    maintenanceMode: false,
    registrationsOpen: true,
    flashDealsEnabled: true,
    autoTranslateEnabled: true,
    allianceEnabled: true,
    uberEnabled: true,
    uberClientId: '',
    uberAffiliateUrl: '',
    boltEnabled: true,
    boltAffiliateUrl: '',
    boltPromoCode: '',
    taxiEnabled: false,
    taxiLabel: 'Taxi 40100',
    taxiUrl: 'tel:+43140100',
    uberClicks: 0,
    boltClicks: 0,
    taxiClicks: 0,
  });
  const [bcTitle, setBcTitle] = useState('');
  const [bcMessage, setBcMessage] = useState('');
  const [bcRole, setBcRole] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard', analyticsRange],
    queryFn: () => apiFetch<any>(`/api/v1/admin/dashboard?range=${analyticsRange}`),
    enabled: Boolean(user && (user.role === 'admin' || user.role === 'moderator')),
  });

  const { data: allianceAdmin } = useQuery({
    queryKey: ['admin-alliance-settlements'],
    queryFn: () => apiFetch<any>('/api/v1/alliance/admin/settlements'),
    enabled: Boolean(user && user.role === 'admin' && (activeSection === 'alliance' || activeSection === 'overview')),
  });

  const { data: platformData } = useQuery({
    queryKey: ['admin-platform-settings'],
    queryFn: () => apiFetch<any>('/api/v1/admin/platform-settings'),
    enabled: Boolean(user && user.role === 'admin' && activeSection === 'settings'),
  });

  useEffect(() => {
    if (platformData?.settings) setPlatForm(platformData.settings);
  }, [platformData]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    qc.invalidateQueries({ queryKey: ['admin-alliance-settlements'] });
    qc.invalidateQueries({ queryKey: ['admin-live-monitor'] });
    qc.invalidateQueries({ queryKey: ['admin-user-dossier'] });
    qc.invalidateQueries({ queryKey: ['admin-platform-settings'] });
  };

  const openCreateUser = () => {
    setEditingUserId(null);
    setUName('');
    setUEmail('');
    setUPhone('');
    setURole('user');
    setUPassword('password');
    setUAlliance('none');
    setUserModalMode('create');
  };

  const openEditUser = (u: AuthUser) => {
    setEditingUserId(u.id);
    setUName(u.name);
    setUEmail(u.email);
    setUPhone(u.phone || '');
    setURole(u.role);
    setUPassword('');
    setUAlliance(u.allianceTier || 'none');
    setUserModalMode('edit');
  };

  const jumpToUser = (userId: number) => {
    setFocusedUserId(userId);
    navigate('/dashboard/admin/users');
  };

  const saveUserMutation = useMutation({
    mutationFn: () =>
      userModalMode === 'create'
        ? apiFetch('/api/v1/admin/users', {
            method: 'POST',
            body: JSON.stringify({ name: uName, email: uEmail, phone: uPhone, role: uRole, password: uPassword || 'password', allianceTier: uAlliance }),
          })
        : apiFetch(`/api/v1/admin/users/${editingUserId}`, {
            method: 'PATCH',
            body: JSON.stringify({ name: uName, email: uEmail, phone: uPhone, role: uRole, password: uPassword || undefined }),
          }),
    onSuccess: () => { hapticNotification('success'); setUserModalMode(null); toast(c.save, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => { toast(c.delete, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const splitMutation = useMutation({
    mutationFn: (split: number) => apiFetch('/api/v1/admin/revenue-split', { method: 'PATCH', body: JSON.stringify({ split }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: UserRole }) => apiFetch(`/api/v1/admin/users/${id}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const banMutation = useMutation({
    mutationFn: ({ id, banned }: { id: number; banned: boolean }) => apiFetch(`/api/v1/admin/users/${id}/ban`, { method: 'PATCH', body: JSON.stringify({ banned }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const giftMutation = useMutation({
    mutationFn: (override?: { userId: number; tier: AllianceTier; months: number }) =>
      apiFetch(`/api/v1/alliance/admin/gift/${override ? override.userId : giftTarget!.id}`, {
        method: 'POST',
        body: JSON.stringify({ tier: override ? override.tier : giftTier, months: override ? override.months : giftMonths }),
      }),
    onSuccess: () => { hapticNotification('success'); setGiftTarget(null); toast(c.save, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const appReviewMutation = useMutation({
    mutationFn: (payload: { id: number; status: 'approved' | 'rejected'; adminNotes: string; checklist: Record<string, boolean> }) =>
      apiFetch(`/api/v1/applications/${payload.id}/review`, { method: 'PATCH', body: JSON.stringify(payload) }),
    onSuccess: () => { hapticNotification('success'); toast(c.save, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const venueStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'active' | 'pending' | 'suspended' }) =>
      apiFetch(`/api/v1/admin/venues/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const venueOwnerMutation = useMutation({
    mutationFn: ({ id, ownerId }: { id: number; ownerId: number }) =>
      apiFetch(`/api/v1/admin/venues/${id}/owner`, { method: 'PATCH', body: JSON.stringify({ ownerId }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const deleteVenueMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/admin/venues/${id}`, { method: 'DELETE' }),
    onSuccess: () => { toast(c.delete, 'success'); refresh(); },
  });

  const promoteVenueMutation = useMutation({
    mutationFn: ({ id, active, type, days }: { id: number; active: boolean; type?: string; days?: number }) =>
      apiFetch(`/api/v1/admin/venues/${id}/promote`, {
        method: 'POST',
        body: JSON.stringify({ active, type, days }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      toast(c.save, 'success');
      qc.invalidateQueries({ queryKey: ['discover-venues'] });
      qc.invalidateQueries({ queryKey: ['home-data'] });
      refresh();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const eventUpdateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Record<string, any> }) =>
      apiFetch(`/api/v1/admin/events/${id}/status`, { method: 'PATCH', body: JSON.stringify(patch) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const deleteEventMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/admin/events/${id}`, { method: 'DELETE' }),
    onSuccess: () => { toast(c.delete, 'success'); refresh(); },
  });

  const refundMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/admin/payments/${id}/refund`, { method: 'POST' }),
    onSuccess: () => { toast(c.refunded, 'success'); refresh(); },
  });

  const payoutMutation = useMutation({
    mutationFn: (venueId: number) => apiFetch(`/api/v1/admin/accounting/payout/${venueId}`, { method: 'POST' }),
    onSuccess: () => { hapticNotification('success'); toast(c.payoutCompleted, 'success'); refresh(); },
  });

  const reviewModMutation = useMutation({
    mutationFn: ({ id, approved }: { id: number; approved: boolean }) =>
      apiFetch(`/api/v1/admin/reviews/${id}/approval`, { method: 'PATCH', body: JSON.stringify({ approved }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const commentModMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'visible' | 'hidden' }) =>
      apiFetch(`/api/v1/admin/comments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const reportMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'resolved' | 'dismissed' }) =>
      apiFetch(`/api/v1/admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const settleAllianceMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/alliance/admin/settle', { method: 'POST' }),
    onSuccess: () => { hapticNotification('success'); toast(c.save, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const saveBenefitTypeMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/alliance/admin/benefit-types', {
        method: 'POST',
        body: JSON.stringify({ id: editingBtId || undefined, name: btName, description: btDesc, category: btCat, basePoints: btPoints }),
      }),
    onSuccess: () => { setBtModalOpen(false); toast(c.save, 'success'); refresh(); },
  });

  const deleteBenefitTypeMutation = useMutation({
    mutationFn: (id: number) => apiFetch(`/api/v1/alliance/admin/benefit-types/${id}`, { method: 'DELETE' }),
    onSuccess: () => { toast(c.delete, 'success'); refresh(); },
  });

  const toggleAllianceVenue = useMutation({
    mutationFn: (venueId: number) => apiFetch(`/api/v1/alliance/admin/venues/${venueId}/toggle`, { method: 'POST' }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const multiplierMutation = useMutation({
    mutationFn: ({ venueId, multiplier }: { venueId: number; multiplier: number }) =>
      apiFetch(`/api/v1/alliance/admin/venues/${venueId}/multiplier`, { method: 'PATCH', body: JSON.stringify({ multiplier }) }),
    onSuccess: () => { toast(c.save, 'success'); refresh(); },
  });

  const removeVenueBenefitMutation = useMutation({
    mutationFn: ({ venueId, benefitId }: { venueId: number; benefitId: number }) =>
      apiFetch(`/api/v1/alliance/venue/${venueId}/benefits/${benefitId}`, { method: 'DELETE' }),
    onSuccess: () => { toast(c.delete, 'success'); refresh(); },
  });

  const assignPartnerBenefitMutation = useMutation({
    mutationFn: ({ venueId, benefitTypeId, requiredTier }: { venueId: number; benefitTypeId: number; requiredTier: number }) =>
      apiFetch(`/api/v1/alliance/venue/${venueId}/benefits`, {
        method: 'POST',
        body: JSON.stringify({ benefitTypeId, requiredTier, isActive: true }),
      }),
    onSuccess: () => { hapticNotification('success'); toast(c.save, 'success'); refresh(); },
  });

  const savePlatformSettingsMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/admin/platform-settings', { method: 'PATCH', body: JSON.stringify(platForm) }),
    onSuccess: () => { hapticNotification('success'); toast(c.save, 'success'); refresh(); },
    onError: (e: any) => toast(e.message, 'error'),
  });

  const broadcastMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ recipientsCount: number }>('/api/v1/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({ title: bcTitle, message: bcMessage, targetRole: bcRole }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setBcTitle('');
      setBcMessage('');
      toast(`Broadcast → ${res.recipientsCount} ${t.admin.settings.recipients}`, 'success');
      refresh();
    },
    onError: (e: any) => toast(e.message, 'error'),
  });

  if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
    return (
      <DashboardShell roleOverride={mode}>
        <div className="glass-card rounded-3xl p-8 text-center space-y-3">
          <p className="text-zinc-500">{c.adminOnly}</p>
          <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl club-gradient text-white text-sm font-bold">
            {c.signIn}
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell roleOverride={mode === 'moderator' ? 'moderator' : user.role} viewportLocked>
      {isLoading || !data ? (
        <div className="flex-1 flex items-center justify-center">
          <ClubifyLoader label={t.common.loading} />
        </div>
      ) : (
        <>
          {activeSection === 'overview' && (
            <AdminOverviewSection
              data={data}
              allianceAdmin={allianceAdmin}
              splitVal={splitVal}
              setSplitVal={setSplitVal}
              onSaveSplit={(v) => splitMutation.mutate(v)}
              savingSplit={splitMutation.isPending}
              onOpenUser={jumpToUser}
            />
          )}

          {activeSection === 'users' && (
            <AdminUsersSection
              usersList={data.users}
              currentUserId={user.id}
              initialSelectedId={focusedUserId}
              onCreateUser={openCreateUser}
              onEditUser={openEditUser}
              onGiftAlliance={(u) => { setGiftTarget(u); setGiftTier(u.allianceTier === 'none' ? 'premium' : u.allianceTier); }}
              onCancelAlliance={(uid) => giftMutation.mutate({ userId: uid, tier: 'none', months: 1 })}
              onChangeRole={(id, role) => roleMutation.mutate({ id, role })}
              onToggleBan={(id, banned) => banMutation.mutate({ id, banned })}
              onDeleteUser={(id) => deleteUserMutation.mutate(id)}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'live-map' && (
            <div className="flex-1 min-h-0 flex flex-col gap-3">
              <AdminPageHeader title={t.admin.liveMonitor.title} subtitle={t.admin.liveMonitor.subtitle} />
              <UserLiveMap onSelectUserForEdit={(u) => jumpToUser(u.id)} />
            </div>
          )}

          {activeSection === 'applications' && (
            <AdminApplicationsSection
              applications={data.applications}
              onReview={(payload) => appReviewMutation.mutate(payload)}
              reviewing={appReviewMutation.isPending}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'venues' && (
            <AdminVenuesEventsSection
              venuesList={data.venues}
              eventsList={data.events}
              usersList={data.users}
              isAdmin={user.role === 'admin'}
              onStatusChange={(id, status) => venueStatusMutation.mutate({ id, status })}
              onOwnerChange={(id, ownerId) => venueOwnerMutation.mutate({ id, ownerId })}
              onPromoteVenue={(payload) => promoteVenueMutation.mutate(payload)}
              promotingVenue={promoteVenueMutation.isPending}
              onDeleteVenue={(id) => deleteVenueMutation.mutate(id)}
              onEventPatch={(id, patch) => eventUpdateMutation.mutate({ id, patch })}
              onDeleteEvent={(id) => deleteEventMutation.mutate(id)}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'moderation' && (
            <AdminModerationSection
              reportsList={data.reports}
              reviewsList={data.reviews}
              commentsList={data.comments || []}
              onReportStatus={(id, status) => reportMutation.mutate({ id, status })}
              onReviewApproval={(id, approved) => reviewModMutation.mutate({ id, approved })}
              onCommentStatus={(id, status) => commentModMutation.mutate({ id, status })}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'analytics' && (
            <AdminAnalyticsSection
              data={data}
              range={analyticsRange}
              setRange={setAnalyticsRange}
              onInspectUser={jumpToUser}
            />
          )}

          {(activeSection === 'accounting' || activeSection === 'payments') && (
            <AdminFinanceSection
              mode={activeSection}
              ledger={data.ledger || []}
              accounting={data.accounting || []}
              payments={data.payments || []}
              onMarkPayout={(vid) => payoutMutation.mutate(vid)}
              onRefund={(bid) => refundMutation.mutate(bid)}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'alliance' && (
            <AdminAllianceSection
              allianceAdmin={allianceAdmin}
              onSettleMonth={() => settleAllianceMutation.mutate()}
              settling={settleAllianceMutation.isPending}
              onOpenBenefitModal={(bt) => {
                setEditingBtId(bt?.id ?? null);
                setBtName(bt?.name || '');
                setBtDesc(bt?.description || '');
                setBtCat(bt?.category || 'entry');
                setBtPoints(bt?.basePoints || 15);
                setBtModalOpen(true);
              }}
              onDeleteBenefitType={(id) => deleteBenefitTypeMutation.mutate(id)}
              onToggleVenue={(vid) => toggleAllianceVenue.mutate(vid)}
              onMultiplierChange={(venueId, multiplier) => multiplierMutation.mutate({ venueId, multiplier })}
              onRemoveVenueBenefit={(venueId, benefitId) => removeVenueBenefitMutation.mutate({ venueId, benefitId })}
              onAssignBenefit={(v, benefitTypeId, requiredTier) => assignPartnerBenefitMutation.mutate({ venueId: v.id, benefitTypeId, requiredTier })}
              onRefresh={refresh}
            />
          )}

          {(activeSection === 'fraud' || activeSection === 'audit') && (
            <AdminSecuritySection
              mode={activeSection}
              fraudLogs={data.fraudLogs || []}
              auditLogs={data.auditLogs || []}
              onRefresh={refresh}
            />
          )}

          {activeSection === 'settings' && user.role === 'admin' && (
            <AdminSettingsSection
              platForm={platForm}
              setPlatForm={setPlatForm}
              onSaveSettings={() => savePlatformSettingsMutation.mutate()}
              savingSettings={savePlatformSettingsMutation.isPending}
              integrations={platformData?.integrations || []}
              broadcastHistory={platformData?.broadcastHistory || []}
              usersCount={data.users.length}
              bcTitle={bcTitle}
              setBcTitle={setBcTitle}
              bcMessage={bcMessage}
              setBcMessage={setBcMessage}
              bcRole={bcRole}
              setBcRole={setBcRole}
              onSendBroadcast={() => broadcastMutation.mutate()}
              sendingBroadcast={broadcastMutation.isPending}
            />
          )}
        </>
      )}

      {/* Create / Edit User Modal */}
      {userModalMode && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => { e.preventDefault(); saveUserMutation.mutate(); }}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold">{userModalMode === 'create' ? t.admin.users.addUser : t.admin.users.editProfile}</h3>
            <div className="space-y-3">
              <input value={uName} onChange={(e) => setUName(e.target.value)} required placeholder="Name" className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              <input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} required placeholder="Email" className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              <input value={uPhone} onChange={(e) => setUPhone(e.target.value)} placeholder={t.admin.users.phone} className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              <select value={uRole} onChange={(e) => setURole(e.target.value as UserRole)} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161624] border border-black/10 dark:border-white/10 text-sm font-bold">
                {ALL_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <input type="password" value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="Password" className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              {userModalMode === 'create' && (
                <select value={uAlliance} onChange={(e) => setUAlliance(e.target.value as AllianceTier)} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161624] border border-black/10 dark:border-white/10 text-sm">
                  <option value="none">No Alliance</option>
                  <option value="explorer">Alliance Explorer</option>
                  <option value="premium">Alliance Premium</option>
                  <option value="elite">Alliance Elite VIP</option>
                </select>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setUserModalMode(null)} className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/15 text-sm font-bold cursor-pointer">{c.cancel}</button>
              <button type="submit" disabled={saveUserMutation.isPending} className="flex-1 py-2.5 rounded-xl club-gradient text-white text-sm font-bold cursor-pointer">{c.save}</button>
            </div>
          </form>
        </div>
      )}

      {/* Benefit Type Modal */}
      {btModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={(e) => { e.preventDefault(); saveBenefitTypeMutation.mutate(); }}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold">{t.admin.alliance.newBenefit}</h3>
            <div className="space-y-3">
              <input value={btName} onChange={(e) => setBtName(e.target.value)} required placeholder="Name" className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              <input value={btDesc} onChange={(e) => setBtDesc(e.target.value)} placeholder={t.admin.finance.description} className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <select value={btCat} onChange={(e) => setBtCat(e.target.value)} className="px-3 py-2.5 rounded-xl bg-white dark:bg-[#161624] border border-black/10 dark:border-white/10 text-sm">
                  <option value="entry">Entry</option>
                  <option value="drink">Drink</option>
                  <option value="discount">Discount</option>
                  <option value="other">Other</option>
                </select>
                <input type="number" min={1} value={btPoints} onChange={(e) => setBtPoints(Number(e.target.value))} placeholder="Points" className="px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              </div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setBtModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/15 text-sm font-bold cursor-pointer">{c.cancel}</button>
              <button type="submit" className="flex-1 py-2.5 rounded-xl club-gradient text-white text-sm font-bold cursor-pointer">{c.save}</button>
            </div>
          </form>
        </div>
      )}

      {/* Gift Alliance Modal */}
      {giftTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#11111B] border border-black/10 dark:border-white/10 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold">{t.admin.users.giftAlliance} — {giftTarget.name}</h3>
            <div className="space-y-3">
              <select value={giftTier} onChange={(e) => setGiftTier(e.target.value as AllianceTier)} className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#161624] border border-black/10 dark:border-white/10 text-sm font-bold">
                <option value="explorer">Explorer</option>
                <option value="premium">Premium</option>
                <option value="elite">Elite VIP</option>
                <option value="none">None</option>
              </select>
              {giftTier !== 'none' && (
                <input type="number" min={1} max={24} value={giftMonths} onChange={(e) => setGiftMonths(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-sm" />
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setGiftTarget(null)} className="flex-1 py-2.5 rounded-xl border border-black/10 dark:border-white/15 text-sm font-bold cursor-pointer">{c.cancel}</button>
              <button type="button" onClick={() => giftMutation.mutate(undefined)} disabled={giftMutation.isPending} className="flex-1 py-2.5 rounded-xl club-gradient text-white text-sm font-bold cursor-pointer">{c.save}</button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
