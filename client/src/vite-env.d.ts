/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional absolute origin for bundled project images (filename-only from API). */
  readonly VITE_PROJECT_IMAGE_ORIGIN?: string;
  /** Public site URL for canonical links and Open Graph (no trailing slash). */
  readonly VITE_SITE_ORIGIN?: string;
  /** @deprecated No longer read — use VITE_ALLOW_OTP_BYPASS. */
  readonly VITE_BYPASS_OTP?: string;
  readonly VITE_REQUIRE_OTP?: string;
  /** Only for local/dev: allow skipping OTP in some marketing forms. Default: verification required. */
  readonly VITE_ALLOW_OTP_BYPASS?: string;
}
