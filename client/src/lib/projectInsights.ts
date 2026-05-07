import type { Project } from "@/services/projectService";

export type RiskLevel = "Low" | "Medium" | "High";

/**
 * Commute hubs intentionally limited to well-known Bengaluru tech parks/campuses.
 * This keeps filtering focused and predictable for working professionals.
 */
const HUB_PROFILES: Record<string, { label: string; keywords: string[]; peak: number; offPeak: number }> = {
  manyata: {
    label: "Manyata Tech Park",
    keywords: ["manyata", "nagawara", "hebbal", "thanisandra"],
    peak: 36,
    offPeak: 24,
  },
  itpl: {
    label: "ITPL / ITPB (Whitefield)",
    keywords: ["itpl", "itpb", "whitefield", "kadugodi", "hopefarm", "brookefield"],
    peak: 34,
    offPeak: 22,
  },
  ecospace: {
    label: "RMZ EcoSpace (Bellandur)",
    keywords: ["ecospace", "bellandur", "devarabeesanahalli", "sarjapur road"],
    peak: 33,
    offPeak: 21,
  },
  ecoworld: {
    label: "Embassy TechVillage / EcoWorld",
    keywords: ["ecoworld", "techtvillage", "tech village", "kadubeesanahalli", "bellandur"],
    peak: 34,
    offPeak: 22,
  },
  bagmane: {
    label: "Bagmane Tech Park",
    keywords: ["bagmane", "cv raman nagar", "mahadevapura", "doddanekundi"],
    peak: 35,
    offPeak: 23,
  },
  globalVillage: {
    label: "Global Village Tech Park",
    keywords: ["global village", "rajarajeshwari nagar", "rr nagar", "mysore road", "kengeri"],
    peak: 38,
    offPeak: 26,
  },
  ecityPhase1: {
    label: "Electronic City Phase 1",
    keywords: ["electronic city", "electronics city", "ecity", "phase 1", "huskur"],
    peak: 37,
    offPeak: 25,
  },
  ecityPhase2: {
    label: "Electronic City Phase 2",
    keywords: ["electronic city phase 2", "ecity phase 2", "bommasandra", "neeladri"],
    peak: 39,
    offPeak: 27,
  },
};

function parseFirstNumber(input?: string): number {
  if (!input) return 0;
  const m = input.match(/\d+(?:\.\d+)?/g);
  if (!m || m.length === 0) return 0;
  return Number(m[0]) || 0;
}

export function estimatePriceInLakh(project: Project): number {
  const raw = project.priceRange || "";
  const normalized = raw.toLowerCase();
  const n = parseFirstNumber(raw);
  if (!n) return 0;

  if (normalized.includes("cr")) return n * 100;
  return n;
}

export function computeDealScore(project: Project): number {
  let score = 50;
  const priceL = estimatePriceInLakh(project);

  if (priceL > 0) {
    if (priceL <= 90) score += 10;
    else if (priceL <= 160) score += 7;
    else if (priceL <= 260) score += 4;
    else score -= 4;
  }

  const status = (project.status || "").toLowerCase();
  if (status.includes("ready")) score += 14;
  else if (status.includes("under")) score += 4;
  else if (status.includes("launch")) score += 2;
  else if (status.includes("upcoming")) score -= 2;

  if ((project.rera || "").trim()) score += 10;

  const hasAmenities = (project.amenities || []).length;
  if (hasAmenities >= 10) score += 8;
  else if (hasAmenities >= 6) score += 5;
  else if (hasAmenities >= 3) score += 2;

  const hasUnitBreakup = (project.unitConfigs || []).length > 0;
  if (hasUnitBreakup) score += 4;

  if ((project.pricePerSqft || "").trim()) score += 3;

  return Math.max(20, Math.min(95, Math.round(score)));
}

export function computeRisk(project: Project): { level: RiskLevel; score: number } {
  let risk = 55;
  const status = (project.status || "").toLowerCase();

  if (status.includes("ready")) risk -= 20;
  if (status.includes("under")) risk += 6;
  if (status.includes("launch")) risk += 12;
  if (status.includes("upcoming")) risk += 16;

  if ((project.rera || "").trim()) risk -= 14;
  else risk += 8;

  if ((project.unitConfigs || []).length > 0) risk -= 6;
  if ((project.amenities || []).length >= 8) risk -= 4;

  const score = Math.max(10, Math.min(90, Math.round(risk)));
  const level: RiskLevel = score <= 35 ? "Low" : score <= 60 ? "Medium" : "High";

  return { level, score };
}

export function estimateCommuteMinutes(project: Project, selectedHub: string): { peak: number; offPeak: number } {
  const profile = HUB_PROFILES[selectedHub];
  if (!profile) return { peak: 0, offPeak: 0 };

  const lookup = `${project.area || ""} ${project.location || ""}`.toLowerCase();
  const keywordMatch = profile.keywords.some((k) => lookup.includes(k));

  if (keywordMatch) {
    return { peak: profile.peak, offPeak: profile.offPeak };
  }

  return { peak: profile.peak + 18, offPeak: profile.offPeak + 12 };
}

export function getCommuteHubs() {
  return Object.entries(HUB_PROFILES).map(([key, value]) => ({ key, label: value.label }));
}

function summarizeStrength(project: Project): string {
  const score = computeDealScore(project);
  const risk = computeRisk(project);

  if (score >= 75 && risk.level === "Low") return "high confidence for end-use buyers";
  if (score >= 65) return "balanced value with decent upside";
  if (risk.level === "High") return "higher upside but execution risk";
  return "situational fit depending on your priorities";
}

export function buildCompareNarrative(projects: Project[]): string[] {
  if (projects.length < 2) return [];

  const bestPrice = [...projects].sort((a, b) => estimatePriceInLakh(a) - estimatePriceInLakh(b))[0];
  const readyToMove = projects.find((p) => (p.status || "").toLowerCase().includes("ready"));
  const amenityLeader = [...projects].sort((a, b) => (b.amenities || []).length - (a.amenities || []).length)[0];

  return [
    `${bestPrice.name} is the most budget-friendly option in this compare set based on starting price.`,
    `${amenityLeader.name} stands out for lifestyle depth with a stronger amenity mix than the rest.`,
    `${(readyToMove || projects[0]).name} is the better pick if your priority is occupancy readiness and timeline confidence.`,
  ];
}

export function calculateBudgetPlan(priceLakh: number, downPaymentPct: number, years: number, annualRate: number) {
  const total = Math.max(0, priceLakh * 100000);
  const downPayment = total * (downPaymentPct / 100);
  const loan = Math.max(0, total - downPayment);
  const months = Math.max(1, years * 12);
  const monthlyRate = annualRate / 12 / 100;

  const emi =
    monthlyRate === 0
      ? loan / months
      : (loan * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);

  const registration = total * 0.067;
  const interiors = total * 0.04;
  const totalUpfront = downPayment + registration + interiors;

  return {
    total,
    downPayment,
    loan,
    emi,
    registration,
    interiors,
    totalUpfront,
  };
}
