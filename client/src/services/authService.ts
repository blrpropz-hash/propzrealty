import axios from "axios";
import { getApiV1Url } from "@/lib/apiBase";
import { apiClient, clearAuthSessionLocalOnly } from "@/lib/apiClient";

/** Password/register/login must not attach a stale Bearer token from a previous session. */
const postAuth = <T>(path: string, body: unknown) =>
  axios.post<T>(`${getApiV1Url().replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`, body, {
    headers: { "Content-Type": "application/json" },
    withCredentials: true,
  });

const toAuthHttpError = (err: unknown): Error => {
  if (axios.isAxiosError(err) && err.response?.data) {
    const d = err.response.data as { message?: string; errors?: string[] };
    if (typeof d.message === "string" && d.message.trim()) {
      return new Error(d.message);
    }
    if (Array.isArray(d.errors) && d.errors.length) {
      return new Error(d.errors.join("; "));
    }
  }
  if (err instanceof Error) return err;
  return new Error("Request failed");
};

const AUTH_CHANGE_EVENT = "auth-changed";
const ACTIVITY_SESSION_KEY = "activitySessionId";
const HEARTBEAT_INTERVAL_MS = 30_000;
let heartbeatTimer: number | null = null;

export interface AuthUser {
  _id: string;
  name: string;
  username?: string;
  phone: string;
  email: string;
  role: "user" | "admin" | "agent" | "developer";
  adminMfaEnabled?: boolean;
  createdAt?: string;
}

export type AuthSessionInfo = {
  user: AuthUser;
  session?: { mfaVerified?: boolean };
};

const ADMIN_MFA_TICKET_KEY = "adminMfaTicket";

const notifyAuthChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
};

export const getAuthChangeEventName = () => AUTH_CHANGE_EVENT;

/** @deprecated Session JWT is HttpOnly; do not use for auth checks. */
export const getAuthToken = () => localStorage.getItem("token");

export const getOrCreateActivitySessionId = () => {
  let id = localStorage.getItem(ACTIVITY_SESSION_KEY);
  if (id && id.trim()) return id;
  id = `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(ACTIVITY_SESSION_KEY, id);
  return id;
};

/** True if JWT string is missing, malformed, or past its `exp` (legacy localStorage tokens only). */
export const isAuthTokenExpired = (token: string | null | undefined): boolean => {
  if (!token || typeof token !== "string") return true;
  const parts = token.split(".");
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return true;
    return Date.now() >= (payload.exp - 60) * 1000;
  } catch {
    return true;
  }
};

export const getStoredUser = (): AuthUser | null => {
  const rawUser = localStorage.getItem("user");

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    return null;
  }
};

/** Validates the HttpOnly session cookie against the API (admin routes use MFA flag). */
export const fetchSessionUser = async (): Promise<AuthSessionInfo> => {
  const res = await apiClient.get<AuthSessionInfo>("/auth/me");
  if (!res.data?.user) {
    throw new Error("Not authenticated");
  }
  return res.data;
};

export const setAdminMfaTicket = (ticket: string) => {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ADMIN_MFA_TICKET_KEY, String(ticket || "").trim());
};

export const getAdminMfaTicket = () => {
  if (typeof window === "undefined") return "";
  return String(sessionStorage.getItem(ADMIN_MFA_TICKET_KEY) || "").trim();
};

export const clearAdminMfaTicket = () => {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(ADMIN_MFA_TICKET_KEY);
};

/**
 * Logged-in customer (role user) with persisted profile; session cookie is on the API host.
 */
export const isSiteUserLoggedIn = (): boolean => {
  const user = getStoredUser();
  if (!user || typeof user !== "object") return false;
  const id = user._id;
  if (typeof id !== "string" || !id.trim()) return false;
  if (user.role !== "user") return false;
  if (localStorage.getItem("adminLoggedIn") === "true") return false;
  if (localStorage.getItem("developerLoggedIn") === "true") return false;
  return true;
};

export const storeAuthSession = (user: AuthUser, options?: { admin?: boolean }) => {
  localStorage.removeItem("token");
  localStorage.setItem("user", JSON.stringify(user));

  if (options?.admin) {
    localStorage.setItem("adminLoggedIn", "true");
    localStorage.removeItem("developerLoggedIn");
    localStorage.removeItem("developer");
  } else {
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("developerLoggedIn");
    localStorage.removeItem("developer");
  }

  notifyAuthChanged();
};

/**
 * Clears client session markers and asks the API to clear the HttpOnly JWT cookie.
 */
export const clearAuthSession = (): void => {
  clearAdminMfaTicket();
  clearAuthSessionLocalOnly();
  void apiClient.post("/auth/logout").catch(() => {});
};

export const loginUser = async (email: string, password: string) => {
  try {
    const res = await postAuth<{ user?: AuthUser }>("/auth/login", {
      email,
      password,
      sessionId: getOrCreateActivitySessionId(),
    });
    const { user } = res.data || {};
    if (!user) throw new Error("Invalid login response");
    storeAuthSession(user);

    return res.data;
  } catch (err) {
    throw toAuthHttpError(err);
  }
};

export const loginUserByPhone = async (phone: string, password: string) => {
  try {
    const res = await postAuth<{ user?: AuthUser }>("/auth/login", {
      phone,
      password,
      sessionId: getOrCreateActivitySessionId(),
    });
    const { user } = res.data || {};
    if (!user) throw new Error("Invalid login response");
    storeAuthSession(user);

    return res.data;
  } catch (err) {
    throw toAuthHttpError(err);
  }
};

/**
 * Login with username, 10-digit mobile, or email + password (no OTP).
 */
export const loginWithPassword = async (identifier: string, password: string) => {
  const raw = String(identifier || "").trim();
  const digitsOnly = raw.replace(/\D/g, "");
  const last10 = digitsOnly.slice(-10);

  const body: { password: string; username?: string; phone?: string; email?: string } = { password };

  if (/^\d{10}$/.test(last10) && digitsOnly.length <= 11) {
    body.phone = last10;
  } else if (raw.includes("@")) {
    body.email = raw.toLowerCase();
  } else {
    body.username = raw.toLowerCase();
  }

  try {
    const res = await postAuth<{ user?: AuthUser }>("/auth/login", body);
    const { user } = res.data || {};
    if (!user) throw new Error("Invalid login response");
    storeAuthSession(user);

    return res.data;
  } catch (err) {
    throw toAuthHttpError(err);
  }
};

/** Admin panel only — user must have role `admin`. */
export const loginAdmin = async (email: string, password: string) => {
  try {
    const res = await postAuth<{ user?: AuthUser; mfaRequired?: boolean; mfaTicket?: string }>("/auth/login", {
      email,
      password,
      sessionId: getOrCreateActivitySessionId(),
    });
    const { user, mfaRequired, mfaTicket } = res.data || {};
    if (!user) throw new Error("Invalid login response");
    if (user.role !== "admin") {
      throw new Error("This sign-in is for administrators only. Sales team members should use the sales sign-in page.");
    }
    if (mfaRequired) {
      if (!mfaTicket) throw new Error("MFA ticket missing from login response");
      setAdminMfaTicket(mfaTicket);
      return { ...res.data, mfaRequired: true };
    }
    clearAdminMfaTicket();
    storeAuthSession(user, { admin: true });

    return { ...res.data, mfaRequired: false };
  } catch (err) {
    throw toAuthHttpError(err);
  }
};

export const verifyAdminMfaLogin = async (code: string, backupCode = "") => {
  const mfaTicket = getAdminMfaTicket();
  if (!mfaTicket) throw new Error("MFA session expired. Please login again.");

  try {
    const res = await postAuth<{ user?: AuthUser }>("/auth/admin/mfa/verify-login", {
      mfaTicket,
      code: String(code || "").trim(),
      backupCode: String(backupCode || "").trim(),
    });
    const { user } = res.data || {};
    if (!user || user.role !== "admin") throw new Error("Invalid MFA verification response");
    clearAdminMfaTicket();
    storeAuthSession(user, { admin: true });
    return res.data;
  } catch (err) {
    throw toAuthHttpError(err);
  }
};

export const getAdminMfaStatus = async () => {
  const res = await apiClient.get<{ enabled: boolean; backupCodesRemaining: number }>("/auth/admin/mfa/status");
  return res.data;
};

export const startAdminMfaSetup = async () => {
  const res = await apiClient.post<{ secret: string; otpauthUrl: string; expiresAt: string }>("/auth/admin/mfa/setup/start");
  return res.data;
};

export const confirmAdminMfaSetup = async (code: string) => {
  const res = await apiClient.post<{ backupCodes: string[]; message: string }>("/auth/admin/mfa/setup/confirm", {
    code: String(code || "").trim(),
  });
  return res.data;
};

export const disableAdminMfa = async (payload: { code?: string; backupCode?: string }) => {
  const res = await apiClient.post<{ message: string }>("/auth/admin/mfa/disable", payload || {});
  return res.data;
};

type TrackedActivityPayload = {
  action: string;
  entityType?: string;
  entityId?: string;
  entityName?: string;
  details?: string;
  metadata?: Record<string, unknown>;
};

export const trackUserActivity = async (payload: TrackedActivityPayload) => {
  const user = getStoredUser();
  const sessionId = getOrCreateActivitySessionId();
  const isUserSession = Boolean(user && user.role === "user");

  try {
    if (isUserSession) {
      await apiClient.post("/auth/activity", { ...payload, sessionId }, {
        headers: { "x-activity-session-id": sessionId },
      });
      return;
    }
    await apiClient.post("/auth/activity/public", { ...payload, sessionId }, {
      headers: { "x-activity-session-id": sessionId },
    });
  } catch (error) {
    // Non-blocking by design: activity tracking should not break UX flows
    console.error("Failed to track user activity:", error);
  }
};

const sendHeartbeat = async () => {
  if (typeof window === "undefined") return;
  const sessionId = getOrCreateActivitySessionId();
  const path = `${window.location.pathname}${window.location.search}${window.location.hash}`.slice(0, 200);

  try {
    await apiClient.post("/auth/heartbeat", { sessionId, path });
  } catch {
    // Non-blocking by design.
  }
};

export const startActivityHeartbeat = () => {
  if (typeof window === "undefined") return;
  if (heartbeatTimer != null) return;

  void sendHeartbeat();
  heartbeatTimer = window.setInterval(() => {
    void sendHeartbeat();
  }, HEARTBEAT_INTERVAL_MS);

  window.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void sendHeartbeat();
    }
  });
};
