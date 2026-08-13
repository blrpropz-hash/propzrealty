export type CookieConsentChoice = "all" | "essential";

const STORAGE_KEY = "propz_cookie_consent";

export function getCookieConsent(): CookieConsentChoice | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === "all" || raw === "essential") return raw;
  return null;
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent() === "all";
}

export function setCookieConsent(choice: CookieConsentChoice): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, choice);
  window.dispatchEvent(new CustomEvent("propz:cookie-consent", { detail: choice }));
}

export function onCookieConsentChange(listener: (choice: CookieConsentChoice) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<CookieConsentChoice>).detail;
    if (detail === "all" || detail === "essential") listener(detail);
  };
  window.addEventListener("propz:cookie-consent", handler);
  return () => window.removeEventListener("propz:cookie-consent", handler);
}
