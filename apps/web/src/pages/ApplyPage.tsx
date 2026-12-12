import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Building2, CheckCircle2, Music2, Wine, Calendar, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

export function ApplyPage() {
  const { user, toast, t } = useApp();
  const [venueType, setVenueType] = useState<'club' | 'bar' | 'organizer'>('club');
  const [venueName, setVenueName] = useState('');
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [locationCity, setLocationCity] = useState('Wien');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/applications', {
        method: 'POST',
        body: JSON.stringify({
          venueType,
          venueName,
          contactName,
          contactEmail,
          contactPhone: contactPhone || undefined,
          locationAddress,
          locationCity,
          websiteUrl: websiteUrl || undefined,
          message: message || undefined,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      setSubmitted(true);
      toast('Bewerbung erfolgreich eingereicht!', 'success');
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  if (submitted) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <div className="glass-card rounded-3xl p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold font-display">Bewerbung erhalten!</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Vielen Dank, <strong className="text-zinc-900 dark:text-white">{contactName}</strong>! Unser Partner-Team prüft deine Anfrage für <strong className="text-zinc-900 dark:text-white">{venueName}</strong> und schaltet deinen Account innerhalb von 24 Stunden frei.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Link to="/" className="px-6 py-3 rounded-2xl club-gradient text-white text-sm font-bold">
              Zur Startseite
            </Link>
            <Link to="/alliance" className="px-6 py-3 rounded-2xl border border-black/10 dark:border-white/15 text-sm font-bold">
              Alliance entdecken
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-500 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          {t.ui.apply.badge}
        </span>
        <h1 className="text-3xl sm:text-5xl font-bold font-display">{t.ui.apply.title}</h1>
        <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 max-w-xl mx-auto">{t.ui.apply.subtitle}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitMutation.mutate();
        }}
        className="glass-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        {/* Venue Type Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
            Art des Partners *
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'club', label: 'Nightclub', desc: 'Events, Tickets & VIP-Tische', icon: Music2 },
              { id: 'bar', label: 'Cocktail / Lounge Bar', desc: 'Tisch-Reservierung & Happy Hour', icon: Wine },
              { id: 'organizer', label: 'Event-Veranstalter', desc: 'Partys in Partner-Locations', icon: Calendar },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = venueType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVenueType(opt.id as any)}
                  className={`p-4 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'border-violet-500 bg-violet-500/12 shadow-lg shadow-violet-500/10'
                      : 'border-black/10 dark:border-white/10 hover:border-violet-500/40'
                  }`}
                >
                  <Icon className={`w-5 h-5 mb-2 ${active ? 'text-violet-500' : 'text-zinc-400'}`} />
                  <div className="font-bold text-sm">{opt.label}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">
              Name der Location / Brand *
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                required
                minLength={2}
                placeholder="z.B. Volksgarten Pavillon oder Midnight Collective"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Ansprechpartner *</label>
            <input
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
              minLength={2}
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">E-Mail *</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Straße &amp; Hausnummer *</label>
            <input
              value={locationAddress}
              onChange={(e) => setLocationAddress(e.target.value)}
              required
              placeholder="z.B. Burgring 1"
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Stadt *</label>
            <input
              value={locationCity}
              onChange={(e) => setLocationCity(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Telefon (optional)</label>
            <input
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+43 1 555 0199"
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Website / Instagram (optional)</label>
            <input
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">Nachricht &amp; Kapazität</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Erzähl uns kurz über eure Location, Kapazität und gewünschte Features..."
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitMutation.isPending}
          className="w-full py-4 rounded-2xl club-gradient text-white font-bold text-base shadow-xl shadow-violet-500/25 inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {submitMutation.isPending ? t.common.loading : t.ui.apply.submit}
        </button>
      </form>
    </div>
  );
}
