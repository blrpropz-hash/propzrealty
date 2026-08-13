/**
 * High-level Meta events — browser pixel + CAPI relay with shared event_id.
 * Call ONLY after successful business actions (lead saved, booking confirmed, etc.).
 */

import {
  classifyBudgetSegment,
  classifyUnitType,
  type BuyerIntentLevel,
} from "@/lib/metaBuyerIntelligence";
import {
  buildProjectCustomData,
  createMetaEventId,
  parsePriceRangeToValue,
  type MetaProjectContext,
  trackMeta,
  trackMetaCustom,
} from "@/lib/metaPixel";
import { relayMetaEvent } from "@/lib/metaCapiRelay";
import {
  profileToMetaCustomData,
  type PageEngagementPayload,
  type InterestProfile,
} from "@/lib/metaPageInterest";

function emit(
  eventName: string,
  customData: Record<string, unknown>,
  userData?: { phone?: string; email?: string; firstName?: string; lastName?: string },
  eventId?: string,
): string {
  const id = eventId || createMetaEventId();
  trackMeta(eventName, customData, id);
  relayMetaEvent({
    eventName,
    eventId: id,
    customData,
    userData,
  });
  return id;
}

export type LeadMetaContext = {
  name?: string;
  phone?: string;
  email?: string;
  location?: string;
  projectInterested?: string;
  budget?: string;
  configuration?: string;
  source?: string;
  contactMethod?: "whatsapp" | "call" | "form" | "website";
  project?: MetaProjectContext;
};

/** After successful POST /public/leads — browser pixel only; CAPI sent server-side with same event_id */
export function trackLeadSuccess(ctx: LeadMetaContext, eventId?: string): string {
  const id = eventId || createMetaEventId();
  const projectData = buildProjectCustomData(ctx.project);
  const customData: Record<string, unknown> = {
    ...projectData,
    lead_source: ctx.source || "Website",
    contact_method: ctx.contactMethod,
    locality: ctx.location || projectData.locality,
    budget: ctx.budget,
    bhk: ctx.configuration,
    project_interested: ctx.projectInterested,
    content_name: ctx.projectInterested || ctx.project?.name,
  };
  trackMeta("Lead", customData, id);
  return id;
}

/** WhatsApp / call — after lead saved */
export function trackContactSuccess(ctx: LeadMetaContext, eventId?: string): string {
  const id = eventId || createMetaEventId();
  const projectData = buildProjectCustomData(ctx.project);
  const customData: Record<string, unknown> = {
    ...projectData,
    contact_method: ctx.contactMethod || "whatsapp",
    lead_source: ctx.source || "WhatsApp",
    project_interested: ctx.projectInterested,
  };
  trackMeta("Contact", customData, id);
  relayMetaEvent({
    eventName: "Contact",
    eventId: id,
    customData,
    userData: { phone: ctx.phone, email: ctx.email },
  });
  return id;
}

/** Site visit / expert Calendly — after API success */
export function trackScheduleSuccess(
  ctx: {
    projectName?: string;
    visitDate?: string;
    visitTime?: string;
    visitType?: string;
    phone?: string;
    email?: string;
    name?: string;
    project?: MetaProjectContext;
  },
  eventId?: string,
): string {
  const projectData = buildProjectCustomData(ctx.project);
  const customData: Record<string, unknown> = {
    ...projectData,
    content_name: ctx.projectName || ctx.project?.name,
    visit_type: ctx.visitType || "site_visit",
    visit_date: ctx.visitDate,
    visit_time: ctx.visitTime,
  };
  const parts = String(ctx.name || "").trim().split(/\s+/);
  return emit(
    "Schedule",
    customData,
    { phone: ctx.phone, email: ctx.email, firstName: parts[0], lastName: parts.slice(1).join(" ") || undefined },
    eventId,
  );
}

/** OTP signup — after verifyOtp success */
export function trackCompleteRegistrationSuccess(
  ctx: { phone?: string; email?: string; name?: string },
  eventId?: string,
): string {
  const parts = String(ctx.name || "").trim().split(/\s+/);
  return emit(
    "CompleteRegistration",
    { registration_method: "otp", status: "completed" },
    {
      phone: ctx.phone,
      email: ctx.email,
      firstName: parts[0],
      lastName: parts.slice(1).join(" ") || undefined,
    },
    eventId,
  );
}

/** Project detail loaded */
export function trackViewContentSuccess(project: MetaProjectContext, eventId?: string): string {
  const customData = buildProjectCustomData(project);
  return emit("ViewContent", customData, undefined, eventId);
}

export type SearchMetaContext = {
  searchQuery?: string;
  area?: string;
  type?: string;
  bhk?: string;
  priceMin?: number;
  priceMax?: number;
  developer?: string;
};

/** Meaningful filter/search change */
export function trackSearchSuccess(ctx: SearchMetaContext, eventId?: string): string {
  const searchString = [
    ctx.searchQuery,
    ctx.area && ctx.area !== "all" ? `area:${ctx.area}` : "",
    ctx.type && ctx.type !== "all" ? `type:${ctx.type}` : "",
    ctx.bhk && ctx.bhk !== "all" ? `bhk:${ctx.bhk}` : "",
    ctx.developer && ctx.developer !== "all" ? `dev:${ctx.developer}` : "",
    ctx.priceMin || ctx.priceMax ? `budget:${ctx.priceMin || 0}-${ctx.priceMax || 500}` : "",
  ]
    .filter(Boolean)
    .join(" | ");

  if (!searchString.trim()) return "";

  const customData: Record<string, unknown> = {
    search_string: searchString,
    locality: ctx.area,
    property_type: ctx.type,
    bhk: ctx.bhk,
    budget_min: ctx.priceMin,
    budget_max: ctx.priceMax,
    developer: ctx.developer,
  };

  return emit("Search", customData, undefined, eventId);
}

export type FloorPlanViewReason =
  | "section_open"
  | "card_view"
  | "bhk_change"
  | "carousel_scroll"
  | "zoom_open"
  | "image_click"
  | "price_sheet_download";

export type FloorPlanMetaContext = {
  projectId?: string;
  projectSlug?: string;
  projectName?: string;
  propertyType?: string;
  locality?: string;
  unitType?: string;
  size?: string;
  price?: string;
  priceRange?: string;
};

function buildFloorPlanCustomData(
  ctx: FloorPlanMetaContext,
  extra?: Record<string, unknown>,
): Record<string, unknown> {
  const unitCategory = classifyUnitType(ctx.unitType, ctx.propertyType);
  const budgetSegment = classifyBudgetSegment(ctx.price, ctx.priceRange);
  const slug = ctx.projectSlug || ctx.projectId || "project";
  const unitSlug = (ctx.unitType || "unit").toLowerCase().replace(/\s+/g, "-");

  return {
    content_name: `${ctx.projectName || "Project"} ${ctx.unitType || ""} Floor Plan`.trim(),
    content_category: "FloorPlan",
    property_type: ctx.propertyType,
    locality: ctx.locality,
    bhk: ctx.unitType,
    unit_category: unitCategory,
    size: ctx.size,
    budget_segment: budgetSegment,
    content_ids: [`${slug}-${unitSlug}`],
    content_type: "floorplan",
    project_id: ctx.projectId,
    project_name: ctx.projectName,
    currency: "INR",
    value: parsePriceRangeToValue(ctx.price || ctx.priceRange),
    ...extra,
  };
}

function emitCustom(
  eventName: string,
  customData: Record<string, unknown>,
  eventId?: string,
): string {
  const id = eventId || createMetaEventId();
  trackMetaCustom(eventName, customData, id);
  relayMetaEvent({ eventName, eventId: id, customData });
  return id;
}

/** Floor plan ViewContent — debounced at session layer */
export function trackFloorPlanViewContent(
  ctx: FloorPlanMetaContext,
  reason: FloorPlanViewReason,
  eventId?: string,
): string {
  const customData = buildFloorPlanCustomData(ctx, {
    interaction_reason: reason,
  });
  return emit("ViewContent", customData, undefined, eventId);
}

/** High-intent floor plan engagement */
export function trackHighIntentFloorPlan(
  ctx: FloorPlanMetaContext & {
    engagementScore: number;
    dwellSeconds?: number;
    buyerIntent: BuyerIntentLevel;
    viewedMultipleConfigs?: boolean;
  },
  eventId?: string,
): string {
  const customData = buildFloorPlanCustomData(ctx, {
    engagement_score: ctx.engagementScore,
    dwell_seconds: ctx.dwellSeconds,
    buyer_intent: ctx.buyerIntent,
    viewed_multiple_configs: Boolean(ctx.viewedMultipleConfigs),
    interest_signal: "floor_plan_high_intent",
  });
  return emitCustom("HighIntentFloorPlanView", customData, eventId);
}

/** Fired when user leaves a page — use for Meta custom audiences by interest + dwell time */
export function trackPageEngagementMeta(payload: PageEngagementPayload, eventId?: string): string {
  const profileData = profileToMetaCustomData(payload.profile);
  const customData: Record<string, unknown> = {
    ...profileData,
    page_path: payload.path,
    page_type: payload.pageType,
    duration_seconds: payload.durationSeconds,
    page_intent: payload.pageIntent,
    content_name: payload.project?.name || payload.interest.projectName || payload.path,
    locality: payload.project?.area || payload.project?.location || payload.interest.locality,
    property_type: payload.project?.type || payload.interest.propertyType,
    bhk: payload.interest.bhk || payload.project?.sizes,
    project_id: payload.project?.id,
    project_name: payload.project?.name,
    content_ids: payload.project?.id ? [payload.project.id] : undefined,
    content_type: payload.pageType === "project_detail" ? "product" : "page",
  };
  return emitCustom("PageEngagement", customData, eventId);
}

/**
 * Session interest rollup — fire on warm/hot engagement for lookalike / retargeting audiences.
 */
export function trackUserInterestMeta(profile: InterestProfile, eventId?: string): string {
  const customData = profileToMetaCustomData(profile);
  const tier = customData.engagement_tier;
  if (tier === "cold") return "";
  return emitCustom("UserInterest", customData, eventId);
}

/** Brochure / floor plan PDF download */
export function trackBrochureDownloadMeta(
  ctx: FloorPlanMetaContext,
  eventId?: string,
): string {
  const customData = buildFloorPlanCustomData(ctx, {
    download_type: "brochure",
  });
  return emitCustom("BrochureDownload", customData, eventId);
}
