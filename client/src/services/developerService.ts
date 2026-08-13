import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import type { Project } from "@/services/projectService";
import { prepareProjectForApi } from "@/services/projectService";

export interface DeveloperUser {
  _id: string;
  name: string;
  username: string;
  createdAt?: string;
}

const mapHttpError = (err: unknown) => {
  if (axios.isAxiosError(err)) {
    const message =
      (err.response?.data as { message?: string } | undefined)?.message ||
      err.message ||
      "Request failed";
    return new Error(message);
  }
  return err instanceof Error ? err : new Error("Request failed");
};

export const loginDeveloper = async (username: string, password: string) => {
  try {
    const res = await apiClient.post("/developer/login", { username, password });
    const developer = res.data?.developer as DeveloperUser;
    if (!developer?._id) throw new Error("Invalid login response");
    localStorage.removeItem("token");
    localStorage.setItem("developer", JSON.stringify(developer));
    localStorage.setItem("developerLoggedIn", "true");
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("user");
    return { developer };
  } catch (err) {
    throw mapHttpError(err);
  }
};

export const logoutDeveloper = () => {
  void apiClient.post("/auth/logout").catch(() => {});
  localStorage.removeItem("developer");
  localStorage.removeItem("developerLoggedIn");
};

export const getStoredDeveloper = (): DeveloperUser | null => {
  const raw = localStorage.getItem("developer");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DeveloperUser;
  } catch {
    return null;
  }
};

export const isDeveloperLoggedIn = () => {
  return localStorage.getItem("developerLoggedIn") === "true" && !!getStoredDeveloper()?._id;
};

export const getDeveloperProjects = async (status?: "draft" | "approved" | "rejected") => {
  const qs = new URLSearchParams();
  if (status) qs.set("status", status);
  const res = await apiClient.get(`/developer/projects${qs.toString() ? `?${qs.toString()}` : ""}`);
  return (res.data?.data || []) as Project[];
};

export const createDeveloperProject = async (payload: Partial<Project>) => {
  const res = await apiClient.post("/developer/projects", payload);
  return res.data?.data as Project;
};

export const updateDeveloperProject = async (id: string, payload: Partial<Project>) => {
  const res = await apiClient.put(`/developer/projects/${id}`, prepareProjectForApi(payload));
  return res.data?.data as Project;
};

export const uploadDeveloperFile = async (file: File, altText = "") => {
  const fd = new FormData();
  fd.append("file", file);
  if (altText) fd.append("altText", altText);
  const res = await apiClient.post("/developer/upload", fd);
  return res.data?.data?.fileUrl as string;
};

export const extractFromBrochure = async (file: File) => {
  const fd = new FormData();
  fd.append("brochure", file);
  const res = await apiClient.post("/extract-brochure", fd, { timeout: 65000 });
  return res.data?.data as {
    projectName?: string;
    location?: string;
    price?: string;
    amenities?: string[];
    description?: string;
  };
};
