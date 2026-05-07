const RECAPTCHA_SCRIPT_ID = "google-recaptcha-v3";
const RECAPTCHA_SCRIPT_PREFIX = "https://www.google.com/recaptcha/api.js?render=";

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

const loadRecaptchaScript = async (siteKey: string): Promise<GrecaptchaV3> => {
  if (typeof window === "undefined") {
    throw new Error("Security verification is unavailable in this environment.");
  }

  if (window.grecaptcha) return window.grecaptcha;

  const existing = document.getElementById(RECAPTCHA_SCRIPT_ID) as HTMLScriptElement | null;
  if (!existing) {
    const script = document.createElement("script");
    script.id = RECAPTCHA_SCRIPT_ID;
    script.src = `${RECAPTCHA_SCRIPT_PREFIX}${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }

  return new Promise<GrecaptchaV3>((resolve, reject) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (window.grecaptcha) {
        window.clearInterval(timer);
        resolve(window.grecaptcha);
        return;
      }
      if (Date.now() - start > 12000) {
        window.clearInterval(timer);
        reject(new Error("Security verification failed to load."));
      }
    }, 100);
  });
};

export const getRecaptchaToken = async (action = "submit"): Promise<string> => {
  const siteKey = getSiteKey();
  if (!siteKey) return "";

  const grecaptcha = await loadRecaptchaScript(siteKey);

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error("Security verification timed out. Please try again."));
    }, 15000);

    grecaptcha.ready(() => {
      grecaptcha.execute(siteKey, { action })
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
