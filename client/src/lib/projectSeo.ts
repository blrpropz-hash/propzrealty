const envOrigin =
  typeof import.meta.env.VITE_SITE_ORIGIN === "string" ? import.meta.env.VITE_SITE_ORIGIN.trim().replace(/\/+$/, "") : "";

export const SITE_ORIGIN = envOrigin || "https://propz.in";

export const ABOUT_PAGE_TITLE = "About Propz Realty | Developer-direct real estate in Bengaluru";

export const ABOUT_PAGE_DESCRIPTION =
  "Propz Realty is a buyer-first platform for developer-direct listings: browse, compare, and enquire with zero brokerage and no paid rankings.";
