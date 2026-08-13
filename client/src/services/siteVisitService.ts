import { apiClient } from "@/lib/apiClient";
import { visitDateKey } from "@/lib/visitDate";

const api = apiClient;

export interface SiteVisit {
  id?: string;
  _id?: string;
  projectId: string;
  projectName: string;
  location: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  createdAt?: string;
}

const normalizeSiteVisit = (sv: SiteVisit): SiteVisit => {
  if (!sv) return sv;
  return {
    ...sv,
    id: sv.id || sv._id,
  };
};

export const getUserSiteVisitsByDate = async (date: string): Promise<SiteVisit[]> => {
  const query = date.trim() ? `?date=${encodeURIComponent(date.trim())}` : "";
  const res = await api.get(`/site-visits${query}`);
  const data = res.data;
  return Array.isArray(data) ? data.map(normalizeSiteVisit) : [];
};

export type BookSiteVisitPayload = {
  projectId?: string;
  projectName: string;
  location?: string;
  date: string;
  time: string;
};

export const bookSiteVisit = async (payload: BookSiteVisitPayload): Promise<void> => {
  await api.post("/site-visits", payload);
};

/** Book one visit per project (e.g. shortlist area with multiple projects). */
export const bookSiteVisitsBatch = async (
  projects: Array<{ projectId?: string; projectName: string; location?: string }>,
  date: string,
  time: string,
): Promise<void> => {
  for (const project of projects) {
    await bookSiteVisit({
      projectId: project.projectId,
      projectName: project.projectName,
      location: project.location,
      date,
      time,
    });
  }
};

export function filterVisitsByDate(visits: SiteVisit[], date: string): SiteVisit[] {
  const key = visitDateKey(date);
  if (!key) return visits;
  return visits.filter((v) => visitDateKey(v.date) === key);
}

