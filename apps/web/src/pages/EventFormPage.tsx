import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { DRESSCODES, GENRES, type EventDTO, type LocalizedFields } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';
import { MultiLangField } from '../components/MultiLangField';

export function EventFormPage() {
  const { venueId } = useParams();
  const navigate = useNavigate();
  const { t, toast } = useApp();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [translations, setTranslations] = useState<LocalizedFields>({});
  const [startTime, setStartTime] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    d.setHours(23, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [endTime, setEndTime] = useState('');
  const [genre, setGenre] = useState<string>('Techno');
  const [dresscode, setDresscode] = useState<string>('Club Chic');
  const [minAge, setMinAge] = useState(18);
  const [featured, setFeatured] = useState(false);
  const [lineupText, setLineupText] = useState('');
  const [waitlistEnabled, setWaitlistEnabled] = useState(true);
  const [tiers, setTiers] = useState([
    { name: 'Early Bird', priceEur: '12', quantity: 80, description: 'Einlass bis 00:30' },
    { name: 'Regular', priceEur: '18', quantity: 250, description: 'Regulärer Eintritt' },
    { name: 'VIP Fast Lane', priceEur: '35', quantity: 50, description: 'Kein Anstehen + VIP-Bereich' },
  ]);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ event: EventDTO }>(`/api/v1/events/venue/${venueId}`, {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          startTime: new Date(startTime).toISOString(),
          endTime: endTime ? new Date(endTime).toISOString() : null,
          genre,
          dresscode,
          minAge,
          featured,
          waitlistEnabled,
          translations,
          lineup: lineupText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          status: 'published',
          ticketCategories: tiers
            .filter((tier) => tier.name.trim())
            .map((tier) => ({
              name: tier.name.trim(),
              description: tier.description || null,
              priceCents: Math.round((Number(tier.priceEur) || 0) * 100),
              quantity: Math.max(1, Number(tier.quantity) || 50),
              available: true,
            })),
        }),
      });
      hapticNotification('success');
      toast('Event erstellt & live!', 'success');
      navigate(`/venues/${res.event.venueSlug}/events/${res.event.slug}`);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-card hover:border-violet-500/45 text-xs font-bold cursor-pointer transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-violet-400" />
          {t.admin.inlineEdit.backToAdmin}
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold font-display truncate">{t.events.createEvent}</h1>
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-4">
          <MultiLangField
            label="Event Titel *"
            fieldKey="title"
            baseValue={title}
            onBaseChange={setTitle}
            translations={translations}
            onTranslationsChange={setTranslations}
            required
            placeholder="z.B. MIDNIGHT PULSE: Vienna Techno Night"
          />
          <MultiLangField
            label="Beschreibung *"
            fieldKey="description"
            baseValue={description}
            onBaseChange={setDescription}
            translations={translations}
            onTranslationsChange={setTranslations}
            multiline
            rows={3}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Start *</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Ende (optional)</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Genre</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#141422] border border-black/10 dark:border-white/10 text-sm"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Dresscode</label>
              <select
                value={dresscode}
                onChange={(e) => setDresscode(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#141422] border border-black/10 dark:border-white/10 text-sm"
              >
                {DRESSCODES.map((dc) => (
                  <option key={dc} value={dc}>
                    {dc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Mindestalter</label>
              <input
                type="number"
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">DJ Lineup (kommagetrennt)</label>
            <input
              value={lineupText}
              onChange={(e) => setLineupText(e.target.value)}
              placeholder="z.B. Amelie Lens, Klangkuenstler, DJ Local"
              className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-violet-600"
              />
              Als HOT / Featured Event markieren
            </label>
            <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={waitlistEnabled}
                onChange={(e) => setWaitlistEnabled(e.target.checked)}
                className="accent-violet-600"
              />
              Warteliste aktivieren
            </label>
          </div>
        </div>

        {/* Dynamic Ticket Categories */}
        <div className="pt-4 border-t border-black/8 dark:border-white/8 space-y-3">
          <h2 className="text-lg font-bold">{t.events.ticketCategories}</h2>
          {tiers.map((tier, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 space-y-2.5 relative"
            >
              {tiers.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-3 right-3 text-rose-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-7">
                <input
                  placeholder="Kategorie (z.B. Early Bird)"
                  value={tier.name}
                  onChange={(e) =>
                    setTiers((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                  }
                  required
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Preis € (0 = Gästeliste)"
                  value={tier.priceEur}
                  onChange={(e) =>
                    setTiers((prev) => prev.map((x, i) => (i === idx ? { ...x, priceEur: e.target.value } : x)))
                  }
                  required
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Kontingent"
                  value={tier.quantity}
                  onChange={(e) =>
                    setTiers((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x))
                    )
                  }
                  required
                  className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <input
                placeholder="Kurzbeschreibung (optional)"
                value={tier.description}
                onChange={(e) =>
                  setTiers((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setTiers((prev) => [...prev, { name: '', priceEur: '15', quantity: 100, description: '' }])
            }
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-violet-500/40 text-violet-500 text-xs font-bold inline-flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" />
            Ticket-Kategorie hinzufügen
          </button>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 rounded-2xl club-gradient text-white font-bold shadow-xl shadow-violet-500/25"
        >
          {saving ? t.common.loading : 'Event speichern & veröffentlichen'}
        </button>
      </form>
    </div>
  );
}
