import type { BookingDTO } from '@clubify/shared';
import { isNativePlatform } from './native';

const TOKEN_KEY = 'clubify_auth_token';
const OFFLINE_TICKETS_KEY = 'clubify_offline_tickets';
const REF_KEY = 'clubify_referral_code';

export function getApiBase(): string {
  if (isNativePlatform()) {
    return (import.meta.env.VITE_API_URL || 'http://localhost:3010').replace(/\/$/, '');
  }
  return (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function captureReferralFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');
  if (ref && ref.trim().length >= 3) {
    localStorage.setItem(REF_KEY, ref.trim().toUpperCase());
  }
}

export function getStoredReferral(): string | null {
  return localStorage.getItem(REF_KEY);
}

export function saveOfflineTickets(tickets: BookingDTO[]) {
  try {
    localStorage.setItem(OFFLINE_TICKETS_KEY, JSON.stringify(tickets));
  } catch {
    // ignore storage quota
  }
}

export function loadOfflineTickets(): BookingDTO[] {
  try {
    const raw = localStorage.getItem(OFFLINE_TICKETS_KEY);
    return raw ? (JSON.parse(raw) as BookingDTO[]) : [];
  } catch {
    return [];
  }
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const base = getApiBase();
  const token = getStoredToken();
  const headers = new Headers(init.headers);

  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || data.message || `Request failed (${res.status})`, res.status, data);
  }
  return data as T;
}
