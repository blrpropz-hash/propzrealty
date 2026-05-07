import axios from "axios";
import { getApiV1Url } from "@/lib/apiBase";

const AUTH_CHANGED = "auth-changed";

/** Clear persisted client session markers (JWT is HttpOnly on the API host). */
export function clearAuthSessionLocalOnly(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("developerLoggedIn");
    localStorage.removeItem("developer");
    window.dispatchEvent(new Event(AUTH_CHANGED));
  } catch {
    // ignore
  }
}

/**
 * Shared Axios instance: `baseURL` is the full API root including `/api`
 * (e.g. `https://api.propzrealty.in/api`). Use paths like `/projects`, `/auth/login`.
 * Sends cookies (session JWT) on cross-subdomain production requests.
 */
export const apiClient = axios.create({
  baseURL: getApiV1Url(),
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const code = (error.response?.data as { code?: string } | undefined)?.code;
      if (code === "TOKEN_EXPIRED" || code === "TOKEN_INVALID") {
        clearAuthSessionLocalOnly();
      }
    } else if (axios.isAxiosError(error) && error.response?.status === 403) {
      const code = (error.response?.data as { code?: string } | undefined)?.code;
      if (code === "MFA_REQUIRED") {
        clearAuthSessionLocalOnly();
      }
    }
    return Promise.reject(error);
  },
);
