/** Formats stored HH:mm (24h) visit time for display (e.g. "2:30 PM"). */
export function formatVisitTimeDisplay(hhmm: string | undefined | null): string {
  const s = String(hhmm || "").trim();
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s);
  if (!m) return s;
  const h = parseInt(m[1], 10);
  const min = m[2];
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${min} ${ap}`;
}
