import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Calendar, Clock, Users, CheckCircle2, Sparkles, MapPin } from 'lucide-react';
import { formatEur, type VenueListItemDTO, type VenueTableDTO, type VenueZoneDTO } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';

interface VenueTablesPayload {
  venue: VenueListItemDTO;
  zones: VenueZoneDTO[];
  tables: VenueTableDTO[];
}

export function ReservePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user, locale, toast, t } = useApp();

  const [selectedZoneId, setSelectedZoneId] = useState<number | 'all'>('all');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [reservedDate, setReservedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [reservedTime, setReservedTime] = useState('22:30');
  const [guestCount, setGuestCount] = useState(4);
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState<{
    id: number;
    qrCodeToken: string;
    reservedDate: string;
    reservedTime: string;
    guestCount: number;
  } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['venue-reserve', slug],
    queryFn: async () => {
      const vRes = await apiFetch<{ venue: VenueListItemDTO; zones: VenueZoneDTO[]; tables: VenueTableDTO[] }>(
        `/api/v1/venues/${slug}`
      );
      return vRes as VenueTablesPayload;
    },
    enabled: Boolean(slug),
  });

  const reserveMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ reservation: any }>(`/api/v1/tables/venue/${data!.venue.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({
          tableId: selectedTableId,
          reservedDate,
          reservedTime,
          guestCount,
          durationMinutes: 150,
          source: 'online',
          contactName,
          contactEmail: contactEmail || undefined,
          contactPhone: contactPhone || undefined,
          notes: notes || undefined,
        }),
      }),
    onSuccess: (res) => {
      hapticNotification('success');
      setConfirmed(res.reservation);
      toast('Tisch erfolgreich reserviert!', 'success');
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  if (isLoading || !data) {
    return <div className="h-96 rounded-3xl glass-card animate-pulse" />;
  }

  const { venue, zones, tables } = data;
  const visibleTables =
    selectedZoneId === 'all' ? tables : tables.filter((t) => t.zoneId === selectedZoneId);

  if (confirmed) {
    return (
      <div className="max-w-md mx-auto py-6">
        <div className="glass-card rounded-3xl p-7 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-500">Bestätigt</span>
            <h1 className="text-2xl font-bold font-display mt-1">{venue.name}</h1>
            <p className="text-sm text-zinc-500">
              {confirmed.reservedDate} um {confirmed.reservedTime} Uhr · {confirmed.guestCount} Gäste
            </p>
          </div>
          <div className="inline-block p-4 bg-white rounded-2xl shadow-inner border border-zinc-200">
            <QRCodeSVG value={confirmed.qrCodeToken} size={184} />
          </div>
          <p className="text-xs text-zinc-500">
            Zeige diesen QR-Code beim Host oder Türsteher für sofortigen Tisch-Check-in.
          </p>
          <div className="flex gap-2 pt-2">
            <Link
              to={`/venues/${venue.slug}`}
              className="flex-1 py-3 rounded-xl border border-black/10 dark:border-white/15 text-sm font-bold"
            >
              Zur Location
            </Link>
            <Link
              to="/tickets"
              className="flex-1 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold transition-colors"
            >
              {t.nav.tickets}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-violet-500 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Zurück zu {venue.name}
      </button>

      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {venue.coverImageUrl && (
            <img src={venue.coverImageUrl} alt={venue.name} className="w-16 h-16 rounded-2xl object-cover shrink-0" />
          )}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-violet-500">{t.ui.reserve.badge}</span>
            <h1 className="text-2xl sm:text-3xl font-bold font-display">{venue.name}</h1>
            <div className="text-xs text-zinc-500 inline-flex items-center gap-1 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-violet-400" />
              {venue.address}, {venue.city}
            </div>
          </div>
        </div>
        <span className="px-3.5 py-2 rounded-2xl bg-emerald-500/10 text-emerald-500 text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          {t.ui.reserve.instantConfirm}
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          reserveMutation.mutate();
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Table / Zone Picker */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-6 space-y-5">
          <h2 className="text-lg font-bold">{t.ui.reserve.step1}</h2>

          {zones.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedZoneId('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedZoneId === 'all'
                    ? 'bg-violet-600 text-white'
                    : 'bg-black/5 dark:bg-white/5 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                Alle Bereiche
              </button>
              {zones.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZoneId(z.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5 cursor-pointer ${
                    selectedZoneId === z.id
                      ? 'bg-violet-600 text-white'
                      : 'bg-black/5 dark:bg-white/5 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: z.color }} />
                  {z.name}
                </button>
              ))}
            </div>
          )}

          {visibleTables.length === 0 ? (
            <p className="text-sm text-zinc-500">
              Der Host weist dir vor Ort automatisch den besten freien Tisch für {guestCount} Gäste zu.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {visibleTables.map((tbl) => {
                const selected = selectedTableId === tbl.id;
                return (
                  <button
                    key={tbl.id}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setSelectedTableId(selected ? null : tbl.id);
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-violet-500 bg-violet-500/12 shadow-lg shadow-violet-500/10'
                        : 'border-black/10 dark:border-white/10 hover:border-violet-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm">{tbl.label}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 inline-flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        bis {tbl.capacity}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-zinc-500 mt-2">
                      <span>{tbl.zoneName || 'Main'}</span>
                      <span className="font-bold text-violet-500">
                        {tbl.minSpendCents > 0 ? `Min. ${formatEur(tbl.minSpendCents, locale)}` : 'Kein Min-Spend'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Date / Time / Contact */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-4 h-fit">
          <h2 className="text-lg font-bold">{t.ui.reserve.step2}</h2>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                <Calendar className="w-3 h-3 inline mr-1" />
                Datum *
              </label>
              <input
                type="date"
                value={reservedDate}
                onChange={(e) => setReservedDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                <Clock className="w-3 h-3 inline mr-1" />
                Uhrzeit *
              </label>
              <input
                type="time"
                value={reservedTime}
                onChange={(e) => setReservedTime(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Gästeanzahl *</label>
            <input
              type="number"
              min={1}
              max={30}
              value={guestCount}
              onChange={(e) => setGuestCount(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Dein Name *</label>
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
              minLength={2}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">E-Mail</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Telefon</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+43 ..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Wünsche (optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="z.B. Geburtstagstisch, Nähe DJ-Pult..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={reserveMutation.isPending}
            className="w-full py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer"
          >
            {reserveMutation.isPending ? t.common.loading : t.ui.reserve.confirmBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
