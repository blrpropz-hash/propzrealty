const ALLOWED_EXTERNAL_PROTOCOLS = /^(https?:|mailto:)/i;

/** Block javascript:, data:, vbscript: and other dangerous link targets. */
export function isSafeExternalHref(href: string): boolean {
  const trimmed = String(href || "").trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("//")) return false;
  return ALLOWED_EXTERNAL_PROTOCOLS.test(trimmed);
}
