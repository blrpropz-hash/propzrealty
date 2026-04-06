/**
 * Normalize brochure / cost-sheet URLs for WhatsApp messages (must be absolute http(s)).
 */
export function toAbsoluteAssetUrl(url: string | undefined | null): string {
  if (!url || typeof url !== "string") return "";
  const u = url.trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  if (typeof window === "undefined") return u;
  if (u.startsWith("//")) return `${window.location.protocol}${u}`;
  if (u.startsWith("/")) return `${window.location.origin}${u}`;
  return `${window.location.origin}/${u.replace(/^\//, "")}`;
}
