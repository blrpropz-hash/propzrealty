import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken } from "@/lib/recaptcha";
import { createMetaEventId, getMetaCookie } from "@/lib/metaPixel";
import { trackLeadSuccess } from "@/lib/metaEvents";
import { getDeviceType, getPageUrl } from "@/lib/deviceType";

export type PublicLeadPayload = {
  name: string;
  phone: string;
  email?: string;
  source: "Chatbot" | "Site Visit" | "Form" | "shortlist_booking" | "WhatsApp" | "Website";
  note?: string;
  location?: string;
  budget?: string;
  configuration?: string;
  projectInterested?: string;
  userId?: string;
  selectedProjects?: string[];
  preferredVisitDate?: string;
  preferredVisitTime?: string;
  nextFollowUpAt?: string;
  /** Honeypot — must stay empty for humans */
  website?: string;
  /** DPDP consent — required server-side unless authenticated session */
  dataConsent?: boolean;
  leadSource?: string;
  pageUrl?: string;
  pageType?: string;
  projectId?: string;
  projectName?: string;
  deviceType?: string;
};

export type PublicLeadMetaOptions = {
  /** When false, caller fires Schedule/Contact instead (e.g. site visit bypass) */
  trackLead?: boolean;
  eventId?: string;
  contactMethod?: "whatsapp" | "call" | "form" | "website";
};

export async function createPublicLead(
  payload: PublicLeadPayload,
  meta?: PublicLeadMetaOptions,
) {
  const metaEventId = meta?.eventId || createMetaEventId();
  const trackLead = meta?.trackLead !== false;

  try {
    const recaptchaToken = await getRecaptchaToken("public_lead");
    const { data } = await apiClient.post(
      "/public/leads",
      {
        ...payload,
        dataConsent: payload.dataConsent !== false,
        pageUrl: payload.pageUrl || getPageUrl(),
        deviceType: payload.deviceType || getDeviceType(),
        recaptchaToken,
        ...(trackLead ? { metaEventId } : {}),
        eventSourceUrl: typeof window !== "undefined" ? window.location.href : "",
        fbp: getMetaCookie("_fbp"),
        fbc: getMetaCookie("_fbc"),
      },
      recaptchaToken
        ? {
            headers: { "x-recaptcha-token": recaptchaToken },
          }
        : undefined,
    );

    if (trackLead) {
      trackLeadSuccess(
        {
          name: payload.name,
          phone: payload.phone,
          email: payload.email,
          location: payload.location,
          projectInterested: payload.projectInterested,
          budget: payload.budget,
          configuration: payload.configuration,
          source: payload.source,
          contactMethod: meta?.contactMethod || "form",
        },
        metaEventId,
      );
    }

    return data as { message?: string; data?: unknown; metaEventId?: string };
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
}
