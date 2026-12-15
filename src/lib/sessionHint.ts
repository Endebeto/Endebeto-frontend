/**
 * F-M2: the only auth data kept in localStorage.
 *
 * The full `/users/me` record (national ID, address, phone, payout details,
 * signed KYC URLs) lives in React state only. Storage keeps a small hint that
 * says "this browser probably has a session cookie", so AuthProvider knows to
 * probe `/users/me` on load and other tabs can follow login and logout.
 */
export const SESSION_HINT_KEY = "endebeto:session";

/** Pre-F-M2 key that held the whole user record. Removed on first read. */
export const LEGACY_USER_KEY = "user";

export interface SessionHint {
  _id: string;
  role: string;
  hostStatus?: string;
}

function toHint(value: unknown): SessionHint | null {
  if (!value || typeof value !== "object") return null;
  const { _id, role, hostStatus } = value as Record<string, unknown>;
  if (typeof _id !== "string" || typeof role !== "string") return null;
  return typeof hostStatus === "string" ? { _id, role, hostStatus } : { _id, role };
}

/** Parse a raw stored value (also used for `storage` events from other tabs). */
export function parseSessionHint(raw: string | null): SessionHint | null {
  if (!raw) return null;
  try {
    return toHint(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Read the hint. A full record left under the legacy key is cut down to the
 * hint and the legacy key is deleted.
 */
export function readSessionHint(): SessionHint | null {
  try {
    const legacy = localStorage.getItem(LEGACY_USER_KEY);
    if (legacy !== null) {
      localStorage.removeItem(LEGACY_USER_KEY);
      const migrated = parseSessionHint(legacy);
      if (migrated) localStorage.setItem(SESSION_HINT_KEY, JSON.stringify(migrated));
    }
    return parseSessionHint(localStorage.getItem(SESSION_HINT_KEY));
  } catch {
    return null; // private mode / storage disabled
  }
}

export function writeSessionHint(user: unknown): void {
  const hint = toHint(user);
  try {
    if (hint) localStorage.setItem(SESSION_HINT_KEY, JSON.stringify(hint));
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    /* storage unavailable: the session still works for this tab */
  }
}

export function clearSessionHint(): void {
  try {
    localStorage.removeItem(SESSION_HINT_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
  } catch {
    /* storage unavailable */
  }
}
