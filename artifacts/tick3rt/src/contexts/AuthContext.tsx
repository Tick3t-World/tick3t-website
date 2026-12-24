import React, { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { setAuthTokenGetter } from "@workspace/api-client-react";

export type AppRole = "user" | "organizer" | "admin";

interface ProfileShape {
  id: string;
  name: string;
  email: string;
  profilePicture: string;
  isOrganizer: boolean;
  isAdmin: boolean;
  role: AppRole;
  isVerified: boolean;
}

interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
  role: AppRole;
  businessName?: string;
}

interface AuthContextProps {
  user: ProfileShape | null;
  session: { user: ProfileShape } | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOrganizer: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string, role?: AppRole) => Promise<{ error: string | null }>;
  signUp: (input: SignUpInput) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signInWithOAuth: (provider: "google" | "apple") => Promise<{ error: string | null }>;
  exchangeOAuthCode: (code: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => void;
  upgradeToOrganizer: (businessName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);
const STORAGE_KEY = "tick3t.mock-auth.user";
const SESSION_EVENT = "tick3t.session.changed";
function notifySessionChange() { try { localStorage.setItem(SESSION_EVENT, crypto.randomUUID()); } catch { /* storage unavailable */ } }

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong";

export const useAuth = (): AuthContextProps => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};

type ServerUser = { id: string; email: string; role?: { role?: string }; profile?: { displayName?: string; avatarUrl?: string }; emailVerifiedAt?: string | null };
type Tokens = { accessToken: string };
let sessionEpoch = 0;
// Serialize cookie-mutating requests across tabs where Web Locks is available.
async function withSessionLock<T>(action: () => Promise<T>): Promise<T> {
  return await typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request("tick3t-browser-session", action)
    : action();
}
let tokens: Tokens | null = null;
let refreshInFlight: Promise<Tokens> | null = null;
function refreshSession(): Promise<Tokens> {
  if (refreshInFlight) return refreshInFlight;
  const epoch = sessionEpoch;
  refreshInFlight = withSessionLock(() => api<Tokens>("/auth/web/refresh", {}))
    .then(next => {
      if (sessionEpoch !== epoch) throw new Error("Session changed");
      tokens = next;
      return next;
    })
    .finally(() => { refreshInFlight = null; });
  return refreshInFlight;
}
async function getAccessToken(): Promise<string | null> {
  if (!tokens) return null;
  try {
    const part = tokens.accessToken.split(".")[1];
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now() + 60000) {
      return (await refreshSession()).accessToken;
    }
    return tokens.accessToken;
  } catch {
    return null;
  }
}
setAuthTokenGetter(getAccessToken);
function mapUser(u: ServerUser): ProfileShape {
  const role = u.role?.role === "admin" ? "admin" : u.role?.role === "organizer" ? "organizer" : "user";
  return { id: u.id, email: u.email, name: u.profile?.displayName || u.email, profilePicture: u.profile?.avatarUrl || "", role, isOrganizer: role !== "user", isAdmin: role === "admin", isVerified: !!u.emailVerifiedAt };
}
export async function api<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const accessToken = !path.startsWith("/auth/") || path === "/auth/resend-verification" ? await getAccessToken() : null;
  const res = await fetch("/api" + path, { credentials: "same-origin", cache: "no-store", method, headers: { ...(body === undefined ? {} : {"Content-Type":"application/json"}), ...(accessToken ? {Authorization: "Bearer " + accessToken} : {}) }, ...(body === undefined ? {} : {body: JSON.stringify(body)}) });
  if (!res.ok) { const err = await res.json().catch(() => ({})); throw Object.assign(new Error(err.error || "Request failed"), { status: res.status, data: err }); }
  if (res.status === 204) return undefined as T;
  return res.json();
}
export async function uploadArtwork<T>(path: string, file: File): Promise<T> {
  const accessToken = await getAccessToken();
  if (!accessToken) throw new Error("Authentication required");
  const body = new FormData(); body.append("file", file);
  const res = await fetch("/api" + path, {method:"POST",credentials:"same-origin",cache:"no-store",headers:{Authorization:"Bearer "+accessToken},body});
  if (!res.ok) throw new Error("Artwork upload failed");
  return res.json();
}
export const merchantArtworkUpload = uploadArtwork;
export async function merchantDraftPatch<T>(path:string,body:unknown):Promise<T>{
  const accessToken=await getAccessToken();
  if(!accessToken)throw new Error("Authentication required");
  const res=await fetch("/api"+path,{method:"PATCH",credentials:"same-origin",cache:"no-store",headers:{Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!res.ok)throw new Error("Draft update failed");
  return res.json();
}
export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<ProfileShape | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.removeItem(STORAGE_KEY);
    let active = true;
    const epoch = sessionEpoch;
    refreshSession().then(() => api<ServerUser>("/users/me")).then(profile => { if (active && epoch === sessionEpoch) setUser(mapUser(profile)); }).catch(() => { if (active && epoch === sessionEpoch) { tokens = null; setUser(null); } }).finally(() => { if (active) setIsLoading(false); });
    const onSessionChange = (event: StorageEvent) => {
      if (event.key !== SESSION_EVENT) return;
      sessionEpoch++;
      tokens = null;
      setUser(null);
      // Require an explicit reload to restore the new cookie-backed identity.
    };
    window.addEventListener("storage", onSessionChange);
    return () => { active = false; window.removeEventListener("storage", onSessionChange); };
  }, []);

  const persist = (p: ProfileShape | null) => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(p);
  };

  const signIn: AuthContextProps["signIn"] = async (email, password, role) => {
    if (!email || !password) return { error: "Email and password are required" };
    try {
      const result = await withSessionLock(() => api<Tokens & {user: ServerUser}>("/auth/web/login", {email, password}));
      sessionEpoch++;
      tokens = {accessToken: result.accessToken};
      persist(mapUser(result.user));
      notifySessionChange();
      return { error: null };
    } catch (error) {
      return { error: errorMessage(error) };
    }
  };

  const signUp: AuthContextProps["signUp"] = async ({ email, password, displayName, role, businessName }) => {
    if (!email || !password) return { error: "Email and password are required", needsConfirmation: false };
    if (role === "admin") {
      return { error: "Admin accounts cannot be created here", needsConfirmation: false };
    }
    try {
      const result = await withSessionLock(() => api<Tokens & {user: ServerUser}>("/auth/web/register", {email, password, displayName, role, businessName}));
      sessionEpoch++;
      tokens = {accessToken: result.accessToken};
      persist(mapUser(result.user));
      notifySessionChange();
      return { error: null, needsConfirmation: false };
    } catch (error) {
      return { error: errorMessage(error), needsConfirmation: false };
    }
  };

  const signInWithOAuth: AuthContextProps["signInWithOAuth"] = async (provider) => {
    if (provider === "google") {
      window.location.assign("/api/auth/web/google");
      return { error: null };
    }
    return { error: `${provider} sign-in is not available yet` };
  };

  const exchangeOAuthCode = async (code: string) => {
    if (refreshInFlight) await refreshInFlight.catch(() => {});
    const result = await withSessionLock(() => api<Tokens>("/auth/web/exchange", { code }));
    sessionEpoch++;
    tokens = result;
    persist(mapUser(await api<ServerUser>("/users/me")));
    notifySessionChange();
  };

  const requestPasswordReset = async (email: string) => { try { await api("/auth/forgot-password", {email}); return {error: null}; } catch (error) { return {error: errorMessage(error)}; } };

  const signOut = async () => {
    try {
      sessionEpoch++;
      if (refreshInFlight) await refreshInFlight.catch(() => {});
      await withSessionLock(() => api("/auth/web/logout", {}));
      notifySessionChange();
    } catch (error) { throw new Error("Could not revoke session. Please retry sign out."); } finally {
      tokens = null;
      persist(null);
    }
    navigate("/auth");
  };

  const login = async (email: string, password: string) => {
    const { error } = await signIn(email, password);
    return !error;
  };
  const register = async (email: string, password: string, name: string) => {
    const { error } = await signUp({ email, password, displayName: name, role: "user" });
    return !error;
  };

  const upgradeToOrganizer = async (businessName: string) => {
    if (!user || !tokens) throw new Error("Sign in first");
    await api("/organizers/apply", { businessName: businessName.trim() });
    await refreshSession();
    persist(mapUser(await api<ServerUser>("/users/me")));
  };

  const value = useMemo<AuthContextProps>(() => ({
    user,
    session: user ? { user } : null,
    isLoading,
    isAuthenticated: !!user,
    isOrganizer: !!user?.isOrganizer,
    isAdmin: !!user?.isAdmin,
    signIn,
    signUp,
    signInWithOAuth,
    exchangeOAuthCode,
    requestPasswordReset,
    signOut,
    login,
    register,
    logout: signOut,
    upgradeToOrganizer,
  }), [user, isLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
