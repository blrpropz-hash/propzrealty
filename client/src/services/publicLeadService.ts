import axios from "axios";
import { getApiBaseUrl } from "@/lib/apiBase";

export type PublicLeadPayload = {
  name: string;
  phone: string;
  email?: string;
  source: "Chatbot" | "Site Visit" | "Form";
  note?: string;
  location?: string;
  budget?: string;
  configuration?: string;
  projectInterested?: string;
  nextFollowUpAt?: string;
  /** Honeypot — must stay empty for humans */
  website?: string;
};

export async function createPublicLead(payload: PublicLeadPayload) {
  const API_BASE = getApiBaseUrl();
  try {
    const { data } = await axios.post(`${API_BASE}/api/public/leads`, payload);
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
