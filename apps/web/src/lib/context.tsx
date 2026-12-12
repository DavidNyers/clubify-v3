import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  DICTIONARIES,
  LANGUAGE_META,
  detectLanguage,
  type AuthUser,
  type Language,
  type Theme,
  type Translations,
} from '@clubify/shared';
import { apiFetch, setStoredToken, captureReferralFromUrl } from './api';
import { syncNativeStatusBar } from './native';

export const CITY_COORDS: Record<string, { lat: number; lng: number; zoom: number }> = {
  Wien: { lat: 48.2082, lng: 16.3738, zoom: 12.2 },
  Graz: { lat: 47.0707, lng: 15.4395, zoom: 12.5 },
  Salzburg: { lat: 47.8095, lng: 13.055, zoom: 12.5 },
  Linz: { lat: 48.3069, lng: 14.2858, zoom: 12.5 },
  Innsbruck: { lat: 47.2692, lng: 11.4041, zoom: 12.5 },
  Klagenfurt: { lat: 46.6247, lng: 14.305, zoom: 12.5 },
  München: { lat: 48.1351, lng: 11.582, zoom: 12 },
  Zürich: { lat: 47.3769, lng: 8.5417, zoom: 12.3 },
};

export const KNOWN_CITIES = Object.keys(CITY_COORDS);
const CITY_STORAGE_KEY = 'clubify_selected_city';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity(lat: number, lng: number): string {
  let best = 'Wien';
  let bestDist = Infinity;
  for (const [name, coords] of Object.entries(CITY_COORDS)) {
    const d = haversineKm(lat, lng, coords.lat, coords.lng);
    if (d < bestDist) {
      bestDist = d;
      best = name;
    }
  }
  return best;
}

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  setUser: (u: AuthUser | null) => void;
  refreshMe: () => Promise<void>;
  logout: () => Promise<void>;
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  language: Language;
  setLanguage: (l: Language) => void;
  t: Translations;
  locale: string;
  toast: (message: string, tone?: ToastItem['tone']) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  userCoords: { lat: number; lng: number; isGps: boolean } | null;
  locating: boolean;
  detectNearMe: (onResolved?: (city: string) => void) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('clubify_theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('clubify_lang') as Language | null;
    if (saved && saved in DICTIONARIES) return saved;
    return detectLanguage(navigator.language);
  });

  const [selectedCity, setSelectedCityState] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(CITY_STORAGE_KEY);
      if (saved !== null) return saved;
    } catch {
      /* ignore */
    }
    return 'Wien';
  });

  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number; isGps: boolean } | null>(null);
  const [locating, setLocating] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const setSelectedCity = useCallback((nextCity: string) => {
    setSelectedCityState(nextCity);
    try {
      localStorage.setItem(CITY_STORAGE_KEY, nextCity);
    } catch {
      /* ignore */
    }
  }, []);

  const toast = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const detectNearMe = useCallback(
    (onResolved?: (city: string) => void) => {
      const dict = DICTIONARIES[language];
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        toast(dict.homeExp.discover.locationFallback, 'info');
        onResolved?.(selectedCity || 'Wien');
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const nearest = findNearestCity(latitude, longitude);
          setUserCoords({ lat: latitude, lng: longitude, isGps: true });
          setSelectedCity(nearest);
          setLocating(false);
          toast(`${dict.homeExp.discover.yourLocation}: ${nearest}`, 'success');
          onResolved?.(nearest);
        },
        () => {
          const fallbackCity = selectedCity || 'Wien';
          const coords = CITY_COORDS[fallbackCity] || CITY_COORDS.Wien;
          setUserCoords({ lat: coords.lat, lng: coords.lng, isGps: false });
          if (!selectedCity) setSelectedCity(fallbackCity);
          setLocating(false);
          toast(dict.homeExp.discover.locationFallback, 'info');
          onResolved?.(fallbackCity);
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 60_000 }
      );
    },
    [language, selectedCity, setSelectedCity, toast]
  );

  // Silent geolocation auto-sync when browser permission is already granted
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    const perms = (navigator as any).permissions;
    if (!perms?.query) return;
    perms
      .query({ name: 'geolocation' })
      .then((res: any) => {
        if (res.state === 'granted') {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const { latitude, longitude } = pos.coords;
              setUserCoords({ lat: latitude, lng: longitude, isGps: true });
              const saved = localStorage.getItem(CITY_STORAGE_KEY);
              if (saved === null) {
                setSelectedCity(findNearestCity(latitude, longitude));
              }
            },
            () => {},
            { maximumAge: 300_000, timeout: 4000 }
          );
        }
      })
      .catch(() => {});
  }, [setSelectedCity]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('clubify_theme', theme);
    syncNativeStatusBar(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem('clubify_lang', language);
  }, [language]);

  const setTheme = useCallback(
    (next: Theme) => {
      setThemeState(next);
      if (user) {
        apiFetch('/api/v1/settings/theme', {
          method: 'PATCH',
          body: JSON.stringify({ theme: next }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const setLanguage = useCallback(
    (next: Language) => {
      setLanguageState(next);
      if (user) {
        apiFetch('/api/v1/settings/language', {
          method: 'PATCH',
          body: JSON.stringify({ language: next }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const setUser = useCallback((u: AuthUser | null) => {
    setUserState(u);
    if (u) {
      if (u.theme === 'dark' || u.theme === 'light') setThemeState(u.theme);
      if (u.language in DICTIONARIES) setLanguageState(u.language);
    }
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: AuthUser | null }>('/api/v1/auth/me');
      setUser(res.user);
    } catch {
      setUserState(null);
    } finally {
      setAuthLoading(false);
    }
  }, [setUser]);

  const logout = useCallback(async () => {
    await apiFetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => {});
    setStoredToken(null);
    setUserState(null);
  }, []);

  useEffect(() => {
    captureReferralFromUrl();
    refreshMe();
  }, [refreshMe]);

  // Live activity heartbeat for Admin Live Monitor
  useEffect(() => {
    if (!user) return;
    const ping = () => {
      apiFetch('/api/v1/public/ping-location', {
        method: 'POST',
        body: JSON.stringify({}),
      }).catch(() => {});
    };
    ping();
    const timer = setInterval(ping, 60_000);
    return () => clearInterval(timer);
  }, [user?.id]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        setUser,
        refreshMe,
        logout,
        theme,
        setTheme,
        toggleTheme,
        language,
        setLanguage,
        t: DICTIONARIES[language],
        locale: LANGUAGE_META[language].locale,
        toast,
        selectedCity,
        setSelectedCity,
        userCoords,
        locating,
        detectNearMe,
        globalSearch,
        setGlobalSearch,
      }}
    >
      {children}
      {/* Floating Toast Stack */}
      <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto z-[100] flex flex-col gap-2 pointer-events-none max-w-sm sm:w-80">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl text-sm font-semibold shadow-2xl backdrop-blur-xl border transition-all ${
              item.tone === 'success'
                ? 'bg-emerald-500/95 text-white border-emerald-300/30'
                : item.tone === 'error'
                  ? 'bg-rose-600/95 text-white border-rose-300/30'
                  : 'bg-zinc-900/95 text-white border-white/15'
            }`}
          >
            {item.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
