import { DEFAULT_SITE_ORIGIN, getSiteOrigin } from "@/lib/siteUrl";

/** @deprecated Prefer `getSiteOrigin()` or `buildCanonicalUrl()` from `@/lib/siteUrl`. */
export const SITE_ORIGIN = getSiteOrigin() || DEFAULT_SITE_ORIGIN;

export const ABOUT_PAGE_TITLE = "About Propz Realty | Developer-direct real estate in Bengaluru";

export const ABOUT_PAGE_DESCRIPTION =
  "Propz Realty is a buyer-first advisory for developer-direct listings in Bengaluru: discover verified homes, connect with a Property Advisor, and receive a personalized match.";
