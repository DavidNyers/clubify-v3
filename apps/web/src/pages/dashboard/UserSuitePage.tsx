import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { Ticket, Armchair, Heart, Bell, Zap, CheckCheck, MapPin, ArrowRight } from 'lucide-react';
import type { NotificationDTO, VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import { DashboardShell } from '../../components/DashboardShell';
import { TicketsPage } from '../TicketsPage';
import { SettingsPage } from '../SettingsPage';
import { AlliancePage } from '../AlliancePage';

export function UserSuitePage() {
  const { section } = useParams();
  const active = section || 'overview';
  const qc = useQueryClient();
  const { user, locale, toast } = useApp();

  const { data: resData } = useQuery({
    queryKey: ['my-reservations'],
    queryFn: () => apiFetch<{ reservations: any[] }>('/api/v1/tables/my-reservations'),
    enabled: Boolean(user && (active === 'overview' || active === 'reservations')),
  });

  const { data: favData } = useQuery({
    queryKey: ['my-favorites'],
    queryFn: () => apiFetch<{ venues: VenueListItemDTO[] }>('/api/v1/venues?favorites=1'),
    enabled: Boolean(user && (active === 'overview' || active === 'favorites')),
  });

  const { data: notifData } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: () => apiFetch<{ notifications: NotificationDTO[]; unreadCount: number }>('/api/v1/public/notifications'),
    enabled: Boolean(user && (active === 'overview' || active === 'notifications')),
  });

  const readAllMutation = useMutation({
    mutationFn: () => apiFetch('/api/v1/public/notifications/read-all', { method: 'PATCH' }),
    onSuccess: () => {
      toast('Alle als gelesen markiert.', 'success');
      qc.invalidateQueries({ queryKey: ['my-notifications'] });
      qc.invalidateQueries({ queryKey: ['notifications-count'] });
    },
  });

  if (!user) {
    return (
      <DashboardShell roleOverride="user">
        <div className="glass-card rounded-3xl p-8 text-center space-y-3">
          <p className="text-zinc-500">Bitte melde dich an, um dein persönliches Dashboard zu sehen.</p>
          <Link to="/login" className="inline-block px-5 py-2.5 rounded-xl club-gradient text-white text-sm font-bold">
            Anmelden
          </Link>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell roleOverride="user">
      {active === 'overview' && (
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-violet-500">Willkommen zurück</span>
              <h1 className="text-2xl sm:text-3xl font-bold font-display mt-1">{user.name}</h1>
              <p className="text-sm text-zinc-500 mt-0.5">
                {user.allianceStatus === 'active' && user.allianceTier !== 'none'
                  ? `Aktiver Clubify Alliance ${user.allianceTier.toUpperCase()} Pass`
                  : 'Entdecke Clubs, Bars, Events & VIP-Tische'}
              </p>
            </div>
            <Link
              to="/clubs"
              className="px-5 py-3 rounded-2xl club-gradient text-white text-sm font-bold inline-flex items-center gap-2 self-start"
            >
              Nightlife entdecken
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Link to="/dashboard/user/tickets" className="glass-card rounded-2xl p-5 hover:border-violet-500/40 transition-all">
              <Ticket className="w-5 h-5 text-violet-500 mb-2" />
              <div className="text-xs font-bold uppercase text-zinc-500">Ticket Wallet</div>
              <div className="text-lg font-bold mt-0.5">QR &amp; PDF →</div>
            </Link>
            <Link to="/dashboard/user/reservations" className="glass-card rounded-2xl p-5 hover:border-violet-500/40 transition-all">
              <Armchair className="w-5 h-5 text-pink-500 mb-2" />
              <div className="text-xs font-bold uppercase text-zinc-500">Tischreservierungen</div>
              <div className="text-2xl font-black mt-0.5">{resData?.reservations?.length || 0}</div>
            </Link>
            <Link to="/dashboard/user/favorites" className="glass-card rounded-2xl p-5 hover:border-violet-500/40 transition-all">
              <Heart className="w-5 h-5 text-rose-500 mb-2" />
              <div className="text-xs font-bold uppercase text-zinc-500">Favoriten</div>
              <div className="text-2xl font-black mt-0.5">{favData?.venues?.length || 0}</div>
            </Link>
            <Link to="/dashboard/user/notifications" className="glass-card rounded-2xl p-5 hover:border-violet-500/40 transition-all">
              <Bell className="w-5 h-5 text-amber-400 mb-2" />
              <div className="text-xs font-bold uppercase text-zinc-500">Ungelesen</div>
              <div className="text-2xl font-black mt-0.5">{notifData?.unreadCount || 0}</div>
            </Link>
          </div>

          {user.allianceStatus === 'active' && user.allianceTier !== 'none' && (
            <div className="rounded-3xl p-6 border border-amber-500/30 bg-gradient-to-r from-amber-500/10 to-violet-500/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Zap className="w-8 h-8 text-amber-400" />
                <div>
                  <div className="font-bold text-lg">Clubify Alliance {user.allianceTier.toUpperCase()}</div>
                  <div className="text-xs text-zinc-500">Zeige deinen digitalen QR-Pass direkt am Eingang.</div>
                </div>
              </div>
              <Link
                to="/dashboard/user/alliance"
                className="px-4 py-2 rounded-xl club-gradient text-white text-xs font-bold"
              >
                Pass öffnen
              </Link>
            </div>
          )}
        </div>
      )}

      {active === 'tickets' && <TicketsPage />}

      {active === 'reservations' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold font-display">Meine Tischreservierungen</h1>
          {!resData?.reservations?.length ? (
            <div className="glass-card rounded-3xl p-8 text-center space-y-3">
              <p className="text-zinc-500 text-sm">Du hast noch keine Tischreservierungen.</p>
              <Link to="/bars" className="inline-block px-5 py-2.5 rounded-xl club-gradient text-white text-xs font-bold">
                Bars &amp; Clubs ansehen
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {resData.reservations.map((r: any) => (
                <div key={r.id} className="glass-card rounded-3xl p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[11px] font-bold uppercase">
                      {r.status}
                    </span>
                    <div className="font-bold text-lg">{r.venueName}</div>
                    <div className="text-xs text-zinc-500">
                      {r.reservedDate} um {r.reservedTime} Uhr · {r.guestCount} Gäste
                      {r.tableLabel ? ` · ${r.tableLabel}` : ''}
                    </div>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-zinc-200 shrink-0">
                    <QRCodeSVG value={r.qrCodeToken} size={72} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {active === 'favorites' && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold font-display">Meine Favoriten</h1>
          {!favData?.venues?.length ? (
            <div className="glass-card rounded-3xl p-8 text-center text-sm text-zinc-500">
              Du hast noch keine Locations als Favorit markiert.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favData.venues.map((v) => (
                <Link
                  key={v.id}
                  to={`/venues/${v.slug}`}
                  className="glass-card rounded-3xl overflow-hidden hover:border-violet-500/50 transition-all"
                >
                  <div className="h-36 bg-zinc-900">
                    {v.coverImageUrl && <img src={v.coverImageUrl} alt={v.name} className="w-full h-full object-cover" />}
                  </div>
                  <div className="p-4">
                    <div className="font-bold">{v.name}</div>
                    <div className="text-xs text-zinc-500 inline-flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-violet-400" />
                      {v.city}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {active === 'notifications' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold font-display">Benachrichtigungen</h1>
            <button
              type="button"
              onClick={() => readAllMutation.mutate()}
              className="px-3.5 py-2 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              Alle gelesen
            </button>
          </div>
          <div className="glass-card rounded-3xl divide-y divide-black/8 dark:divide-white/8">
            {!notifData?.notifications?.length ? (
              <p className="p-6 text-sm text-zinc-500">Keine Benachrichtigungen vorhanden.</p>
            ) : (
              notifData.notifications.map((n) => (
                <div key={n.id} className={`p-4 flex items-start justify-between gap-3 ${!n.read ? 'bg-violet-500/[0.05]' : ''}`}>
                  <div>
                    <div className="font-bold text-sm">{n.title}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">{n.message}</div>
                  </div>
                  <span className="text-[11px] text-zinc-500 shrink-0">
                    {new Date(n.createdAt).toLocaleDateString(locale)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {active === 'alliance' && <AlliancePage />}
      {active === 'profile' && <SettingsPage />}
    </DashboardShell>
  );
}
