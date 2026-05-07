import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken } from "@/lib/recaptcha";

export type PublicLeadPayload = {
  name: string;
  phone: string;
  email?: string;
  source: "Chatbot" | "Site Visit" | "Form" | "shortlist_booking";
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
};

export async function createPublicLead(payload: PublicLeadPayload) {
  try {
    const recaptchaToken = await getRecaptchaToken("public_lead");
    const { data } = await apiClient.post(
      "/public/leads",
      { ...payload, recaptchaToken },
      recaptchaToken
        ? {
            headers: { "x-recaptcha-token": recaptchaToken },
          }
        : undefined,
    );
    return data as { message?: string; data?: unknown };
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
