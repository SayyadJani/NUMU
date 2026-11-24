import type { User } from '@numu/types';

export const WEB_SESSION_STORAGE_KEY = 'numu_web_auth_session';
export const WEB_REMEMBER_EMAIL_KEY = 'numu_web_remember_email';

export interface StoredWebSession {
  accessToken: string;
  refreshToken?: string | undefined;
  user: User;
  updatedAt: string;
}

export function getStoredWebSession(): StoredWebSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WEB_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredWebSession;
    if (!parsed || !parsed.accessToken || !parsed.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredWebSession(session: {
  accessToken?: string | undefined;
  refreshToken?: string | undefined;
  user: User;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getStoredWebSession();
    const accessToken = session.accessToken || existing?.accessToken || '';
    const refreshToken = session.refreshToken || existing?.refreshToken;
    if (!accessToken) return;
    const payload: StoredWebSession = {
      accessToken,
      ...(refreshToken ? { refreshToken } : {}),
      user: session.user,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(WEB_SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredWebSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(WEB_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getRememberedEmail(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(WEB_REMEMBER_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function setRememberedEmail(email: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (email && email.trim()) {
      window.localStorage.setItem(WEB_REMEMBER_EMAIL_KEY, email.trim());
    } else {
      window.localStorage.removeItem(WEB_REMEMBER_EMAIL_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

