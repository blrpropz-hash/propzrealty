import axios from "axios";
import type { ConfirmationResult, FirebaseError, RecaptchaVerifier } from "firebase/auth";
import { storeAuthSession } from "@/services/authService";
import { apiClient } from "@/lib/apiClient";
import { getRecaptchaToken, isRecaptchaConfigured } from "@/lib/recaptcha";

const OTP_PROOF_STORAGE_KEY = "leadOtpProofToken";

const storeLeadOtpProofToken = (token?: string) => {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(OTP_PROOF_STORAGE_KEY, token);
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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

const isCaptchaGlitchError = (error: unknown): boolean => {
  const code = String((error as { code?: string })?.code || "");
  const message = String((error as Error)?.message || "");
  return (
    code === "auth/captcha-check-failed" ||
    code === "auth/invalid-app-credential" ||
    /recaptcha|captcha|app-credential|hostname|unauthorized/i.test(`${code} ${message}`)
  );
};

type OtpSession = {
  confirmationResult: ConfirmationResult;
  phone: string;
};

const otpSessions = new Map<string, OtpSession>();
let recaptchaVerifier: RecaptchaVerifier | null = null;
/** Serialize OTP sends so overlapping modals don't fight over one reCAPTCHA widget. */
let requestOtpChain: Promise<unknown> = Promise.resolve();

type FirebaseAuthRuntime = {
  auth: import("firebase/auth").Auth;
  RecaptchaVerifier: typeof import("firebase/auth").RecaptchaVerifier;
  signInWithPhoneNumber: typeof import("firebase/auth").signInWithPhoneNumber;
};

let firebaseAuthRuntime: Promise<FirebaseAuthRuntime> | null = null;

const loadFirebaseAuth = () => {
  if (!firebaseAuthRuntime) {
    firebaseAuthRuntime = Promise.all([
      import("@/lib/firebase"),
      import("firebase/auth"),
    ]).then(([{ auth }, authMod]) => ({
      auth,
      RecaptchaVerifier: authMod.RecaptchaVerifier,
      signInWithPhoneNumber: authMod.signInWithPhoneNumber,
    }));
  }
  return firebaseAuthRuntime;
};

const RECAPTCHA_CONTAINER_ID = "firebase-recaptcha-container";

export const clearRecaptcha = () => {
  if (recaptchaVerifier) {
    try {
      recaptchaVerifier.clear();
    } catch {
      /* ignore */
    }
    recaptchaVerifier = null;
  }
};

/** Fresh DOM node each time — reusing a cleared container often breaks invisible reCAPTCHA. */
const createRecaptchaContainer = () => {
  if (typeof document === "undefined") {
    throw new Error("OTP is only available in browser context");
  }
  document.getElementById(RECAPTCHA_CONTAINER_ID)?.remove();
  const container = document.createElement("div");
  container.id = RECAPTCHA_CONTAINER_ID;
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.style.top = "-9999px";
  container.style.width = "1px";
  container.style.height = "1px";
  container.style.overflow = "hidden";
  container.setAttribute("aria-hidden", "true");
  document.body.appendChild(container);
  return container;
};

const verificationLoadError = () =>
  new Error(
    "Could not load verification. Check your internet connection, disable ad blockers for this site, confirm this domain is allowed in Firebase Authentication → Settings → Authorized domains, then try again.",
  );

const resetVerifierDom = () => {
  clearRecaptcha();
  document.getElementById(RECAPTCHA_CONTAINER_ID)?.remove();
};

/** Let Firebase load reCAPTCHA (avoids duplicate/broken manual script injection). */
const getRecaptchaVerifier = async () => {
  resetVerifierDom();
  await wait(120);
  const { auth, RecaptchaVerifier } = await loadFirebaseAuth();
  const container = createRecaptchaContainer();
  const verifier = new RecaptchaVerifier(auth, container, { size: "invisible" });
  try {
    await verifier.render();
  } catch (error) {
    resetVerifierDom();
    if (isCaptchaGlitchError(error)) {
      throw verificationLoadError();
    }
    const message = error instanceof Error ? error.message : String(error || "");
    throw error instanceof Error ? error : new Error(message || "Verification failed");
  }
  recaptchaVerifier = verifier;
  return verifier;
};

const makeSessionId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const normalizePhone = (phone: string) => phone.replace(/\D/g, "").slice(-10);

const fetchOtpVerifyRecaptchaToken = async (): Promise<string> => {
  if (!isRecaptchaConfigured()) return "";

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const token = await getRecaptchaToken("otp_verify");
      if (token) return token;
    } catch (error) {
      lastError = error;
    }
    await wait(350);
  }

  throw new Error(
    lastError instanceof Error
      ? lastError.message
      : "Security verification failed. Please reload the page and try again.",
  );
};

async function requestOtpInternal(phone: string): Promise<{ sessionId: string }> {
  const normalizedPhone = normalizePhone(phone);

  if (!/^\d{10}$/.test(normalizedPhone)) {
    throw new Error("Phone number must be exactly 10 digits");
  }

  const { auth, signInWithPhoneNumber } = await loadFirebaseAuth();

  const attemptSend = async () => {
    const verifier = await getRecaptchaVerifier();
    return signInWithPhoneNumber(auth, `+91${normalizedPhone}`, verifier);
  };

  try {
    let confirmationResult: ConfirmationResult | undefined;
    let lastError: unknown;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        if (attempt > 0) {
          resetVerifierDom();
          await wait(250 * attempt);
        }
        confirmationResult = await attemptSend();
        break;
      } catch (error) {
        lastError = error;
        if (!isCaptchaGlitchError(error) || attempt === 2) {
          throw error;
        }
      }
    }

    if (!confirmationResult) {
      throw lastError instanceof Error ? lastError : new Error("Could not send OTP");
    }

    const sessionId = makeSessionId();
    otpSessions.set(sessionId, { confirmationResult, phone: normalizedPhone });
    return { sessionId };
  } catch (error) {
    resetVerifierDom();
    const code = (error as { code?: string })?.code || "";
    if (code === "auth/invalid-app-credential" || code === "auth/unauthorized-domain") {
      throw verificationLoadError();
    }
    throw new Error(friendlyFirebaseError(error));
  }
}

export async function requestOtp(phone: string): Promise<{ sessionId: string }> {
  const run = requestOtpChain.then(
    () => requestOtpInternal(phone),
    () => requestOtpInternal(phone),
  );
  requestOtpChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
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
    resetVerifierDom();

    const recaptchaToken = await fetchOtpVerifyRecaptchaToken();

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
