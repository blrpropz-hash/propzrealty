/**
 * Axios base URL for API calls. Paths in services are always like `/api/...`.
 *
 * - Strips a trailing `/api` from env so `VITE_API_URL=http://host:5000/api` does not become `/api/api/...` (404).
 * - In dev, when unset, uses same-origin + Vite proxy (`vite.config` → `/api` → backend).
 * - In production builds, set `VITE_API_URL` (e.g. `https://api.propzrealty.com`) when the SPA is on a
 *   different domain than the API — otherwise requests hit the static host and projects will not load.
 */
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
  if (import.meta.env.PROD && typeof console !== "undefined" && console.warn) {
    console.warn(
      "[Propz] VITE_API_URL is not set in this production build. API calls may fail if the app is not served from the same origin as the backend. Set VITE_API_URL to your API origin (e.g. https://api.propzrealty.com) and rebuild.",
    );
  }
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "http://localhost:5000";
}
