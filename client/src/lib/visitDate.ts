import { format, isValid, parseISO } from "date-fns";

/** Normalize API visit dates to YYYY-MM-DD for filtering and display. */
export function visitDateKey(date: string | undefined | null): string {
  if (!date) return "";
  const raw = String(date).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const iso = parseISO(raw);
  if (isValid(iso)) return format(iso, "yyyy-MM-dd");
  const loose = new Date(raw);
  if (isValid(loose)) return format(loose, "yyyy-MM-dd");
  return raw.slice(0, 10);
}

export function visitRowKey(visit: { id?: string; _id?: string; projectId?: string; projectName?: string; time?: string }, index: number): string {
  return String(
    visit.id ||
      visit._id ||
      `visit-${index}-${visit.projectId || "na"}-${visit.projectName || "na"}-${visit.time || "na"}`,
  );
}
