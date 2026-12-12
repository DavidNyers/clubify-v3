import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X, Save, ExternalLink, Loader2, Zap } from 'lucide-react';
import { DRESSCODES, type LocalizedFields, type VenueListItemDTO } from '@clubify/shared';
import { apiFetch } from '../../lib/api';
import { useApp } from '../../lib/context';
import { hapticNotification } from '../../lib/native';
import { MultiLangField } from '../MultiLangField';

export function AdminVenueEditDrawer({
  venueSummary,
  onClose,
  onSaved,
}: {
  venueSummary: { id: number; slug: string; name: string };
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, toast } = useApp();
  const ie = t.admin.inlineEdit;
  const c = t.admin.common;
  const tv = t.admin.venues;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-inline-venue', venueSummary.slug],
    queryFn: () => apiFetch<{ venue: VenueListItemDTO }>(`/api/v1/venues/${venueSummary.slug}`),
  });

  const [name, setName] = useState(venueSummary.name);
  const [kind, setKind] = useState<'club' | 'bar'>('club');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [translations, setTranslations] = useState<LocalizedFields>({});
  const [dresscode, setDresscode] = useState('Smart Casual');
  const [minAge, setMinAge] = useState(18);
  const [capacity, setCapacity] = useState(500);
  const [priceLevel, setPriceLevel] = useState(2);
  const [crowdLevel, setCrowdLevel] = useState<'chill' | 'busy' | 'packed' | 'full'>('busy');
  const [waitMinutes, setWaitMinutes] = useState(0);
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [allianceActive, setAllianceActive] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const v = data?.venue;
    if (!v) return;
    setName(v.name || '');
    setKind(v.kind || 'club');
    setCity(v.city || '');
    setAddress(v.address || '');
    setDescription(v.description || '');
    setTranslations(v.translations || {});
    setDresscode(v.dresscode || 'Smart Casual');
    setMinAge(v.minAge ?? 18);
    setCapacity(v.capacity ?? 500);
    setPriceLevel(v.priceLevel ?? 2);
    setCrowdLevel(v.crowdLevel || 'busy');
    setWaitMinutes(v.waitMinutes ?? 0);
    setPhone(v.phone || '');
    setWebsite(v.website || '');
    setCoverImageUrl(v.coverImageUrl || '');
    setAllianceActive(Boolean(v.allianceActive));
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch(`/api/v1/venues/${venueSummary.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          kind,
          city,
          address,
          description,
          translations,
          dresscode,
          minAge: Number(minAge) || 18,
          capacity: Number(capacity) || 300,
          priceLevel: Number(priceLevel) || 2,
          crowdLevel,
          waitMinutes: Number(waitMinutes) || 0,
          phone: phone || null,
          website: website || null,
          coverImageUrl: coverImageUrl || null,
          allianceActive,
        }),
      });
      hapticNotification('success');
      toast(t.common.saved, 'success');
      onSaved();
      onClose();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[65] bg-black/65 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-full bg-white dark:bg-[#0B0B15] border-l border-black/10 dark:border-white/15 shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold font-display truncate">
              {ie.drawerTitle}: {venueSummary.name}
            </h2>
            <p className="text-xs text-zinc-500 truncate">{ie.drawerSub}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/organizer/venues/${venueSummary.slug}/edit`}
              className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold hover:border-violet-500/40 inline-flex items-center gap-1"
            >
              {ie.fullWizardBtn}
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label={c.close}
              className="w-8 h-8 rounded-xl border border-black/10 dark:border-white/10 flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-violet-500 animate-spin" />
          </div>
        ) : (
          <form id="admin-inline-venue-form" onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">Name *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{c.type}</label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as 'club' | 'bar')}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#111120] border border-black/10 dark:border-white/10 text-sm font-bold"
                >
                  <option value="club">Club</option>
                  <option value="bar">Bar</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{c.city} *</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.address} *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <MultiLangField
              label={ie.description}
              fieldKey="description"
              baseValue={description}
              onBaseChange={setDescription}
              translations={translations}
              onTranslationsChange={setTranslations}
              multiline
              rows={3}
              required
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.dresscode}</label>
                <select
                  value={dresscode}
                  onChange={(e) => setDresscode(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#111120] border border-black/10 dark:border-white/10 text-xs font-bold"
                >
                  {DRESSCODES.map((dc) => (
                    <option key={dc} value={dc}>{dc}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.minAge}</label>
                <input
                  type="number"
                  min={16}
                  max={30}
                  value={minAge}
                  onChange={(e) => setMinAge(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{tv.capacity}</label>
                <input
                  type="number"
                  min={10}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.priceLevel}</label>
                <select
                  value={priceLevel}
                  onChange={(e) => setPriceLevel(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#111120] border border-black/10 dark:border-white/10 text-xs font-bold"
                >
                  <option value={1}>€</option>
                  <option value={2}>€€</option>
                  <option value={3}>€€€</option>
                  <option value={4}>€€€€</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{tv.crowd}</label>
                <select
                  value={crowdLevel}
                  onChange={(e) => setCrowdLevel(e.target.value as any)}
                  className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-[#111120] border border-black/10 dark:border-white/10 text-xs font-bold"
                >
                  <option value="chill">{t.ui.crowd.chill}</option>
                  <option value="busy">{t.ui.crowd.busy}</option>
                  <option value="packed">{t.ui.crowd.packed}</option>
                  <option value="full">{t.ui.crowd.full}</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.waitMinutes}</label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={waitMinutes}
                  onChange={(e) => setWaitMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs font-bold"
                />
              </div>
              <label className="flex items-center justify-between px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] cursor-pointer mt-4 sm:mt-0 self-end h-[34px]">
                <span className="font-bold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  Alliance
                </span>
                <input
                  type="checkbox"
                  checked={allianceActive}
                  onChange={(e) => setAllianceActive(e.target.checked)}
                  className="w-4 h-4 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.phone}</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.website}</label>
                <input
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">{ie.coverImage}</label>
              <input
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-xs"
              />
            </div>
          </form>
        )}

        {/* Drawer Footer */}
        <div className="px-5 py-3.5 border-t border-black/10 dark:border-white/10 flex items-center justify-end gap-2 shrink-0 bg-black/[0.02] dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-bold cursor-pointer"
          >
            {c.cancel}
          </button>
          <button
            type="submit"
            form="admin-inline-venue-form"
            disabled={saving || isLoading}
            className="px-5 py-2 rounded-xl club-gradient text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-violet-500/20 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? ie.saving : ie.saveChanges}
          </button>
        </div>
      </div>
    </div>
  );
}
