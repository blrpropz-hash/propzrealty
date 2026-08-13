import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getDeviceType, getPageUrl } from "@/lib/deviceType";
import { getStoredUser } from "@/services/authService";

export type BrochureDownloadPayload = {
  projectId: string;
  projectName?: string;
  brochureUrl: string;
  source?: string;
  pageUrl?: string;
  deviceType?: string;
  phone?: string;
  name?: string;
};

export async function trackBrochureDownload(payload: BrochureDownloadPayload) {
  try {
    const user = getStoredUser();
    await apiClient.post("/auth/brochure-downloads", {
      projectId: payload.projectId,
      projectName: payload.projectName || "",
      brochureUrl: payload.brochureUrl,
      source: payload.source || "Grab Lowest Cost",
      pageUrl: payload.pageUrl || getPageUrl(),
      deviceType: payload.deviceType || getDeviceType(),
      phone: payload.phone || user?.phone || "",
      name: payload.name || user?.name || "",
      email: user?.email || "",
    });
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.warn("[brochure-download] track failed", error.response?.status);
      return;
    }
    console.warn("[brochure-download] track failed", error);
  }
}
