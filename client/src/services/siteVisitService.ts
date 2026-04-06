import axios from "axios";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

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
  const res = await api.get(`/api/site-visits?date=${date}`);
  const data = res.data;
  return Array.isArray(data) ? data.map(normalizeSiteVisit) : [];
};

