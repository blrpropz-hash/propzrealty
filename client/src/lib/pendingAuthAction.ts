const STORAGE_KEY = "propz_pending_auth_action";

export type PendingAuthAction =
  | {
      type: "save_project";
      projectId: string;
      returnUrl: string;
    }
  | {
      type: "open_brochure";
      projectId: string;
      projectName: string;
      brochureUrl: string;
      returnUrl: string;
    };

export function setPendingAuthAction(action: PendingAuthAction): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(action));
  } catch {
    /* ignore quota */
  }
}

export function getPendingAuthAction(): PendingAuthAction | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingAuthAction;
    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingAuthAction(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Build login URL that returns to the intended page after auth. */
export function buildLoginUrl(returnUrl: string): string {
  const path = returnUrl || "/";
  return `/login?redirect=${encodeURIComponent(path)}`;
}
