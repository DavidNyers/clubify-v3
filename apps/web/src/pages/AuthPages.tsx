import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { localizeClubifyPhrase, type AuthUser, type UserRole } from '@clubify/shared';
import { apiFetch, setStoredToken } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification, hapticTap } from '../lib/native';
import { getRoleDashboardPath } from '../components/AppShell';
import { ClubifyLogo } from '../components/ClubifyLogo';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'david@clubify.test' },
  { label: 'Club Owner', email: 'club@clubify.test' },
  { label: 'Bar Owner', email: 'bar@clubify.test' },
  { label: 'Event Mgr', email: 'events@clubify.test' },
  { label: 'Türsteher', email: 'staff@clubify.test' },
  { label: 'Promoter', email: 'promoter@clubify.test' },
  { label: 'Moderator', email: 'mod@clubify.test' },
  { label: 'Gast', email: 'user@clubify.test' },
];

export function LoginPage() {
  const { setUser, t, toast } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  async function doLogin(eMail: string, pwd: string) {
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser; token: string }>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: eMail, password: pwd, remember }),
      });
      setStoredToken(res.token);
      setUser(res.user);
      hapticNotification('success');
      toast(`${t.auth.welcomeBack}, ${res.user.name}!`, 'success');
      navigate(res.user.role === 'user' ? '/' : getRoleDashboardPath(res.user.role));
    } catch (err: any) {
      hapticNotification('error');
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-4 sm:py-10 space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <ClubifyLogo size="md" animated={false} />
          <div className="grid grid-cols-2 w-full p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/6 dark:border-white/[0.07]">
            <span className="py-2 rounded-xl bg-violet-600 text-white text-xs font-bold text-center">
              {t.nav.login}
            </span>
            <Link
              to="/register"
              className="py-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white text-xs font-bold text-center transition-colors"
            >
              {t.nav.register}
            </Link>
          </div>
          <p className="text-sm text-zinc-500">{t.auth.welcomeBack}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            doLogin(email, password);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.email}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.password}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded accent-violet-600"
            />
            {t.auth.remember}
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-bold shadow-lg shadow-violet-600/25 transition-colors cursor-pointer"
          >
            {loading ? t.common.loading : t.nav.login}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          {t.auth.noAccount}{' '}
          <Link to="/register" className="text-violet-500 font-bold hover:underline">
            {t.nav.register}
          </Link>
        </p>

        {/* Quick 8-Role Demo Login */}
        <div className="pt-4 border-t border-black/8 dark:border-white/8 space-y-2.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 text-center">
            {t.auth.demoAccounts}
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  hapticTap('light');
                  doLogin(acc.email, 'password');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold border border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { setUser, t, language, toast } = useApp();
  const L = (text: string) => localizeClubifyPhrase(text, language);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Extract<UserRole, 'user' | 'club_owner' | 'bar_owner' | 'event_manager' | 'promoter'>>('user');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const strength =
    password.length === 0
      ? 0
      : password.length < 8
        ? 1
        : password.length >= 11 && /[A-Z0-9!@#$%^&*]/.test(password)
          ? 3
          : 2;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      toast(L('Passwörter stimmen nicht überein.'), 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser; token: string }>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role, language }),
      });
      setStoredToken(res.token);
      setUser(res.user);
      hapticNotification('success');
      navigate(res.user.role === 'user' ? '/' : getRoleDashboardPath(res.user.role));
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-4 sm:py-10">
      <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <ClubifyLogo size="md" animated={false} />
          <div className="grid grid-cols-2 w-full p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/6 dark:border-white/[0.07]">
            <Link
              to="/login"
              className="py-2 rounded-xl text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white text-xs font-bold text-center transition-colors"
            >
              {t.nav.login}
            </Link>
            <span className="py-2 rounded-xl bg-violet-600 text-white text-xs font-bold text-center">
              {t.nav.register}
            </span>
          </div>
          <p className="text-sm text-zinc-500">{t.auth.createAccount}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.name}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.email}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.role}</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#141422] border border-black/10 dark:border-white/10 text-sm"
            >
              <option value="user">{t.auth.roleUser}</option>
              <option value="club_owner">{L('Club Owner')}</option>
              <option value="bar_owner">{L('Bar Owner')}</option>
              <option value="event_manager">{L('Event Manager')}</option>
              <option value="promoter">{t.auth.rolePromoter}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.password}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    strength === 1
                      ? 'w-1/3 bg-rose-500'
                      : strength === 2
                        ? 'w-2/3 bg-amber-400'
                        : strength === 3
                          ? 'w-full bg-emerald-500'
                          : 'w-0'
                  }`}
                />
              </div>
              <span className="text-[11px] font-bold text-zinc-500">
                {strength === 1 ? t.auth.weak : strength === 2 ? t.auth.medium : strength === 3 ? t.auth.strong : ''}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-zinc-500 mb-1.5">{t.auth.confirmPassword}</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-bold shadow-lg shadow-violet-600/25 transition-colors cursor-pointer"
          >
            {loading ? t.common.loading : t.nav.register}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-500">
          {t.auth.hasAccount}{' '}
          <Link to="/login" className="text-violet-500 font-bold hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
