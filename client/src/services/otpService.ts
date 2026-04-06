import axios from "axios";
import type { ConfirmationResult } from "firebase/auth";
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { storeAuthSession } from "@/services/authService";
import { auth } from "@/lib/firebase";
import { getApiBaseUrl } from "@/lib/apiBase";

const API_BASE = getApiBaseUrl();
const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

const USE_DUMMY_OTP = import.meta.env.VITE_USE_DUMMY_OTP === "true";
const DUMMY_OTP_CODE = String(import.meta.env.VITE_DUMMY_OTP_CODE || "123456").trim();

const storeLeadOtpProofToken = (token?: string) => {
  if (typeof window === "undefined") {
    return;
  }

  if (token) {
    localStorage.setItem(OTP_PROOF_STORAGE_KEY, token);
  }
};

type OtpSession =
  | {
      via: "firebase";
      confirmationResult: ConfirmationResult;
      phone: string;
    }
  | {
      via: "dummy";
      phone: string;
    };

const otpSessions = new Map<string, OtpSession>();
let recaptchaVerifier: RecaptchaVerifier | null = null;

const RECAPTCHA_CONTAINER_ID = "firebase-recaptcha-container";

const getRecaptchaContainer = () => {
  if (typeof document === "undefined") {
    throw new Error("OTP is only available in browser context");
  }

  let container = document.getElementById(RECAPTCHA_CONTAINER_ID);
  if (!container) {
    container = document.createElement("div");
    container.id = RECAPTCHA_CONTAINER_ID;
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "-9999px";
    container.setAttribute("aria-hidden", "true");
    document.body.appendChild(container);
  }

  return container;
};

const clearRecaptcha = () => {
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      // ignore
    }
    recaptchaVerifier = null;
  }
};

const getRecaptchaVerifier = () => {
  if (recaptchaVerifier) {
    return recaptchaVerifier;
  }

  const container = getRecaptchaContainer();
  recaptchaVerifier = new RecaptchaVerifier(auth, container, { size: "invisible" });
  return recaptchaVerifier;
};

const makeSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const normalizePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export async function requestOtp(phone: string): Promise<{ sessionId: string; devOtp?: string }> {
  const normalizedPhone = normalizePhone(phone);

  if (!/^\d{10}$/.test(normalizedPhone)) {
    throw new Error("Phone number must be exactly 10 digits");
  }

  if (USE_DUMMY_OTP) {
    const sessionId = makeSessionId();
    otpSessions.set(sessionId, {
      via: "dummy",
      phone: normalizedPhone,
    });
    return { sessionId, devOtp: DUMMY_OTP_CODE };
  }

  const verifier = getRecaptchaVerifier();

  try {
    const confirmationResult = await signInWithPhoneNumber(auth, `+91${normalizedPhone}`, verifier);
    const sessionId = makeSessionId();

    otpSessions.set(sessionId, {
      via: "firebase",
      confirmationResult,
      phone: normalizedPhone,
    });

    return { sessionId };
  } catch (error) {
    clearRecaptcha();
    throw error;
  }
}

export async function verifyOtp(sessionId: string, otp: string, name?: string) {
  const session = otpSessions.get(sessionId);

  if (!session) {
    throw new Error("OTP session expired. Request OTP again.");
  }

  if (!/^\d{6}$/.test(String(otp || ""))) {
    throw new Error("Enter a valid 6-digit OTP");
  }

  try {
    if (session.via === "dummy") {
      otpSessions.delete(sessionId);
      const res = await axios.post(`${API_BASE}/api/otp/dev-login`, {
        phone: session.phone,
        name,
        otp,
      });
      const { token, user, otpProofToken } = res.data || {};
      if (token && user) storeAuthSession(token, user);
      storeLeadOtpProofToken(otpProofToken);
      return res.data;
    }

    const credential = await session.confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken(true);

    otpSessions.delete(sessionId);

    const res = await axios.post(`${API_BASE}/api/otp/verify-firebase`, {
      idToken,
      name,
      phone: session.phone,
    });
    const { token, user, otpProofToken } = res.data || {};
    if (token && user) storeAuthSession(token, user);
    storeLeadOtpProofToken(otpProofToken);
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
}

