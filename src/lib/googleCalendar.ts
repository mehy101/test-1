import type { ReminderMode, SyllabusEvent } from '@/types';

const SCOPES = 'https://www.googleapis.com/auth/calendar.events';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest';

const TOKEN_KEY = 's2c-google-access-token';
const EXPIRY_KEY = 's2c-google-token-expiry';

let tokenClient: any = null;
let gapiReady = false;
let accessToken: string | null = null;
let tokenExpiry: number = 0;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

export function getClientId(): string {
  return localStorage.getItem('s2c-google-client-id') || (import.meta.env.VITE_GOOGLE_CLIENT_ID as string) || '';
}

export function setGoogleClientId(clientId: string): void {
  localStorage.setItem('s2c-google-client-id', clientId);
  gapiReady = false;
  tokenClient = null;
  accessToken = null;
  tokenExpiry = 0;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
}

export function isGoogleConfigured(): boolean {
  return Boolean(getClientId());
}

/** True if a Client ID is baked into the environment — no manual setup needed. */
export function hasEnvClientId(): boolean {
  return Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID as string);
}

/** Restore token from LocalStorage on startup. Returns true if a valid unexpired token was found. */
export function restoreToken(): boolean {
  const stored = localStorage.getItem(TOKEN_KEY);
  const expiryStr = localStorage.getItem(EXPIRY_KEY);
  if (!stored || !expiryStr) return false;
  const expiry = parseInt(expiryStr, 10);
  if (isNaN(expiry) || Date.now() >= expiry) {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRY_KEY);
    accessToken = null;
    tokenExpiry = 0;
    return false;
  }
  accessToken = stored;
  tokenExpiry = expiry;
  return true;
}

function saveToken(token: string, expiresIn: number): void {
  accessToken = token;
  // expiresIn is in seconds; subtract 60s safety margin
  tokenExpiry = Date.now() + (expiresIn - 60) * 1000;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(EXPIRY_KEY, String(tokenExpiry));
}

function clearToken(): void {
  accessToken = null;
  tokenExpiry = 0;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(EXPIRY_KEY);
}

export async function initGoogle(): Promise<void> {
  if (gapiReady) return;
  const clientId = getClientId();
  if (!clientId) {
    throw new Error('Google Client ID is not configured.');
  }

  await loadScript('https://apis.google.com/js/api.js');
  await loadScript('https://accounts.google.com/gsi/client');

  await new Promise<void>((resolve, reject) => {
    (window as any).gapi.load('client', async () => {
      try {
        await (window as any).gapi.client.init({
          apiKey: '',
          discoveryDocs: [DISCOVERY_DOC],
        });
        gapiReady = true;
        resolve();
      } catch (e) {
        reject(e);
      }
    });
  });

  tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: SCOPES,
    callback: () => {},
  });
}

export function isSignedIn(): boolean {
  return accessToken !== null && Date.now() < tokenExpiry;
}

/**
 * Request an access token via the Google OAuth popup.
 * Handles popup cancellation / close gracefully — rejects with a
 * user-friendly error so the caller can reset loading state.
 */
export function signIn(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!tokenClient) return reject(new Error('Google not initialized.'));
    let settled = false;

    tokenClient.callback = (resp: any) => {
      if (settled) return;
      settled = true;
      if (resp.error) {
        reject(new Error(resp.error_description || resp.error || 'Sign-in was cancelled.'));
        return;
      }
      saveToken(resp.access_token, resp.expires_in ?? 3600);
      resolve();
    };

    // Google's token client doesn't emit a close event, but if the popup
    // is closed without completing, the callback simply never fires.
    // We set a timeout to detect this and reject so the UI can reset.
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Sign-in popup was closed before completing.'));
      }
    }, 120000); // 2 min — generous window for user interaction

    try {
      tokenClient.requestAccessToken({ prompt: 'consent' });
    } catch (e) {
      clearTimeout(timeout);
      if (!settled) {
        settled = true;
        reject(e);
      }
    }
  });
}

/** Ensure we have a valid token; if expired or missing, trigger sign-in. */
export async function ensureToken(): Promise<void> {
  if (!gapiReady) await initGoogle();
  if (isSignedIn()) return;
  // Try restoring from storage first
  if (restoreToken()) return;
  // Token missing or expired — trigger popup
  await signIn();
}

export function signOut(): void {
  if (accessToken && (window as any).google?.accounts?.oauth2) {
    try {
      (window as any).google.accounts.oauth2.revoke(accessToken, () => {});
    } catch {}
  }
  clearToken();
}

/**
 * Convert an event ISO string to strict ISO-8601 with timezone offset.
 * Input format: "YYYY-MM-DDTHH:MM:SS" (local, no offset).
 * Output: "YYYY-MM-DDTHH:MM:SS" (Google accepts local dateTime without offset).
 */
function toGCalDate(iso: string): string {
  // If it's already a date-only string (e.g. "2026-08-13"), return as-is
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return iso;
  }

  // Convert to Date and return standard ISO string with 'Z' suffix (e.g., "2026-08-13T10:00:00.000Z")
  const date = new Date(iso);
  if (!isNaN(date.getTime())) {
    return date.toISOString();
  }

  return iso;
}

export async function syncToGoogleCalendar(events: SyllabusEvent[], reminderMode: ReminderMode = 'off'): Promise<{ synced: number; failed: number }> {
  // Verify a valid token exists; refresh if expired
  await ensureToken();

  let synced = 0;
  let failed = 0;

  const reminders = buildReminders(reminderMode);
  const userTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  for (const ev of events) {
    const body: any = {
      summary: ev.title,
      description: `${ev.type}\n\n${ev.description}`.trim(),
      start: {
        dateTime: toGCalDate(ev.startDate),
        timeZone: userTimeZone,
      },
      end: {
        dateTime: toGCalDate(ev.endDate),
        timeZone: userTimeZone,
      },
      reminders,
    };
    try {
      await (window as any).gapi.client.calendar.events.insert({
        calendarId: 'primary',
        resource: body,
      });
      synced++;
    } catch (e) {
      console.error('Google Calendar sync error for event:', ev.title, e);
      failed++;
    }
  }
  return { synced, failed };
}

function buildReminders(mode: ReminderMode): { useDefault: boolean; overrides: { method: string; minutes: number }[] } {
  if (mode === 'off') {
    return { useDefault: false, overrides: [] };
  }
  const minutes = parseInt(mode, 10);
  return { useDefault: false, overrides: [{ method: 'popup', minutes }] };
}

export function pad(n: number): string {
  return String(n).padStart(2, '0');
}
