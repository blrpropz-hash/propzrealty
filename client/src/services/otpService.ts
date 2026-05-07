import axios from "axios";
import type { ConfirmationResult, FirebaseError } from "firebase/auth";
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { storeAuthSession } from "@/services/authService";
import { auth } from "@/lib/firebase";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken } from "@/lib/recaptcha";

const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

const storeLeadOtpProofToken = (token?: string) => {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(OTP_PROOF_STORAGE_KEY, token);
};

/** Map Firebase error codes to friendly user messages. */
const friendlyFirebaseError = (error: unknown): string => {
  const code = (error as FirebaseError)?.code ?? "";
  switch (code) {
    case "auth/invalid-verification-code":
      return "Incorrect OTP. Please double-check and try again.";
    case "auth/code-expired":
    case "auth/session-expired":
      return "OTP has expired. Please request a new code.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "auth/captcha-check-failed":
    case "auth/invalid-app-credential":
      return "Verification check failed. Please reload the page and try again.";
    case "auth/invalid-phone-number":
      return "Invalid phone number. Please check and try again.";
    case "auth/quota-exceeded":
      return "SMS quota exceeded. Please try again later.";
    default:
      return (error instanceof Error && error.message) ? error.message : "Verification failed. Please try again.";
  }
};

type OtpSession = {
  confirmationResult: ConfirmationResult;
  phone: string;
};

const otpSessions = new Map<string, OtpSession>();
let recaptchaVerifier: RecaptchaVerifier | null = null;

const RECAPTCHA_CONTAINER_ID = "firebase-recaptcha-container";
const RECAPTCHA_API_SRC = "https://www.google.com/recaptcha/api.js?render=explicit";
const RECAPTCHA_SCRIPT_ID = "google-recaptcha-api";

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

export const clearRecaptcha = () => {
  if (recaptchaVerifier) {
    try { recaptchaVerifier.clear(); } catch { /* ignore */ }
    recaptchaVerifier = null;
  }
};

const getRecaptchaVerifier = () => {
  // Always clear before creating to avoid reusing a consumed verifier
  clearRecaptcha();
  const container = getRecaptchaContainer();
  recaptchaVerifier = new RecaptchaVerifier(auth, container, { size: "invisible" });
  return recaptchaVerifier;
};

const ensureRecaptchaScript = async () => {
  if (typeof document === "undefined") {
    throw new Error("OTP is only available in browser context");
  }

  const hasGrecaptcha = typeof (window as Window & { grecaptcha?: unknown }).grecaptcha !== "undefined";
  if (hasGrecaptcha) return;

  const existing = document.getElementById(RECAPTCHA_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    await new Promise<void>((resolve, reject) => {
      if ((window as Window & { grecaptcha?: unknown }).grecaptcha) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load reCAPTCHA script")), { once: true });
    });
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.id = RECAPTCHA_SCRIPT_ID;
    script.src = RECAPTCHA_API_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load reCAPTCHA script"));
    document.head.appendChild(script);
  });
};

const makeSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const normalizePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

export async function requestOtp(phone: string): Promise<{ sessionId: string }> {
  const normalizedPhone = normalizePhone(phone);

  if (!/^\d{10}$/.test(normalizedPhone)) {
    throw new Error("Phone number must be exactly 10 digits");
  }

  await ensureRecaptchaScript();
  const verifier = getRecaptchaVerifier();

  try {
    const confirmationResult = await signInWithPhoneNumber(auth, `+91${normalizedPhone}`, verifier);
    const sessionId = makeSessionId();

    otpSessions.set(sessionId, { confirmationResult, phone: normalizedPhone });
    return { sessionId };
  } catch (error) {
    clearRecaptcha();
    throw new Error(friendlyFirebaseError(error));
  }
}

export async function verifyOtp(
  sessionId: string,
  otp: string,
  name?: string,
  mode?: "login" | "signup",
  password?: string,
  username?: string,
) {
  const session = otpSessions.get(sessionId);

  if (!session) {
    throw new Error("OTP session expired. Please request a new code.");
  }

  if (!/^\d{6}$/.test(String(otp || ""))) {
    throw new Error("Enter a valid 6-digit OTP");
  }

  // Step 1: Confirm OTP with Firebase
  let credential;
  try {
    credential = await session.confirmationResult.confirm(otp);
  } catch (firebaseError) {
    throw new Error(friendlyFirebaseError(firebaseError));
  }

  // Step 2: Get Firebase ID token and verify with our backend
  try {
    const idToken = await credential.user.getIdToken(true);
    otpSessions.delete(sessionId);
    const recaptchaToken = await getRecaptchaToken("otp_verify");

    const payload: Record<string, unknown> = {
      idToken,
      name,
      phone: session.phone,
      mode,
      password,
      recaptchaToken,
    };
    if (username !== undefined && username !== "") {
      payload.username = username;
    }

    const res = await apiClient.post("/otp/verify-firebase", payload, {
      headers: recaptchaToken ? { "x-recaptcha-token": recaptchaToken } : undefined,
    });
    const { user, otpProofToken } = res.data || {};
    if (user) storeAuthSession(user);
    storeLeadOtpProofToken(otpProofToken);
    return res.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data) {
      const body = error.response.data as { message?: string; errors?: string[] };
      if (body.message) throw new Error(body.message);
      if (Array.isArray(body.errors) && body.errors.length) throw new Error(body.errors.join("; "));
    }
    throw error;
  }
}
