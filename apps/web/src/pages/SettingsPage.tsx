import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, Globe, ShieldCheck, Check, Clock, KeyRound } from 'lucide-react';
import { LANGUAGE_META, LANGUAGES, localizeClubifyPhrase, type AuthUser } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';

export function SettingsPage() {
  const { user, setUser, theme, setTheme, language, setLanguage, t, locale, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="max-w-md mx-auto rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-8 text-center space-y-4">
        <p className="text-sm text-zinc-500">{L('Bitte melde dich an.')}</p>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition-colors"
        >
          {t.nav.login}
        </Link>
      </div>
    );
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: AuthUser }>('/api/v1/settings/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, email, password }),
      });
      setUser(res.user);
      setPassword('');
      hapticNotification('success');
      toast(t.common.saved, 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold font-display text-zinc-950 dark:text-white">
            {t.ui.profile.settings}
          </h2>
          <p className="text-xs text-zinc-500 mt-0.5 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            {t.settings.lastLogin}:{' '}
            {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString(locale) : '—'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300 self-start sm:self-auto">
          <ShieldCheck className="w-3.5 h-3.5 text-violet-400" />
          {user.role}
        </span>
      </div>

      {/* Clean 2-Column Settings Grid (No duplicate header card, no pink gradients) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Account & Security Form */}
        <form
          onSubmit={saveProfile}
          className="xl:col-span-7 rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-black/6 dark:border-white/[0.07]">
            <KeyRound className="w-4 h-4 text-violet-400" />
            <h3 className="font-display font-semibold text-base text-zinc-950 dark:text-white">
              {L('Konto & Sicherheit')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.auth.name}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-sm text-zinc-950 dark:text-white outline-none focus:border-violet-500/60 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.auth.email}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-sm text-zinc-950 dark:text-white outline-none focus:border-violet-500/60 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              {t.settings.newPassword}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              placeholder={L('Optional — mindestens 8 Zeichen')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.03] dark:bg-[#09090F] border border-black/10 dark:border-white/[0.1] text-sm text-zinc-950 dark:text-white placeholder:text-zinc-500 outline-none focus:border-violet-500/60 transition-colors"
            />
          </div>

          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              {saving ? t.common.loading : t.common.save}
            </button>
          </div>
        </form>

        {/* Right: Appearance & Language */}
        <div className="xl:col-span-5 space-y-5">
          {/* Appearance */}
          <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3.5">
            <h3 className="font-display font-semibold text-sm text-zinc-950 dark:text-white">
              {t.settings.appearance}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setTheme('dark');
                }}
                className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 font-semibold text-xs transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'border-violet-500 bg-violet-600/15 text-violet-600 dark:text-violet-300'
                    : 'border-black/10 dark:border-white/[0.09] text-zinc-600 dark:text-zinc-400 hover:border-black/20 dark:hover:border-white/20'
                }`}
              >
                <Moon className="w-4 h-4" />
                {t.settings.darkMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  hapticTap('light');
                  setTheme('light');
                }}
                className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 font-semibold text-xs transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'border-violet-500 bg-violet-600/15 text-violet-600 dark:text-violet-300'
                    : 'border-black/10 dark:border-white/[0.09] text-zinc-600 dark:text-zinc-400 hover:border-black/20 dark:hover:border-white/20'
                }`}
              >
                <Sun className="w-4 h-4" />
                {t.settings.lightMode}
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="rounded-2xl bg-white dark:bg-[#0F0F16] border border-black/8 dark:border-white/[0.08] p-5 space-y-3.5">
            <h3 className="font-display font-semibold text-sm text-zinc-950 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-violet-400" />
              {t.settings.language}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {LANGUAGES.map((code) => {
                const active = language === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      setLanguage(code);
                      toast(t.common.saved, 'success');
                    }}
                    className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-violet-500 bg-violet-600/15 text-zinc-950 dark:text-white font-semibold'
                        : 'border-black/8 dark:border-white/[0.08] text-zinc-600 dark:text-zinc-400 hover:border-black/20 dark:hover:border-white/20'
                    }`}
                  >
                    <span className="text-xs truncate">{LANGUAGE_META[code].native}</span>
                    {active ? (
                      <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    ) : (
                      <span className="text-[10px] uppercase opacity-50">{code}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
