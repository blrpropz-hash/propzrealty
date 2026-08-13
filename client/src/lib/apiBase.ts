/**
 * API origin without `/api` (e.g. `https://api.propzrealty.in`).
 * Used for image URLs and when you need the host only.
 *
 * - Strips a trailing `/api` from env so `VITE_API_URL=http://host:5000/api` does not become `.../api/api/...`.
 * - In dev, when unset, uses same-origin + Vite proxy (`vite.config` → `/api` → backend).
 * - In production builds, prefer `VITE_API_URL` in `client/.env.production`. If omitted, defaults to Propz Realty API.
 */
export const DEFAULT_PRODUCTION_API_ORIGIN = "https://api.propzrealty.in";


export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (typeof raw === "string" && raw.trim()) {
    let b = raw.trim().replace(/\/+$/, "");
    if (b.endsWith("/api")) {
      b = b.slice(0, -4);
    }
    return b;
  }
  if (import.meta.env.DEV) {
    return "";
  }
  if (import.meta.env.PROD) {
    if (typeof console !== "undefined" && console.warn) {
      console.warn(
        "[Propz Realty] VITE_API_URL is not set; using https://api.propzrealty.in. Set VITE_API_URL in client/.env.production if your API host differs.",
      );
    }
    return DEFAULT_PRODUCTION_API_ORIGIN;
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "http://localhost:5000";
}

/**
 * Full REST base including `/api` — e.g. `https://api.propzrealty.in/api`.
 * In dev with Vite proxy this is `/api` (relative).
 */
export function getApiV1Url(): string {
  const base = getApiBaseUrl().replace(/\/+$/, "");
  if (!base) {
    return "/api";
  }
  return `${base}/api`;
}
