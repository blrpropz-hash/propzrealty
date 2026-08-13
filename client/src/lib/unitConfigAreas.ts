export type UnitConfigAreas = {
  type: string;
  size?: string;
  superBuiltUp?: string;
  carpetArea?: string;
  price: string;
  floorPlanUrl?: string;
  floorPlanAlt?: string;
};

const stripSqFtSuffix = (value: string) =>
  String(value || "")
    .trim()
    .replace(/\s*sq\.?\s*ft\.?$/i, "")
    .trim();

export const formatAreaSqFt = (value?: string): string => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/sq/i.test(raw)) return raw;
  const num = raw.match(/^[\d,./]+$/);
  if (num) return `${num[0]} sqft`;
  return raw;
};

/** Parse legacy combined `size` string into super built-up + carpet. */
export function parseLegacyUnitSize(size: string): { superBuiltUp: string; carpetArea: string } {
  const raw = String(size || "").trim();
  if (!raw) return { superBuiltUp: "", carpetArea: "" };

  const superMatch = raw.match(
    /(?:super\s*)?built[-\s]?up\s*:?\s*([\d,./]+)\s*(?:sq\.?\s*ft\.?|sqft)?/i,
  );
  const carpetMatch = raw.match(/carpet\s*(?:area)?\s*:?\s*([\d,./]+)\s*(?:sq\.?\s*ft\.?|sqft)?/i);

  if (superMatch || carpetMatch) {
    return {
      superBuiltUp: superMatch ? superMatch[1] : "",
      carpetArea: carpetMatch ? carpetMatch[1] : "",
    };
  }

  const pipeParts = raw.split("|").map((part) => part.trim()).filter(Boolean);
  if (pipeParts.length >= 2) {
    const first = pipeParts[0].match(/([\d,]+)/);
    const second = pipeParts[1].match(/([\d,]+)/);
    return {
      superBuiltUp: first?.[1] || "",
      carpetArea: second?.[1] || "",
    };
  }

  const singleNum = raw.match(/([\d,]+)/);
  if (singleNum) {
    return { superBuiltUp: singleNum[1], carpetArea: "" };
  }

  return { superBuiltUp: raw, carpetArea: "" };
}

/** Single size line for popups (no SBA / carpet split). */
export function formatUnitSizeLine(
  unit: Pick<UnitConfigAreas, "size" | "superBuiltUp" | "carpetArea">,
): string {
  const areas = resolveUnitAreas(unit);
  if (areas.superBuiltUp && areas.superBuiltUp !== "—") return areas.superBuiltUp;
  if (areas.carpetArea && areas.carpetArea !== "—") return areas.carpetArea;
  return "";
}

export function resolveUnitAreas(unit: Pick<UnitConfigAreas, "size" | "superBuiltUp" | "carpetArea">) {
  const superRaw = String(unit.superBuiltUp || "").trim();
  const carpetRaw = String(unit.carpetArea || "").trim();

  if (superRaw || carpetRaw) {
    return {
      superBuiltUp: formatAreaSqFt(superRaw) || "—",
      carpetArea: formatAreaSqFt(carpetRaw) || "—",
    };
  }

  const legacy = parseLegacyUnitSize(unit.size || "");
  return {
    superBuiltUp: formatAreaSqFt(legacy.superBuiltUp) || "—",
    carpetArea: formatAreaSqFt(legacy.carpetArea) || "—",
  };
}

/** Normalize admin/API unit row — fills superBuiltUp & carpetArea from legacy size when needed. */
export function normalizeUnitConfigRow<T extends UnitConfigAreas>(unit: T): T {
  const superBuiltUp = String(unit.superBuiltUp || "").trim();
  const carpetArea = String(unit.carpetArea || "").trim();
  if (superBuiltUp || carpetArea) {
    return {
      ...unit,
      superBuiltUp: stripSqFtSuffix(superBuiltUp),
      carpetArea: stripSqFtSuffix(carpetArea),
    };
  }
  const legacy = parseLegacyUnitSize(unit.size || "");
  return {
    ...unit,
    superBuiltUp: legacy.superBuiltUp,
    carpetArea: legacy.carpetArea,
  };
}

export const PRICE_ASTERISK_FOOTNOTE =
  "*Indicative pricing — final all-in cost may vary by floor, facing & charges.";

/**
 * Normalize price copy for popups:
 * - Crore: asterisk after Cr only (e.g. ₹1.84 Cr* Onwards)
 * - Lakh: ensure Onwards, asterisk on Onwards only (e.g. ₹79 Lakhs Onwards*)
 */
export function applyPriceAsterisks(raw: string): string {
  let text = String(raw || "")
    .trim()
    .replace(/\*+/g, "")
    .replace(/\s+/g, " ");
  if (!text) return "Price on request*";

  const isCrore = /\b(cr|crore)\b/i.test(text);
  const isLakh = /\b(lakhs?|lacs?)\b/i.test(text);

  if (isCrore) {
    text = text.replace(/\b(cr|crore)\b/gi, (match) => `${match}*`);
  } else if (isLakh) {
    if (!/\bonwards\b/i.test(text)) {
      text = `${text} Onwards`;
    }
    text = text.replace(/\b(onwards)\b/gi, (match) => `${match}*`);
  } else if (/on request|starting|approx|price on request/i.test(text)) {
    text = `${text}*`;
  }

  return text;
}

/** Formatted unit / project price for popups — Cr* or Lakhs Onwards*. */
export function formatUnitPriceDisplay(price?: string, fallback?: string) {
  const base = String(price || fallback || "Price on request").trim();
  const display = applyPriceAsterisks(base);
  return {
    display,
    showFootnote: display.includes("*"),
    footnote: PRICE_ASTERISK_FOOTNOTE,
  };
}

export function formatUnitBhkLabel(type?: string): string {
  const raw = String(type || "").trim();
  if (!raw) return "";
  if (/\bbhk\b/i.test(raw)) return raw.replace(/\s+/g, " ");
  const match = raw.match(/^(\d+(?:\.\d+)?)$/);
  if (match) return `${match[1]} BHK`;
  return raw;
}

export function buildLegacySizeField(
  superBuiltUp?: string,
  carpetArea?: string,
  fallbackSize?: string,
): string {
  const superVal = formatAreaSqFt(superBuiltUp);
  const carpetVal = formatAreaSqFt(carpetArea);
  if (superVal && carpetVal) {
    return `Super built-up: ${superVal} | Carpet: ${carpetVal}`;
  }
  if (superVal) return superVal;
  if (carpetVal) return `Carpet: ${carpetVal}`;
  return String(fallbackSize || "").trim();
}
