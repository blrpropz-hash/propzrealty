import axios from "axios";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();

const AUTH_CHANGE_EVENT = "auth-changed";

export interface AuthUser {
  _id: string;
  name: string;
  phone: string;
  email: string;
  role: "user" | "admin" | "agent";
  createdAt?: string;
}

const notifyAuthChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
};

export const getAuthChangeEventName = () => AUTH_CHANGE_EVENT;

export const getAuthToken = () => localStorage.getItem("token");

/** True if JWT is missing, malformed, or past its `exp` (with 60s clock skew buffer). */
export const isAuthTokenExpired = (token: string | null | undefined): boolean => {
  if (!token || typeof token !== "string") return true;
  const parts = token.split(".");
  if (parts.length !== 3) return true;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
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

export const storeAuthSession = (token: string, user: AuthUser, options?: { admin?: boolean }) => {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));

  if (options?.admin) {
    localStorage.setItem("adminLoggedIn", "true");
  } else {
    localStorage.removeItem("adminLoggedIn");
  }

  notifyAuthChanged();
};

export const clearAuthSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("adminLoggedIn");
  notifyAuthChanged();
};

const requireToken = (token?: string) => {
  if (!token) {
    throw new Error("Token not received");
  }
};

export const registerUser = async (payload: {
  name: string;
  phone: string;
  email: string;
  password: string;
}) => {
  const res = await axios.post(`${API_BASE}/api/auth/register`, payload);
  const { token, user } = res.data || {};

  requireToken(token);
  storeAuthSession(token, user);

  return res.data;
};

export const loginUser = async (email: string, password: string) => {
  const res = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
  const { token, user } = res.data || {};

  requireToken(token);
  storeAuthSession(token, user);

  return res.data;
};

/** Admin panel only — user must have role `admin`. */
export const loginAdmin = async (email: string, password: string) => {
  const res = await axios.post(`${API_BASE}/api/auth/login`, { email, password });
  const { token, user } = res.data || {};

  requireToken(token);
  if (!user || user.role !== "admin") {
    throw new Error("This sign-in is for administrators only. Sales team members should use the sales sign-in page.");
  }
  storeAuthSession(token, user, { admin: true });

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
  const token = getAuthToken();
  const user = getStoredUser();

  if (!token || !user || user.role !== "user") {
    return;
  }

  try {
    await axios.post(`${API_BASE}/api/auth/activity`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    // Non-blocking by design: activity tracking should not break UX flows
    console.error("Failed to track user activity:", error);
  }
};