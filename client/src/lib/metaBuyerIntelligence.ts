/**
 * Buyer classification helpers for Meta custom_data and engagement scoring.
 */

export type UnitTypeCategory =
  | "Studio"
  | "1BHK"
  | "2BHK"
  | "3BHK"
  | "4BHK"
  | "Villa"
  | "Plot"
  | "Other";

export type BudgetSegment =
  | "Under 50L"
  | "50L-1Cr"
  | "1Cr-2Cr"
  | "2Cr-5Cr"
  | "5Cr+"
  | "Unknown";

export type BuyerIntentLevel = "low" | "medium" | "high" | "premium-high-intent";

/** Parse "2 BHK", "2.5 BHK", "Studio", "4 BHK Villa" → category */
export function classifyUnitType(rawType?: string, propertyType?: string): UnitTypeCategory {
  const t = String(rawType || "").toLowerCase();
  const prop = String(propertyType || "").toLowerCase();

  if (t.includes("studio")) return "Studio";
  if (t.includes("plot") || prop.includes("plot")) return "Plot";
  if (t.includes("villa") || prop.includes("villa")) return "Villa";

  const bhk = t.match(/(\d+(?:\.\d+)?)\s*bhk/);
  if (bhk) {
    const n = parseFloat(bhk[1]);
    if (n <= 1) return "1BHK";
    if (n <= 2) return "2BHK";
    if (n <= 3) return "3BHK";
    return "4BHK";
  }

  if (prop.includes("villa")) return "Villa";
  if (prop.includes("plot")) return "Plot";
  return "Other";
}

/** Normalize pill label for UI grouping */
export function normalizeBhkPillLabel(rawType?: string, propertyType?: string): string {
  const cat = classifyUnitType(rawType, propertyType);
  if (cat === "Villa") return "Villa";
  if (cat === "Plot") return "Plot";
  if (cat === "Studio") return "Studio";
  if (cat === "Other") {
    const trimmed = String(rawType || "").trim();
    return trimmed || "Other";
  }
  return cat.replace("BHK", " BHK");
}

/** Parse ₹ price strings → INR lakhs for segmenting */
export function parsePriceToLakhs(price?: string): number | null {
  const raw = String(price || "").toLowerCase();
  const nums = raw.match(/[\d.]+/g);
  if (!nums?.length) return null;
  const value = parseFloat(nums[0]);
  if (!Number.isFinite(value)) return null;
  if (/cr|crore/.test(raw)) return value * 100;
  if (/lakh|lac|l\b/.test(raw)) return value;
  if (value > 1000) return value / 100_000;
  return value;
}

export function classifyBudgetSegment(price?: string, priceRange?: string): BudgetSegment {
  const lakhs = parsePriceToLakhs(price) ?? parsePriceToLakhs(priceRange);
  if (lakhs === null) return "Unknown";
  if (lakhs < 50) return "Under 50L";
  if (lakhs < 100) return "50L-1Cr";
  if (lakhs < 200) return "1Cr-2Cr";
  if (lakhs < 500) return "2Cr-5Cr";
  return "5Cr+";
}

export type EngagementSignals = {
  viewedConfigCount: number;
  bhkSwitchCount: number;
  zoomOpenCount: number;
  carouselInteractionCount: number;
  brochureDownloadCount: number;
  whatsappClickCount: number;
  dwellSeconds: number;
};

export function computeEngagementScore(signals: EngagementSignals): number {
  let score = 0;
  score += Math.min(signals.viewedConfigCount * 15, 45);
  score += Math.min(signals.bhkSwitchCount * 8, 24);
  score += Math.min(signals.zoomOpenCount * 20, 40);
  score += Math.min(signals.carouselInteractionCount * 5, 15);
  score += Math.min(signals.brochureDownloadCount * 25, 25);
  score += Math.min(signals.whatsappClickCount * 30, 30);
  score += Math.min(Math.floor(signals.dwellSeconds / 8), 40);
  return Math.min(100, score);
}

export function classifyBuyerIntent(score: number): BuyerIntentLevel {
  if (score >= 80) return "premium-high-intent";
  if (score >= 50) return "high";
  if (score >= 25) return "medium";
  return "low";
}

export function configTrackingKey(type: string, size: string): string {
  return `${type}::${size}`.toLowerCase().trim();
}
