/** Run work after first paint without blocking FCP/LCP. */
export function runWhenIdle(fn: () => void, timeoutMs = 3000) {
  if (typeof window === "undefined") return;
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => fn(), { timeout: timeoutMs });
    return;
  }
  window.setTimeout(fn, 1);
}
