/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { authService, type User } from "@/services/auth.service";
import { queryClient } from "@/lib/query-client";
import {
  SESSION_HINT_KEY,
  LEGACY_USER_KEY,
  clearSessionHint,
  parseSessionHint,
  readSessionHint,
  writeSessionHint,
} from "@/lib/sessionHint";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    name: string,
    email: string,
    password: string,
    passwordConfirm: string,
  ) => Promise<void>;
  /**
   * Ends the session on the server, then locally. Resolves `true` once signed
   * out. Resolves `false` (and keeps the session) if the server could not be
   * reached; the user is offered a "sign out on this device" fallback.
   * `force` clears local state even when the request fails.
   */
  logout: (options?: { force?: boolean }) => Promise<boolean>;
  updateUser: (user: User) => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  // F-M2: the user record is held in memory only. localStorage keeps a small
  // hint ({_id, role, hostStatus}) that tells us whether to probe /users/me.
  // Reading it also migrates and deletes the legacy full-record key.
  const [initialHint] = useState(readSessionHint);
  const [user, setUser] = useState<User | null>(null);
  // §3.5: serverConfirmed tracks whether the server has validated the session.
  const [serverConfirmed, setServerConfirmed] = useState(false);
  // Only "loading" while we probe the server for a likely session — avoids hiding
  // Sign In for guests on the first paint.
  const [loading, setLoading] = useState(() => initialHint !== null);

  // Never let one account's cached private data (wallet, bookings, ...) leak
  // to the next: clear the cache whenever the signed-in user id changes.
  const lastUserIdRef = useRef<string | null>(initialHint?._id ?? null);
  useEffect(() => {
    const id = user?._id ?? null;
    if (id === null && loading) return; // still probing the stored session
    if (lastUserIdRef.current !== id) {
      queryClient.clear();
      lastUserIdRef.current = id;
    }
  }, [user?._id, loading]);

  const endLocalSession = useCallback(() => {
    clearSessionHint();
    queryClient.clear();
    setUser(null);
    setServerConfirmed(false);
  }, []);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const res = await authService.getMe();
      // /users/me uses handlerFactory.getOne → { data: { data: user } }
      const freshUser = res.data.data.data;
      setUser(freshUser);
      writeSessionHint(freshUser);
      setServerConfirmed(true);
      return freshUser;
    } catch {
      endLocalSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [endLocalSession]);

  // Only hit GET /users/me when we might have a session: with httpOnly cookies the
  // client cannot read them, but a guest has no session hint so we skip the probe
  // and avoid a 401 on every public page load. OAuthSuccess and other callers still
  // invoke `refreshUser()` explicitly (no hint yet, but cookie set).
  useEffect(() => {
    if (!initialHint) {
      setServerConfirmed(false);
      setLoading(false);
      return;
    }
    void refreshUser();
  }, [initialHint, refreshUser]);

  // Keep React auth state in sync when the API interceptor forces logout
  // (expired JWT, failed refresh, or inactive/suspended account 403).
  useEffect(() => {
    const onSessionEnded = () => {
      queryClient.clear();
      setUser(null);
      setServerConfirmed(false);
      setLoading(false);
    };
    window.addEventListener("auth:expired", onSessionEnded);
    return () => window.removeEventListener("auth:expired", onSessionEnded);
  }, []);

  // P2-20: follow login / logout / account switches made in other tabs.
  // `storage` only fires in the tabs that did NOT make the change.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LEGACY_USER_KEY) return;
      if (e.key !== SESSION_HINT_KEY && e.key !== null) return; // null = storage cleared
      const hint = parseSessionHint(e.newValue);
      if (!hint) {
        queryClient.clear();
        setUser(null);
        setServerConfirmed(false);
        return;
      }
      // Another tab signed in (or switched account): load the record from the
      // server. `loading` keeps protected routes on a spinner meanwhile.
      setLoading(true);
      void refreshUser();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    const { data } = res.data;
    writeSessionHint(data.user);
    setUser(data.user);
    setServerConfirmed(true);
  };

  const signup = async (
    name: string,
    email: string,
    password: string,
    passwordConfirm: string,
  ) => {
    // Backend returns 201 { status, message } — no token until email is verified.
    await authService.signup({ name, email, password, passwordConfirm });
  };

  const logout = async ({ force = false }: { force?: boolean } = {}): Promise<boolean> => {
    try {
      await authService.logout();
    } catch (err) {
      // 4xx: the server has no session for us any more, so we are signed out.
      // No response or 5xx: the auth cookies may still be valid. Keep the
      // session so a shared device isn't left signed in behind a logged-out UI.
      const status = isAxiosError(err) ? err.response?.status : undefined;
      const serverHasNoSession = status !== undefined && status >= 400 && status < 500;
      if (!force && !serverHasNoSession) {
        toast.error("Couldn't sign you out. Check your connection and try again.", {
          action: {
            label: "Sign out on this device",
            onClick: () => endLocalSession(),
          },
        });
        return false;
      }
    }
    endLocalSession();
    return true;
  };

  const updateUser = (updated: User) => {
    setUser(updated);
    writeSessionHint(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        // §3.5: Only true after the server has confirmed the session.
        isAuthenticated: !!user && serverConfirmed,
        loading,
        login,
        signup,
        logout,
        updateUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
