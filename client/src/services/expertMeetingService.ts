import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken } from "@/lib/recaptcha";
import { isSiteUserLoggedIn } from "@/services/authService";

const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

const getOtpProofToken = () => {
  if (typeof window === "undefined") return "";
  return String(localStorage.getItem(OTP_PROOF_STORAGE_KEY) || "").trim();
};

export type ExpertMeetingPayload = {
  name: string;
  phone: string;
  calendlyEventUri?: string;
  calendlyInviteeUri?: string;
  meetingDate?: string;
  meetingTime?: string;
  meetingLink?: string;
  source?: string;
};

export async function createExpertMeeting(payload: ExpertMeetingPayload) {
  const otpProofToken = getOtpProofToken();
  const loggedIn = isSiteUserLoggedIn();
  if (!otpProofToken && !loggedIn) {
    throw new Error("OTP verification expired. Please verify again.");
  }

  try {
    const recaptchaToken = await getRecaptchaToken("expert_meeting");
    const headers: Record<string, string> = {};
    if (otpProofToken) headers["x-otp-proof-token"] = otpProofToken;
    if (recaptchaToken) headers["x-recaptcha-token"] = recaptchaToken;

    const { data } = await apiClient.post(
      "/expert-meetings",
      {
        ...payload,
        ...(otpProofToken ? { otpProofToken } : {}),
        recaptchaToken,
        dataConsent: true,
      },
      Object.keys(headers).length ? { headers } : undefined,
    );
    return data as { message?: string; data?: unknown };
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data) {
      const body = error.response.data as { message?: string; errors?: string[] };
      if (body.message) throw new Error(body.message);
      if (Array.isArray(body.errors) && body.errors.length) throw new Error(body.errors.join("; "));
    }
    throw error;
  }
}
