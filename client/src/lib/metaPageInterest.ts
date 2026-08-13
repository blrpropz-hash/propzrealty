/**
 * Per-page dwell + interest signals for Meta ads (custom audiences & optimization).
 */

import type { MetaProjectContext } from "@/lib/metaPixel";
import { classifyBuyerIntent, classifyUnitType, type BuyerIntentLevel } from "@/lib/metaBuyerIntelligence";

const SESSION_KEY = "propz_meta_interest_v1";
const MIN_DWELL_TO_REPORT_SEC = 8;

export type PageType =
  | "home"
  | "projects_list"
  | "project_detail"
  | "seo_landing"
  | "developer"
  | "developer_profile"
  | "compare"
  | "shortlist"
  | "other";

export type PathInterest = {
  pageType: PageType;
  path: string;
  bhk?: string;
  unitCategory?: string;
  propertyType?: string;
  locality?: string;
  projectId?: string;
  projectName?: string;
};

export type InterestProfile = {
  bhkTags: string[];
  localities: string[];
  propertyTypes: string[];
  projectIds: string[];
  projectNames: string[];
  totalDwellSeconds: number;
  projectDetailSeconds: number;
  pageViews: number;
  maxBuyerIntent: BuyerIntentLevel;
  lastPath: string;
  updatedAt: string;
};

let activePageContext: MetaProjectContext | undefined;
let activePathInterest: PathInterest | undefined;

export function setMetaPageContext(project?: MetaProjectContext): void {
  activePageContext = project;
}

export function setMetaPathInterest(interest: PathInterest | undefined): void {
  activePathInterest = interest;
}

function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Parse SEO URLs like /2-bhk-flats-in-whitefield */
export function parsePathInterest(pathname: string): PathInterest {
  const path = pathname.split("?")[0] || "/";
  const clean = path.replace(/\/+$/, "") || "/";
  const segments = clean.split("/").filter(Boolean);

  if (clean === "/") return { pageType: "home", path: clean };
  if (clean === "/projects") return { pageType: "projects_list", path: clean };
  if (clean === "/compare") return { pageType: "compare", path: clean };
  if (clean === "/shortlist") return { pageType: "shortlist", path: clean };
  if (clean === "/developers") return { pageType: "developer", path: clean };

  if (segments[0] === "developers" && segments[1]) {
    return {
      pageType: "developer_profile",
      path: clean,
      locality: slugToTitle(segments[1]),
    };
  }

  if (segments[0] === "projects") {
    if (segments.length >= 3) {
      return {
        pageType: "project_detail",
        path: clean,
        locality: slugToTitle(segments[1]),
        projectName: slugToTitle(segments[2]),
      };
    }
    if (segments.length === 2) {
      return {
        pageType: "project_detail",
        path: clean,
        projectName: slugToTitle(segments[1]),
      };
    }
  }

  const seoMatch = segments.length === 1 ? segments[0] : "";
  if (seoMatch) {
    const m = seoMatch.match(
      /^(\d(?:\.\d)?)-bhk-(flats|apartments|villas|plots)-in-(.+)$/i,
    );
    if (m) {
      const bhk = `${m[1]} BHK`;
      const prop = m[2].toLowerCase();
      const propertyType =
        prop === "villas" ? "Villa" : prop === "plots" ? "Plot" : "Apartment";
      return {
        pageType: "seo_landing",
        path: clean,
        bhk,
        unitCategory: classifyUnitType(bhk, propertyType),
        propertyType,
        locality: slugToTitle(m[3]),
      };
    }
  }

  return { pageType: "other", path: clean };
}

function readProfile(): InterestProfile {
  if (typeof sessionStorage === "undefined") {
    return emptyProfile();
  }
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return emptyProfile();
    const parsed = JSON.parse(raw) as InterestProfile;
    return { ...emptyProfile(), ...parsed };
  } catch {
    return emptyProfile();
  }
}

function emptyProfile(): InterestProfile {
  return {
    bhkTags: [],
    localities: [],
    propertyTypes: [],
    projectIds: [],
    projectNames: [],
    totalDwellSeconds: 0,
    projectDetailSeconds: 0,
    pageViews: 0,
    maxBuyerIntent: "low",
    lastPath: "/",
    updatedAt: new Date().toISOString(),
  };
}

function pushUnique(list: string[], value?: string) {
  const v = String(value || "").trim();
  if (!v || list.includes(v)) return;
  list.push(v);
  if (list.length > 12) list.shift();
}

function intentRank(level: BuyerIntentLevel): number {
  if (level === "premium-high-intent") return 4;
  if (level === "high") return 3;
  if (level === "medium") return 2;
  return 1;
}

function maxIntent(a: BuyerIntentLevel, b: BuyerIntentLevel): BuyerIntentLevel {
  return intentRank(a) >= intentRank(b) ? a : b;
}

function dwellToIntent(seconds: number, pageType: PageType): BuyerIntentLevel {
  if (pageType === "project_detail") {
    if (seconds >= 120) return "premium-high-intent";
    if (seconds >= 60) return "high";
    if (seconds >= 25) return "medium";
  }
  if (pageType === "seo_landing" && seconds >= 45) return "medium";
  if (seconds >= 90) return "medium";
  return "low";
}

export type PageEngagementPayload = {
  path: string;
  pageType: PageType;
  durationSeconds: number;
  interest: PathInterest;
  project?: MetaProjectContext;
  profile: InterestProfile;
  pageIntent: BuyerIntentLevel;
};

export function recordPageEngagement(
  pathname: string,
  durationMs: number,
): PageEngagementPayload | null {
  const durationSeconds = Math.max(0, Math.round(durationMs / 1000));
  if (durationSeconds < MIN_DWELL_TO_REPORT_SEC) return null;

  const interest = activePathInterest || parsePathInterest(pathname);
  const project = activePageContext;
  const pageType = interest.pageType;

  const profile = readProfile();
  profile.pageViews += 1;
  profile.totalDwellSeconds += durationSeconds;
  profile.lastPath = interest.path;
  profile.updatedAt = new Date().toISOString();

  if (pageType === "project_detail") {
    profile.projectDetailSeconds += durationSeconds;
    pushUnique(profile.projectIds, project?.id);
    pushUnique(profile.projectNames, project?.name || interest.projectName);
    pushUnique(profile.localities, project?.area || project?.location || interest.locality);
    pushUnique(profile.propertyTypes, project?.type);
    if (project?.sizes) {
      const cat = classifyUnitType(project.sizes, project.type);
      if (cat !== "Other") pushUnique(profile.bhkTags, cat.replace("BHK", " BHK"));
    }
  } else {
    if (interest.bhk) pushUnique(profile.bhkTags, interest.bhk);
    if (interest.unitCategory && interest.unitCategory !== "Other") {
      pushUnique(profile.bhkTags, interest.unitCategory.replace("BHK", " BHK"));
    }
    pushUnique(profile.localities, interest.locality);
    pushUnique(profile.propertyTypes, interest.propertyType);
  }

  const pageIntent = dwellToIntent(durationSeconds, pageType);
  profile.maxBuyerIntent = maxIntent(profile.maxBuyerIntent, pageIntent);

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota
  }

  return {
    path: interest.path,
    pageType,
    durationSeconds,
    interest,
    project,
    profile,
    pageIntent,
  };
}

export function getInterestProfile(): InterestProfile {
  return readProfile();
}

export function profileToMetaCustomData(profile: InterestProfile): Record<string, unknown> {
  const intent = profile.maxBuyerIntent;
  const engagementTier =
    profile.projectDetailSeconds >= 90 || intent === "premium-high-intent"
      ? "hot"
      : profile.projectDetailSeconds >= 30 || intent === "high"
        ? "warm"
        : profile.totalDwellSeconds >= 20
          ? "exploring"
          : "cold";

  return {
    interest_bhk: profile.bhkTags.slice(-3).join(", ") || undefined,
    interest_locality: profile.localities.slice(-3).join(", ") || undefined,
    interest_property_type: profile.propertyTypes.slice(-2).join(", ") || undefined,
    projects_viewed: profile.projectNames.slice(-5).join(", ") || undefined,
    project_ids: profile.projectIds.slice(-5).join(",") || undefined,
    total_dwell_seconds: profile.totalDwellSeconds,
    project_detail_seconds: profile.projectDetailSeconds,
    page_views: profile.pageViews,
    buyer_intent: intent,
    engagement_tier: engagementTier,
    content_category: "RealEstateInterest",
  };
}

export function classifyBuyerIntentFromProfile(profile: InterestProfile): BuyerIntentLevel {
  if (profile.projectDetailSeconds >= 120) return "premium-high-intent";
  if (profile.projectDetailSeconds >= 60) return "high";
  if (profile.totalDwellSeconds >= 90 || profile.bhkTags.length >= 2) return "medium";
  return classifyBuyerIntent(Math.min(100, Math.floor(profile.totalDwellSeconds / 3)));
}
