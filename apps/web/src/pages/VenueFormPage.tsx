import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Upload, Plus, Trash2, Check } from 'lucide-react';
import {
  DAYS_OF_WEEK,
  DRESSCODES,
  type OpeningHours,
  type VenueListItemDTO,
  type BottlePackageDTO,
  type LocalizedFields,
} from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { MultiLangField } from '../components/MultiLangField';

const DEFAULT_HOURS: OpeningHours = {
  monday: { open: false, startTime: '22:00', endTime: '05:00' },
  tuesday: { open: false, startTime: '22:00', endTime: '05:00' },
  wednesday: { open: false, startTime: '22:00', endTime: '05:00' },
  thursday: { open: true, startTime: '22:00', endTime: '05:00' },
  friday: { open: true, startTime: '22:00', endTime: '06:00' },
  saturday: { open: true, startTime: '22:00', endTime: '06:00' },
  sunday: { open: false, startTime: '22:00', endTime: '04:00' },
};

export function VenueFormPage() {
  const { slug } = useParams();
  const isEdit = Boolean(slug);
  const navigate = useNavigate();
  const { t, toast } = useApp();

  const [step, setStep] = useState(1);
  const [venueId, setVenueId] = useState<number | null>(null);
  const [kind, setKind] = useState<'club' | 'bar'>('club');
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState(400);
  const [tagsText, setTagsText] = useState('Techno, House, Electronic');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Wien');
  const [lat, setLat] = useState('48.2082');
  const [lng, setLng] = useState('16.3738');
  const [priceLevel, setPriceLevel] = useState(2);
  const [minAge, setMinAge] = useState(18);
  const [dresscode, setDresscode] = useState('Smart Casual');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [openingHours, setOpeningHours] = useState<OpeningHours>(DEFAULT_HOURS);
  const [happyHourEnabled, setHappyHourEnabled] = useState(false);
  const [happyHourDesc, setHappyHourDesc] = useState('');
  const [translations, setTranslations] = useState<LocalizedFields>({});
  const [packages, setPackages] = useState<
    Array<{ name: string; priceEur: string; maxGuests: number; description: string; includesText: string }>
  >([{ name: 'VIP Bottle Table', priceEur: '350', maxGuests: 6, description: '', includesText: '1x Premium Vodka, 6x Mixer' }]);
  const [saving, setSaving] = useState(false);

  const { data: existing } = useQuery({
    queryKey: ['venue-edit', slug],
    queryFn: () =>
      apiFetch<{ venue: VenueListItemDTO; bottlePackages: BottlePackageDTO[] }>(`/api/v1/venues/${slug}`),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing?.venue) {
      const v = existing.venue;
      setVenueId(v.id);
      setKind(v.kind || 'club');
      setCapacity(v.capacity || 400);
      setTagsText((v.kind === 'bar' ? v.drinkTypes : v.musicGenres)?.join(', ') || '');
      setName(v.name);
      setDescription(v.description || '');
      setAddress(v.address);
      setCity(v.city);
      setLat(String(v.lat ?? 48.2082));
      setLng(String(v.lng ?? 16.3738));
      setPriceLevel(v.priceLevel);
      setMinAge(v.minAge);
      setDresscode(v.dresscode || 'Smart Casual');
      setPhone(v.phone || '');
      setWebsite(v.website || '');
      setCoverImageUrl(v.coverImageUrl || '');
      setOpeningHours({ ...DEFAULT_HOURS, ...v.openingHours });
      setHappyHourEnabled(Boolean(v.happyHour?.enabled));
      setHappyHourDesc(v.happyHour?.description || '');
      setTranslations((v.translations as LocalizedFields) || {});
      if (existing.bottlePackages.length > 0) {
        setPackages(
          existing.bottlePackages.map((p) => ({
            name: p.name,
            priceEur: String(p.priceCents / 100),
            maxGuests: p.maxGuests,
            description: p.description || '',
            includesText: p.includes.join(', '),
          }))
        );
      }
    }
  }, [existing]);

  async function handleImageUpload(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiFetch<{ url: string }>('/api/v1/uploads/image', {
        method: 'POST',
        body: fd,
      });
      setCoverImageUrl(res.url);
      toast('Bild hochgeladen!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedTags = tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        kind,
        name,
        description,
        address,
        city,
        country: 'AT',
        lat: Number(lat) || null,
        lng: Number(lng) || null,
        capacity,
        musicGenres: kind === 'club' ? parsedTags : [],
        drinkTypes: kind === 'bar' ? parsedTags : [],
        priceLevel,
        minAge,
        dresscode,
        phone: phone || null,
        website: website || null,
        coverImageUrl: coverImageUrl || null,
        openingHours,
        translations,
        happyHour: happyHourEnabled
          ? {
              enabled: true,
              days: ['friday', 'saturday'],
              startTime: '22:00',
              endTime: '23:30',
              description: happyHourDesc,
            }
          : null,
        bottlePackages: packages
          .filter((p) => p.name.trim())
          .map((p) => ({
            name: p.name.trim(),
            description: p.description || null,
            priceCents: Math.round((Number(p.priceEur) || 0) * 100),
            minSpendCents: Math.round((Number(p.priceEur) || 0) * 100),
            maxGuests: p.maxGuests || 6,
            includes: p.includesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            active: true,
          })),
      };

      const res = isEdit
        ? await apiFetch<{ venue: { slug: string } }>(`/api/v1/venues/${venueId}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiFetch<{ venue: { slug: string } }>('/api/v1/venues', {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      hapticNotification('success');
      toast(t.common.saved, 'success');
      navigate(`/venues/${res.venue.slug}`);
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
        <h1 className="text-2xl sm:text-3xl font-bold font-display truncate">
          {isEdit ? t.venues.editVenue : t.venues.createVenue}
        </h1>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="grid grid-cols-4 gap-2">
        {['Basis', 'Details', 'VIP Packages', 'Zeiten'].map((label, idx) => {
          const s = idx + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => {
                hapticTap('light');
                setStep(s);
              }}
              className={`py-2.5 px-3 rounded-2xl text-xs font-bold transition-all border ${
                step === s
                  ? 'club-gradient text-white border-transparent shadow-lg'
                  : step > s
                    ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                    : 'glass-card text-zinc-500'
              }`}
            >
              {s}. {label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {(['club', 'bar'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`py-2.5 rounded-xl text-xs font-bold uppercase border cursor-pointer ${
                    kind === k
                      ? 'club-gradient text-white border-transparent'
                      : 'border-black/10 dark:border-white/10 text-zinc-500'
                  }`}
                >
                  {k === 'club' ? 'Nightclub' : 'Cocktail / Lounge Bar'}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Name *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">
                  {kind === 'bar' ? 'Drinks & Spezialitäten (Komma)' : 'Musik-Genres (Komma)'}
                </label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Kapazität (Gäste)</label>
                <input
                  type="number"
                  min={20}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            </div>
            <MultiLangField
              label="Beschreibung"
              fieldKey="description"
              baseValue={description}
              onBaseChange={setDescription}
              translations={translations}
              onTranslationsChange={setTranslations}
              multiline
              rows={3}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Adresse *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Stadt *</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Cover-Bild (Upload oder URL)</label>
              <div className="flex gap-2">
                <input
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://... oder Bild hochladen"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
                <label className="px-4 py-2.5 rounded-xl bg-violet-500/15 text-violet-500 font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-4 h-4" />
                  Upload
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Preisniveau (1-4)</label>
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={priceLevel}
                  onChange={(e) => setPriceLevel(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Mindestalter</label>
                <input
                  type="number"
                  min={16}
                  max={30}
                  value={minAge}
                  onChange={(e) => setMinAge(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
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
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Latitude (Karte)</label>
                <input
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Longitude (Karte)</label>
                <input
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Telefon</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-zinc-500 mb-1">Website</label>
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            {packages.map((pkg, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/10 space-y-3 relative"
              >
                <button
                  type="button"
                  onClick={() => setPackages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-3 right-3 text-rose-500 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-8">
                  <input
                    placeholder="Package Name"
                    value={pkg.name}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Preis (€)"
                    value={pkg.priceEur}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, priceEur: e.target.value } : x))
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Max Gäste"
                    value={pkg.maxGuests}
                    onChange={(e) =>
                      setPackages((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, maxGuests: Number(e.target.value) } : x))
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                  />
                </div>
                <input
                  placeholder="Inklusive (kommagetrennt, z.B. 1x Belvedere, 6x Red Bull)"
                  value={pkg.includesText}
                  onChange={(e) =>
                    setPackages((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, includesText: e.target.value } : x))
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setPackages((prev) => [
                  ...prev,
                  { name: '', priceEur: '250', maxGuests: 6, description: '', includesText: '' },
                ])
              }
              className="w-full py-3 rounded-2xl border-2 border-dashed border-violet-500/40 text-violet-500 font-bold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Bottle Package hinzufügen
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="space-y-2">
              {DAYS_OF_WEEK.map((day) => {
                const cur = openingHours[day] || { open: false, startTime: '22:00', endTime: '05:00' };
                return (
                  <div
                    key={day}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03]"
                  >
                    <label className="flex items-center gap-2 text-sm font-bold capitalize w-28 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cur.open}
                        onChange={(e) =>
                          setOpeningHours((prev) => ({
                            ...prev,
                            [day]: { ...cur, open: e.target.checked },
                          }))
                        }
                        className="accent-violet-600"
                      />
                      {day}
                    </label>
                    {cur.open && (
                      <div className="flex items-center gap-2 text-xs">
                        <input
                          type="time"
                          value={cur.startTime}
                          onChange={(e) =>
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...cur, startTime: e.target.value },
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-black/40 border border-black/10 dark:border-white/10"
                        />
                        <span>–</span>
                        <input
                          type="time"
                          value={cur.endTime}
                          onChange={(e) =>
                            setOpeningHours((prev) => ({
                              ...prev,
                              [day]: { ...cur, endTime: e.target.value },
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-black/40 border border-black/10 dark:border-white/10"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/10 space-y-2.5">
              <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={happyHourEnabled}
                  onChange={(e) => setHappyHourEnabled(e.target.checked)}
                  className="accent-amber-500"
                />
                Happy Hour aktivieren
              </label>
              {happyHourEnabled && (
                <input
                  value={happyHourDesc}
                  onChange={(e) => setHappyHourDesc(e.target.value)}
                  placeholder="z.B. 2-for-1 Cocktails bis 23:30 Uhr"
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              )}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-5 py-3 rounded-xl border border-black/10 dark:border-white/15 font-bold text-sm"
            >
              ← {t.common.back}
            </button>
          ) : (
            <div />
          )}
          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="px-6 py-3 rounded-xl club-gradient text-white font-bold text-sm"
            >
              {t.common.next} →
            </button>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-emerald-500 text-white font-bold text-sm inline-flex items-center gap-1.5 shadow-lg shadow-emerald-500/25"
            >
              <Check className="w-4 h-4" />
              {saving ? t.common.loading : t.common.save}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
