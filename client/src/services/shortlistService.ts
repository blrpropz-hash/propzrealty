import axios from "axios";
import { getAuthToken } from "@/services/authService";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();

export const SHORTLIST_STORAGE_KEY = "propz-shortlist";
export const GUEST_SHORTLIST_STORAGE_KEY = "propz-shortlist-guest";
export const SHORTLIST_SOURCE_STORAGE_KEY = "propz-shortlist-source";
export const SHORTLIST_CHANGE_EVENT = "shortlist-updated";

const api = axios.create({
  baseURL: API_BASE,
});

const dispatchShortlistChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SHORTLIST_CHANGE_EVENT));
  }
};

const parseStoredIds = (key: string) => {
  if (typeof window === "undefined") {
    return [] as string[];
  }

  try {
    const rawValue = localStorage.getItem(key);
    if (!rawValue) {
      return [];
    }

    const parsed = JSON.parse(rawValue);
    return Array.isArray(parsed)
      ? [...new Set(parsed.map((item) => String(item || "").trim()).filter(Boolean))]
      : [];
  } catch {
    return [];
  }
};

const areSameIds = (left: string[], right: string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const getStoredSource = () => {
  if (typeof window === "undefined") {
    return "guest";
  }

  return localStorage.getItem(SHORTLIST_SOURCE_STORAGE_KEY) || "guest";
};

const persistVisibleShortlist = (ids: string[], source: "guest" | "remote") => {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(ids));
  localStorage.setItem(SHORTLIST_SOURCE_STORAGE_KEY, source);
  dispatchShortlistChanged();
};

const persistGuestShortlist = (ids: string[]) => {
  if (typeof window === "undefined") {
    return;
  }

  if (ids.length > 0) {
    localStorage.setItem(GUEST_SHORTLIST_STORAGE_KEY, JSON.stringify(ids));
  } else {
    localStorage.removeItem(GUEST_SHORTLIST_STORAGE_KEY);
  }
};

const createHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : undefined;
};

export const getVisibleShortlistIds = () => parseStoredIds(SHORTLIST_STORAGE_KEY);

export const getGuestShortlistIds = () => {
  const guestIds = parseStoredIds(GUEST_SHORTLIST_STORAGE_KEY);
  if (guestIds.length > 0) {
    return guestIds;
  }

  return getStoredSource() === "remote" ? [] : parseStoredIds(SHORTLIST_STORAGE_KEY);
};

export const loadShortlistIds = async () => {
  const token = getAuthToken();

  if (!token) {
    const guestIds = getGuestShortlistIds();
    persistVisibleShortlist(guestIds, "guest");
    return guestIds;
  }

  try {
    const response = await api.get("/api/auth/shortlist", {
      headers: createHeaders(),
    });
    const remoteIds = Array.isArray(response.data?.shortlist) ? response.data.shortlist : [];
    const guestIds = getGuestShortlistIds();
    const mergedIds = [...new Set([...remoteIds, ...guestIds])];

    if (!areSameIds(remoteIds, mergedIds)) {
      await api.put(
        "/api/auth/shortlist",
        { shortlist: mergedIds },
        { headers: createHeaders() },
      );
    }

    persistGuestShortlist([]);
    persistVisibleShortlist(mergedIds, "remote");
    return mergedIds;
  } catch {
    // Keep shortlist usable even if token is stale or API is temporarily unavailable.
    const guestIds = getGuestShortlistIds();
    persistGuestShortlist(guestIds);
    persistVisibleShortlist(guestIds, "guest");
    return guestIds;
  }
};

export const replaceShortlistIds = async (ids: string[]) => {
  const normalizedIds = [...new Set(ids.map((item) => String(item || "").trim()).filter(Boolean))];
  const token = getAuthToken();

  if (!token) {
    persistGuestShortlist(normalizedIds);
    persistVisibleShortlist(normalizedIds, "guest");
    return normalizedIds;
  }

  try {
    await api.put(
      "/api/auth/shortlist",
      { shortlist: normalizedIds },
      { headers: createHeaders() },
    );

    persistGuestShortlist([]);
    persistVisibleShortlist(normalizedIds, "remote");
    return normalizedIds;
  } catch {
    // Fall back to guest mode so the click still updates shortlist immediately.
    persistGuestShortlist(normalizedIds);
    persistVisibleShortlist(normalizedIds, "guest");
    return normalizedIds;
  }
};

export const toggleShortlistId = async (projectId: string) => {
  const currentIds = getVisibleShortlistIds();
  const normalizedId = String(projectId || "").trim();

  if (!normalizedId) {
    return currentIds;
  }

  const nextIds = currentIds.includes(normalizedId)
    ? currentIds.filter((id) => id !== normalizedId)
    : [...currentIds, normalizedId];

  return replaceShortlistIds(nextIds);
};

export const removeShortlistId = async (projectId: string) => {
  const normalizedId = String(projectId || "").trim();
  const nextIds = getVisibleShortlistIds().filter((id) => id !== normalizedId);
  return replaceShortlistIds(nextIds);
};
