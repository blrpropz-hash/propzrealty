/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** Backend API origin — no trailing slash, no /api suffix (e.g. https://api.propzrealty.in). */
  readonly VITE_API_URL?: string;

  /** Optional absolute origin for bundled project images (filename-only from API). */
  readonly VITE_PROJECT_IMAGE_ORIGIN?: string;
  /** Public site URL for canonical links and Open Graph (no trailing slash). E.g. https://propzrealty.in */
  readonly VITE_PUBLIC_URL?: string;
  /** @deprecated use VITE_PUBLIC_URL */
  readonly VITE_SITE_ORIGIN?: string;

  /** Only for local/dev: allow skipping OTP in some marketing forms. Default: verification required. */
  readonly VITE_ALLOW_OTP_BYPASS?: string;

  // Firebase web SDK — required in production for SMS Phone Auth.
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string;
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_MEASUREMENT_ID?: string;

  /** GA4 Measurement ID (e.g. G-C3V6CYMQEX). Defaults in code if unset. */
  readonly VITE_GA4_MEASUREMENT_ID?: string;

  /** Public Calendly booking URL for expert meeting CTA embed. */
  readonly VITE_CALENDLY_EXPERT_MEETING_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
