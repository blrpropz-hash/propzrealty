import axios from "axios";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken } from "@/lib/recaptcha";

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
};

export async function createExpertMeeting(payload: ExpertMeetingPayload) {
  const otpProofToken = getOtpProofToken();
  if (!otpProofToken) {
    throw new Error("OTP verification expired. Please verify again.");
  }

  try {
    const recaptchaToken = await getRecaptchaToken("expert_meeting");
    const { data } = await apiClient.post(
      "/expert-meetings",
      { ...payload, otpProofToken, recaptchaToken },
      {
        headers: {
          "x-otp-proof-token": otpProofToken,
          ...(recaptchaToken ? { "x-recaptcha-token": recaptchaToken } : {}),
        },
      }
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
