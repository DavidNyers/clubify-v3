import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Music2,
  Send,
  Wine,
} from 'lucide-react';
import { localizeClubifyPhrase } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { AuthSplitShell } from './AuthPages';

const CAPACITY_PRESETS = ['< 150', '150–400', '400–800', '800+'];

export function ApplyPage() {
  const { user, toast, language } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [step, setStep] = useState<1 | 2>(1);
  const [venueType, setVenueType] = useState<'club' | 'bar' | 'organizer'>('club');
  const [venueName, setVenueName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [locationCity, setLocationCity] = useState('Wien');
  const [capacityInfo, setCapacityInfo] = useState('150–400');

  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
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
          capacityInfo: `${capacityInfo} Gäste`,
          websiteUrl: websiteUrl || undefined,
        }),
      }),
    onSuccess: () => {
      hapticNotification('success');
      setSubmitted(true);
      toast(L('Bewerbung erhalten!'), 'success');
    },
    onError: (err: any) => {
      hapticNotification('error');
      toast(err.message, 'error');
    },
  });

  const canContinueStep1 =
    venueName.trim().length >= 2 && locationAddress.trim().length >= 2 && locationCity.trim().length >= 2;

  return (
    <AuthSplitShell mode="partner">
      {submitted ? (
        <div className="py-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold font-display">{L('Bewerbung erhalten!')}</h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Vielen Dank, <strong className="text-zinc-900 dark:text-white">{contactName}</strong>! Wir prüfen deine Anfrage für{' '}
              <strong className="text-zinc-900 dark:text-white">{venueName}</strong> und melden uns innerhalb von 24 Stunden.
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-2.5">
            <Link
              to="/"
              className="h-10 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center"
            >
              Zur Startseite
            </Link>
            <Link
              to="/venues"
              className="h-10 px-5 rounded-xl border border-black/10 dark:border-white/12 text-xs font-semibold inline-flex items-center"
            >
              Entdecken
            </Link>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step === 1) {
              if (canContinueStep1) {
                hapticTap('light');
                setStep(2);
              }
              return;
            }
            submitMutation.mutate();
          }}
          className="space-y-4"
        >
          {/* Clean 2-Step Progress Indicator */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 flex flex-col gap-1.5 text-left cursor-pointer group"
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${step === 1 ? 'text-violet-400' : 'text-zinc-500'}`}>
                1. Location
              </span>
              <span className={`h-1 rounded-full transition-colors ${step >= 1 ? 'bg-violet-500' : 'bg-white/10'}`} />
            </button>
            <button
              type="button"
              disabled={!canContinueStep1}
              onClick={() => canContinueStep1 && setStep(2)}
              className="flex-1 flex flex-col gap-1.5 text-left cursor-pointer disabled:cursor-default"
            >
              <span className={`text-[10px] font-bold uppercase tracking-wider ${step === 2 ? 'text-violet-400' : 'text-zinc-500'}`}>
                2. Kontakt
              </span>
              <span className={`h-1 rounded-full transition-colors ${step === 2 ? 'bg-violet-500' : 'bg-black/10 dark:bg-white/10'}`} />
            </button>
          </div>

          {step === 1 ? (
            <div className="space-y-4">
              {/* Partner Type */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Art des Partners
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'club', label: 'Club', icon: Music2 },
                      { id: 'bar', label: 'Bar', icon: Wine },
                      { id: 'organizer', label: 'Events', icon: Calendar },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = venueType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          hapticTap('light');
                          setVenueType(opt.id);
                        }}
                        className={`h-11 px-3 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          active
                            ? 'border-violet-500 bg-violet-600/15 text-violet-600 dark:text-violet-300 shadow-sm shadow-violet-600/15'
                            : 'border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:border-violet-500/40'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Venue Name */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Name der Location / Brand *
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={venueName}
                    onChange={(e) => setVenueName(e.target.value)}
                    required
                    minLength={2}
                    placeholder="z.B. Volksgarten Pavillon"
                    className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              {/* Address + City */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Adresse *
                  </label>
                  <input
                    value={locationAddress}
                    onChange={(e) => setLocationAddress(e.target.value)}
                    required
                    placeholder="Burgring 1"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Stadt *
                  </label>
                  <input
                    value={locationCity}
                    onChange={(e) => setLocationCity(e.target.value)}
                    required
                    placeholder="Wien"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              {/* Capacity Quick Pills */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Kapazität (Gäste)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {CAPACITY_PRESETS.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setCapacityInfo(cap);
                      }}
                      className={`h-9 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        capacityInfo === cap
                          ? 'bg-violet-600/15 border-violet-500 text-violet-600 dark:text-violet-300'
                          : 'border-black/10 dark:border-white/10 text-zinc-500 dark:text-zinc-400 hover:border-violet-500/40'
                      }`}
                    >
                      {cap}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!canContinueStep1}
                className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-45 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <span>Weiter</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Chip of Step 1 */}
              <div className="px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 truncate">
                  <strong className="text-zinc-950 dark:text-white">{venueName}</strong>
                  <span className="text-zinc-500"> · {locationCity} · {capacityInfo}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-violet-400 font-semibold hover:underline shrink-0 cursor-pointer"
                >
                  Ändern
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Ansprechpartner *
                </label>
                <input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                  minLength={2}
                  autoFocus
                  placeholder="Vor- & Nachname"
                  className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                  E-Mail *
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  required
                  placeholder="kontakt@deinclub.at"
                  className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Telefon
                  </label>
                  <input
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+43 664 ..."
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Instagram / Web
                  </label>
                  <input
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="@deinclub"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 px-4 rounded-2xl border border-black/10 dark:border-white/12 text-xs font-semibold text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Zurück
                </button>
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="flex-1 h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{L('Bewerbung absenden')}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </AuthSplitShell>
  );
}
