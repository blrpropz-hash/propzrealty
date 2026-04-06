import axios from "axios";
import { getApiBaseUrl } from "@/lib/apiBase";

const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

export interface LeadPayload {
  name: string;
  phone: string;
  email?: string;
  location?: string;
  projectInterested?: string;
  budget?: string;
  source?: "Website" | "WhatsApp" | "MagicBricks" | "99Acres" | "Referral" | "Walk-in";
}

/**
 * Persists marketing leads to MongoDB via `/api/public/leads` (no JWT/OTP gate).
 * OTP flows still verify the user first; the lead row is stored the same way as Book a site visit.
 */
export const submitLead = async (payload: LeadPayload) => {
  const API_BASE = getApiBaseUrl();
  const phone = String(payload.phone || "").replace(/\D/g, "").slice(-10);

  try {
    const res = await axios.post(
      `${API_BASE}/api/public/leads`,
      {
        name: payload.name.trim(),
        phone,
        email: payload.email?.trim() || undefined,
        location: payload.location?.trim(),
        projectInterested: payload.projectInterested?.trim(),
        budget: payload.budget?.trim(),
        source: payload.source || "Website",
      },
      { headers: { "Content-Type": "application/json" } }
    );

    if (typeof window !== "undefined") {
      localStorage.removeItem(OTP_PROOF_STORAGE_KEY);
    }

    return res.data;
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