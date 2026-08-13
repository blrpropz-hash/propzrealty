import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getMetaCookie, createMetaEventId, type MetaProjectContext } from "@/lib/metaPixel";
import { trackLeadSuccess } from "@/lib/metaEvents";
import { getDeviceType, getPageUrl } from "@/lib/deviceType";

const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

export interface LeadPayload {
  name: string;
  phone: string;
  email?: string;
  location?: string;
  projectInterested?: string;
  budget?: string;
  configuration?: string;
  source?: "Website" | "WhatsApp" | "MagicBricks" | "99Acres" | "Referral" | "Walk-in" | "Form";
  leadSource?: string;
  pageUrl?: string;
  pageType?: string;
  projectId?: string;
  projectName?: string;
  deviceType?: string;
}

export interface LeadMetaOptions {
  eventId?: string;
  project?: MetaProjectContext;
  contactMethod?: "whatsapp" | "call" | "form" | "website";
}

/**
 * Persists marketing leads via `POST /public/leads` on the API (no JWT/OTP gate).
 * Meta Lead fires in browser only after API success; CAPI uses the same event_id server-side.
 */
export const submitLead = async (payload: LeadPayload, meta?: LeadMetaOptions) => {
  const phone = String(payload.phone || "").replace(/\D/g, "").slice(-10);
  const metaEventId = meta?.eventId || createMetaEventId();
  const source = payload.source || "Website";
  const contactMethod =
    meta?.contactMethod || (source === "WhatsApp" ? "whatsapp" : "form");

  try {
    const res = await apiClient.post(
      "/public/leads",
      {
        name: payload.name.trim(),
        phone,
        email: payload.email?.trim() || undefined,
        location: payload.location?.trim(),
        projectInterested: payload.projectInterested?.trim(),
        budget: payload.budget?.trim(),
        configuration: payload.configuration?.trim(),
        source,
        leadSource: payload.leadSource?.trim() || undefined,
        pageUrl: payload.pageUrl?.trim() || getPageUrl(),
        pageType: payload.pageType?.trim() || undefined,
        projectId: payload.projectId?.trim() || undefined,
        projectName: payload.projectName?.trim() || undefined,
        deviceType: payload.deviceType?.trim() || getDeviceType(),
        metaEventId,
        eventSourceUrl: typeof window !== "undefined" ? window.location.href : "",
        fbp: getMetaCookie("_fbp"),
        fbc: getMetaCookie("_fbc"),
        dataConsent: true,
      },
      { headers: { "Content-Type": "application/json" } },
    );

    if (typeof window !== "undefined") {
      localStorage.removeItem(OTP_PROOF_STORAGE_KEY);
    }

    trackLeadSuccess(
      {
        name: payload.name,
        phone,
        email: payload.email,
        location: payload.location,
        projectInterested: payload.projectInterested,
        budget: payload.budget,
        configuration: payload.configuration,
        source,
        contactMethod,
        project: meta?.project,
      },
      metaEventId,
    );

    return { ...res.data, metaEventId };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data) {
      const body = error.response.data as { message?: string; errors?: string[] };
      if (body.message) {
        throw new Error(body.message);
      }
      if (Array.isArray(body.errors) && body.errors.length) {
        throw new Error(body.errors.join("; "));
      }
    }
    throw error;
  }
};
