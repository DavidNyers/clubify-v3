import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  QrCode,
  Sparkles,
  Zap,
} from 'lucide-react';
import { localizeClubifyPhrase, type AuthUser } from '@clubify/shared';
import { apiFetch, getApiBase, setStoredToken } from '../lib/api';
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

function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
    </svg>
  );
}

export function AuthSplitShell({
  mode,
  children,
}: {
  mode: 'login' | 'register' | 'partner';
  children: React.ReactNode;
}) {
  const { t, language } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[600px] rounded-none sm:rounded-3xl overflow-hidden bg-transparent sm:bg-white sm:dark:bg-[#0D0D16] sm:border sm:border-black/10 sm:dark:border-white/[0.09] sm:shadow-2xl">
        {/* Left Atmospheric Brand Panel (Desktop Split-Screen) */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 bg-[#07070D] text-white overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80"
            alt="Clubify Nightlife"
            className="absolute inset-0 w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07070D] via-[#0A0817]/80 to-[#07070D]/60" />

          <div className="relative z-10">
            <ClubifyLogo size="md" forceLightText animated={false} />
          </div>

          <div className="relative z-10 space-y-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-200 text-[10px] font-bold uppercase tracking-widest">
                <Sparkles className="w-3 h-3" />
                {mode === 'partner' ? t.ui.apply.badge : 'Nightlife · Events · VIP'}
              </span>
              <h2 className="text-3xl font-bold font-display leading-tight">
                {mode === 'login'
                  ? t.auth.welcomeBack
                  : mode === 'partner'
                    ? t.ui.apply.title
                    : t.auth.createAccount}
              </h2>
            </div>

            <div className="space-y-3.5 text-xs text-zinc-300">
              {mode === 'partner' ? (
                <>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-violet-300">
                      <Building2 className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Club-, Bar- &amp; Event-Cockpit</div>
                      <div className="text-zinc-400">Tischplan, Ticketing, Live-Crowd &amp; Tür-Scanner.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-violet-300">
                      <QrCode className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Zentrale Zahlungsabwicklung</div>
                      <div className="text-zinc-400">Kein Stripe-KYC nötig — transparente Auszahlung über Clubify.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/25 flex items-center justify-center shrink-0 text-amber-300">
                      <Zap className="w-4 h-4 fill-current" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Freischaltung in 24h</div>
                      <div className="text-zinc-400">Persönliche Prüfung durch unser Partner-Team.</div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-violet-300">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Live-Karte &amp; Auslastung</div>
                      <div className="text-zinc-400">Echte Wartezeiten &amp; Stimmung in 8 Städten.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0 text-violet-300">
                      <QrCode className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Sofortige QR-Tickets &amp; VIP-Tische</div>
                      <div className="text-zinc-400">Direkt im Handy-Wallet — auch offline am Einlass.</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/25 flex items-center justify-center shrink-0 text-amber-300">
                      <Zap className="w-4 h-4 fill-current" />
                    </span>
                    <div>
                      <div className="font-semibold text-white">Clubify Alliance Pass</div>
                      <div className="text-zinc-400">Freier Eintritt &amp; Welcome-Drinks in 50+ Locations.</div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right Form Panel (Fullscreen App-Look on Mobile, Clean Split Right on Desktop) */}
        <div className="lg:col-span-7 px-2 py-4 sm:p-7 lg:p-9 flex flex-col justify-center">
          <div className="w-full max-w-md mx-auto space-y-5">
            {/* Mobile Brand Header */}
            <div className="flex flex-col items-center lg:items-start gap-3">
              <div className="lg:hidden">
                <ClubifyLogo size="md" animated={false} />
              </div>

              {/* Clean 2-Tab Switcher for Guests; Back Link when on Partner Application */}
              {mode === 'partner' ? (
                <div className="w-full flex items-center justify-between gap-2 pb-1">
                  <Link
                    to="/register"
                    className="text-xs font-semibold text-zinc-500 hover:text-violet-400 transition-colors"
                  >
                    ← {t.nav.register}
                  </Link>
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                    {L('Als Partner bewerben')}
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-2 w-full p-1 rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08]">
                  <Link
                    to="/login"
                    className={`py-2.5 rounded-xl text-xs font-bold text-center transition-all truncate px-2 ${
                      mode === 'login'
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    to="/register"
                    className={`py-2.5 rounded-xl text-xs font-bold text-center transition-all truncate px-2 ${
                      mode === 'register'
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white'
                    }`}
                  >
                    {t.nav.register}
                  </Link>
                </div>
              )}
            </div>

            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function SocialAuthButtons({ onNotice }: { onNotice: (msg: string) => void }) {
  const { language } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const { data: providers } = useQuery({
    queryKey: ['auth-providers'],
    queryFn: () => apiFetch<{ google: boolean; apple: boolean }>('/api/v1/auth/providers'),
    staleTime: 5 * 60_000,
  });

  const handleGoogle = () => {
    hapticTap('light');
    if (providers?.google) {
      window.location.href = `${getApiBase()}/api/v1/auth/google`;
      return;
    }
    onNotice('Google Login wird aktiv, sobald GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in Vercel hinterlegt sind.');
  };

  const handleApple = () => {
    hapticTap('light');
    if (providers?.apple) {
      window.location.href = `${getApiBase()}/api/v1/auth/apple`;
      return;
    }
    onNotice('Apple Login wird aktiv, sobald dein Apple Developer Service ID (APPLE_CLIENT_ID) hinterlegt ist.');
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleGoogle}
          className="h-11 px-4 rounded-2xl bg-white dark:bg-white/[0.06] hover:bg-zinc-50 dark:hover:bg-white/[0.11] border border-black/10 dark:border-white/[0.12] text-xs font-semibold text-zinc-900 dark:text-white inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <GoogleIcon />
          <span>{L('Weiter mit Google')}</span>
        </button>

        <button
          type="button"
          onClick={handleApple}
          className="h-11 px-4 rounded-2xl bg-zinc-950 dark:bg-white hover:opacity-90 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center justify-center gap-2.5 transition-opacity cursor-pointer"
        >
          <AppleIcon />
          <span>{L('Weiter mit Apple')}</span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-black/8 dark:bg-white/[0.08]" />
        <span className="text-[11px] font-medium text-zinc-500">{L('oder mit E-Mail')}</span>
        <div className="flex-1 h-px bg-black/8 dark:bg-white/[0.08]" />
      </div>
    </div>
  );
}

export function LoginPage() {
  const { setUser, t, language, toast } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [oauthNotice, setOauthNotice] = useState<string | null>(() =>
    searchParams.get('oauth') ? 'Social Login ist aktuell noch nicht am Server konfiguriert.' : null
  );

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

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      hapticNotification('success');
      toast(res.message, 'success');
      setForgotMode(false);
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell mode="login">
      {forgotMode ? (
        <form onSubmit={handleForgot} className="space-y-4">
          <div className="space-y-1">
            <h1 className="text-xl font-bold font-display">{L('Passwort vergessen?')}</h1>
            <p className="text-xs text-zinc-500">
              Gib deine E-Mail-Adresse ein — wir senden dir einen Link zum Zurücksetzen.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              {t.auth.email}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              placeholder="name@beispiel.at"
              className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {L('Reset-Link senden')}
          </button>

          <button
            type="button"
            onClick={() => setForgotMode(false)}
            className="w-full text-center text-xs font-semibold text-zinc-500 hover:text-violet-400 cursor-pointer"
          >
            ← {L('Zurück zum Login')}
          </button>
        </form>
      ) : (
        <>
          <SocialAuthButtons onNotice={setOauthNotice} />

          {oauthNotice && (
            <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-600 dark:text-amber-200 leading-relaxed">
              {oauthNotice}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              doLogin(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                {t.auth.email}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="name@beispiel.at"
                className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  {t.auth.password}
                </label>
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-[11px] font-semibold text-violet-500 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  {L('Passwort vergessen?')}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-12 pl-4 pr-11 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Passwort anzeigen"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer select-none">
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
              className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? t.common.loading : t.nav.login}
            </button>
          </form>

          {/* Collapsible Demo Accounts (clean for real guests, 1-tap for testing!) */}
          <div className="pt-2 border-t border-black/8 dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => setDemoOpen((v) => !v)}
              className="w-full py-1.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-zinc-500 hover:text-violet-400 cursor-pointer transition-colors"
            >
              <span>{L('Demo-Zugänge')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${demoOpen ? 'rotate-180' : ''}`} />
            </button>

            {demoOpen && (
              <div className="mt-2.5 flex flex-wrap gap-1.5 justify-center">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      hapticTap('light');
                      doLogin(acc.email, 'password');
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AuthSplitShell>
  );
}

export function RegisterPage() {
  const { setUser, t, language, toast } = useApp();
  const L = (text: string) => localizeClubifyPhrase(text, language);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);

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
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUser; token: string }>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role: 'user', language }),
      });
      setStoredToken(res.token);
      setUser(res.user);
      hapticNotification('success');
      navigate('/');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthSplitShell mode="register">
      <SocialAuthButtons onNotice={setOauthNotice} />

      {oauthNotice && (
        <div className="p-3 rounded-xl bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-600 dark:text-amber-200 leading-relaxed">
          {oauthNotice}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            {t.auth.name}
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            placeholder="Alex Muster"
            className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            {t.auth.email}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="name@beispiel.at"
            className="w-full h-12 px-4 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            {t.auth.password}
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              placeholder="Min. 8 Zeichen"
              className="w-full h-12 pl-4 pr-11 rounded-2xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/12 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label="Passwort anzeigen"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {password.length > 0 && (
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
              <span className="text-[11px] font-semibold text-zinc-500">
                {strength === 1 ? t.auth.weak : strength === 2 ? t.auth.medium : strength === 3 ? t.auth.strong : ''}
              </span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-lg shadow-violet-600/25 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? t.common.loading : t.nav.register}
        </button>
      </form>

      {/* Partner Application Link (Partners apply & get approved, not self-registered!) */}
      <div className="pt-2 border-t border-black/8 dark:border-white/[0.07] text-center">
        <Link
          to="/apply"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-violet-400 transition-colors"
        >
          <Building2 className="w-3.5 h-3.5 text-violet-400" />
          <span>{L('Als Partner bewerben')} →</span>
        </Link>
      </div>
    </AuthSplitShell>
  );
}
