import { apiClient } from "@/lib/apiClient";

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
  const res = await api.get(`/site-visits?date=${date}`);
  const data = res.data;
  return Array.isArray(data) ? data.map(normalizeSiteVisit) : [];
};

