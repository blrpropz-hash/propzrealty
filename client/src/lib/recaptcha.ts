const RECAPTCHA_SCRIPT_ID = "google-recaptcha-v3";
const RECAPTCHA_SCRIPT_HOSTS = [
  "https://www.google.com/recaptcha/api.js?render=",
  "https://www.recaptcha.net/recaptcha/api.js?render=",
];

type GrecaptchaV3 = {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: GrecaptchaV3;
  }
}

const getSiteKey = () => String(import.meta.env.VITE_RECAPTCHA_SITE_KEY || "").trim();

export const isRecaptchaConfigured = () => Boolean(getSiteKey());

const loadRecaptchaScript = async (siteKey: string): Promise<GrecaptchaV3> => {
  if (typeof window === "undefined") {
    throw new Error("Security verification is unavailable in this environment.");
  }

  if (window.grecaptcha) return window.grecaptcha;

  const loadScript = (src: string) =>
    new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.id = RECAPTCHA_SCRIPT_ID;
      script.src = src;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("recaptcha-script-error"));
      document.head.appendChild(script);
    });

  const waitForGrecaptcha = (timeoutMs = 12000) =>
    new Promise<GrecaptchaV3>((resolve, reject) => {
      const start = Date.now();
      const timer = window.setInterval(() => {
        if (window.grecaptcha) {
          window.clearInterval(timer);
          resolve(window.grecaptcha);
          return;
        }
        if (Date.now() - start > timeoutMs) {
          window.clearInterval(timer);
          reject(new Error("Security verification failed to load."));
        }
      }, 100);
    });

  const existing = document.getElementById(RECAPTCHA_SCRIPT_ID) as HTMLScriptElement | null;
  if (existing) {
    try {
      return await waitForGrecaptcha(8000);
    } catch {
      // Stale/broken script tag — remove and reload.
      existing.remove();
      delete window.grecaptcha;
    }
  }

  let loaded = false;
  for (const prefix of RECAPTCHA_SCRIPT_HOSTS) {
    try {
      await loadScript(`${prefix}${encodeURIComponent(siteKey)}`);
      loaded = true;
      break;
    } catch {
      document.getElementById(RECAPTCHA_SCRIPT_ID)?.remove();
    }
  }
  if (!loaded) {
    throw new Error("Security verification failed to load. Disable ad blockers and try again.");
  }

  return waitForGrecaptcha();
};

const executeRecaptcha = async (siteKey: string, action: string): Promise<string> => {
  const grecaptcha = await loadRecaptchaScript(siteKey);

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("Security verification timed out. Please try again."));
    }, 15000);

    grecaptcha.ready(() => {
      grecaptcha
        .execute(siteKey, { action })
        .then((token) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          resolve(String(token || "").trim());
        })
        .catch(() => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timeout);
          reject(new Error("Security verification failed. Please retry."));
        });
    });
  });
};

export const getRecaptchaToken = async (action = "submit"): Promise<string> => {
  const siteKey = getSiteKey();
  if (!siteKey) return "";

  try {
    const token = await executeRecaptcha(siteKey, action);
    if (token) return token;
  } catch {
    // One retry after a short pause — common when Firebase invisible + v3 overlap.
    await new Promise<void>((resolve) => setTimeout(resolve, 400));
  }

  const token = await executeRecaptcha(siteKey, action);
  if (!token) {
    throw new Error("Security verification failed. Please reload and try again.");
  }
  return token;
};
