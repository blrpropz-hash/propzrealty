import axios from "axios";
import { getAuthToken } from "@/services/authService";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();

export const SAVED_SEARCH_STORAGE_KEY = "propz-saved-searches";
export const GUEST_SAVED_SEARCH_STORAGE_KEY = "propz-saved-searches-guest";
export const SAVED_SEARCH_SOURCE_STORAGE_KEY = "propz-saved-searches-source";
export const SAVED_SEARCH_CHANGE_EVENT = "saved-searches-updated";

export type SavedSearchFilters = {
  type: string;
  status: string;
  area: string;
  bhk: string;
  possession: string;
  /** "all" or developer / builder name */
  developer?: string;
  searchQuery: string;
  priceMin: number;
  priceMax: number;
  /** Selected amenity labels */
  amenities?: string[];
  /** Default "all" for backward compatibility */
  amenitiesMatch?: "all" | "any";
  hasReraOnly?: boolean;
  sortBy?: string;
};

export type SavedSearchItem = {
  name: string;
  filters: SavedSearchFilters;
  createdAt?: string;
};

const api = axios.create({ baseURL: API_BASE });

const dispatchChanged = () => {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SAVED_SEARCH_CHANGE_EVENT));
  }
};

const parseStored = (key: string): SavedSearchItem[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getStoredSource = () => {
  if (typeof window === "undefined") return "guest";
  return localStorage.getItem(SAVED_SEARCH_SOURCE_STORAGE_KEY) || "guest";
};

const normalizeItem = (item: SavedSearchItem): SavedSearchItem | null => {
  const name = String(item?.name || "").trim();
  if (!name) return null;

  const filters = item?.filters || ({} as SavedSearchFilters);
  const priceMin = Number(filters.priceMin);
  const priceMax = Number(filters.priceMax);

  const rawAmenities = filters.amenities;
  const amenities = Array.isArray(rawAmenities)
    ? rawAmenities.map((a) => String(a || "").trim()).filter(Boolean).slice(0, 24)
    : [];
  const sortRaw = String(filters.sortBy || "relevance");
  const sortBy = ["relevance", "price_asc", "price_desc", "newest"].includes(sortRaw) ? sortRaw : "relevance";

  return {
    name,
    filters: {
      type: String(filters.type || "all"),
      status: String(filters.status || "all"),
      area: String(filters.area || "all"),
      bhk: String(filters.bhk || "all"),
      possession: String(filters.possession || "all"),
      developer: String(filters.developer || "all"),
      searchQuery: String(filters.searchQuery || ""),
      priceMin: Number.isFinite(priceMin) ? Math.max(0, Math.min(500, priceMin)) : 0,
      priceMax: Number.isFinite(priceMax) ? Math.max(0, Math.min(500, priceMax)) : 500,
      amenities,
      amenitiesMatch: filters.amenitiesMatch === "any" ? "any" : "all",
      hasReraOnly: Boolean(filters.hasReraOnly),
      sortBy,
    },
    createdAt: item?.createdAt,
  };
};

const normalizeSavedSearches = (items: SavedSearchItem[]) => {
  const out: SavedSearchItem[] = [];
  const names = new Set<string>();

  for (const raw of items || []) {
    const item = normalizeItem(raw);
    if (!item) continue;
    const key = item.name.toLowerCase();
    if (names.has(key)) continue;
    names.add(key);
    out.push(item);
    if (out.length >= 20) break;
  }

  return out;
};

const areSame = (left: SavedSearchItem[], right: SavedSearchItem[]) =>
  JSON.stringify(left) === JSON.stringify(right);

const persistVisible = (items: SavedSearchItem[], source: "guest" | "remote") => {
  if (typeof window === "undefined") return;
  localStorage.setItem(SAVED_SEARCH_STORAGE_KEY, JSON.stringify(items));
  localStorage.setItem(SAVED_SEARCH_SOURCE_STORAGE_KEY, source);
  dispatchChanged();
};

const persistGuest = (items: SavedSearchItem[]) => {
  if (typeof window === "undefined") return;
  if (items.length > 0) {
    localStorage.setItem(GUEST_SAVED_SEARCH_STORAGE_KEY, JSON.stringify(items));
  } else {
    localStorage.removeItem(GUEST_SAVED_SEARCH_STORAGE_KEY);
  }
};

const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : undefined;
};

export const getVisibleSavedSearches = () => normalizeSavedSearches(parseStored(SAVED_SEARCH_STORAGE_KEY));

export const getGuestSavedSearches = () => {
  const guest = normalizeSavedSearches(parseStored(GUEST_SAVED_SEARCH_STORAGE_KEY));
  if (guest.length > 0) return guest;
  return getStoredSource() === "remote" ? [] : normalizeSavedSearches(parseStored(SAVED_SEARCH_STORAGE_KEY));
};

export const loadSavedSearches = async () => {
  const token = getAuthToken();

  if (!token) {
    const guest = getGuestSavedSearches();
    persistVisible(guest, "guest");
    return guest;
  }

  try {
    const res = await api.get("/api/auth/saved-searches", { headers: authHeaders() });
    const remote = normalizeSavedSearches(Array.isArray(res.data?.savedSearches) ? res.data.savedSearches : []);
    const guest = getGuestSavedSearches();
    const merged = normalizeSavedSearches([...remote, ...guest]);

    if (!areSame(remote, merged)) {
      await api.put("/api/auth/saved-searches", { savedSearches: merged }, { headers: authHeaders() });
    }

    persistGuest([]);
    persistVisible(merged, "remote");
    return merged;
  } catch {
    // Keep saved searches usable even if token is stale or API is temporarily unavailable.
    const guest = getGuestSavedSearches();
    persistGuest(guest);
    persistVisible(guest, "guest");
    return guest;
  }
};

export const replaceSavedSearches = async (items: SavedSearchItem[]) => {
  const normalized = normalizeSavedSearches(items);
  const token = getAuthToken();

  if (!token) {
    persistGuest(normalized);
    persistVisible(normalized, "guest");
    return normalized;
  }

  try {
    await api.put("/api/auth/saved-searches", { savedSearches: normalized }, { headers: authHeaders() });
    persistGuest([]);
    persistVisible(normalized, "remote");
    return normalized;
  } catch {
    // Fall back to guest mode so named saved-search actions never fail in UI.
    persistGuest(normalized);
    persistVisible(normalized, "guest");
    return normalized;
  }
};
