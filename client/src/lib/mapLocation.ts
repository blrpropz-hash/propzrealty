import type { Project } from "@/services/projectService";

type ParsedMapLocation = {
  location: string;
  area: string;
};

const CITY_STOP_WORDS = new Set([
  "bengaluru",
  "bangalore",
  "karnataka",
  "india",
  "in",
]);

const cleanSegment = (value: string) =>
  value
    .replace(/\+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const decodeSafe = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

const extractPlaceLabelFromLink = (link: string): string => {
  const raw = String(link || "").trim();
  if (!raw) return "";

  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withProtocol);
    const pathMatch = url.pathname.match(/\/place\/([^/]+)/i);
    if (pathMatch?.[1]) return cleanSegment(decodeSafe(pathMatch[1]));

    const q =
      url.searchParams.get("q") ||
      url.searchParams.get("query") ||
      url.searchParams.get("destination") ||
      url.searchParams.get("daddr") ||
      "";
    if (q) return cleanSegment(decodeSafe(q));
  } catch {
    // Fall through to regex fallback below.
  }

  const fallback = raw.match(/[?&](?:q|query|destination|daddr)=([^&#]+)/i);
  if (fallback?.[1]) return cleanSegment(decodeSafe(fallback[1]));

  const placePath = raw.match(/\/place\/([^/]+)/i);
  if (placePath?.[1]) return cleanSegment(decodeSafe(placePath[1]));

  return "";
};

const inferAreaFromLocationText = (location: string): string => {
  const chunks = String(location || "")
    .split(",")
    .map((item) => cleanSegment(item))
    .filter(Boolean);
  if (!chunks.length) return "";

  const candidates = chunks.filter((chunk) => !CITY_STOP_WORDS.has(chunk.toLowerCase()));
  return candidates[0] || chunks[0] || "";
};

export const parseGoogleMapLocation = (link: string): ParsedMapLocation => {
  const location = extractPlaceLabelFromLink(link);
  const area = inferAreaFromLocationText(location);
  return { location, area };
};

export const getProjectEffectiveArea = (project: Project): string => {
  const direct = String(project.area || "").trim();
  if (direct) return direct;

  const fromLocation = inferAreaFromLocationText(String(project.location || "").trim());
  if (fromLocation) return fromLocation;

  if (project.locationLink) {
    const parsed = parseGoogleMapLocation(project.locationLink);
    if (parsed.area) return parsed.area;
  }

  return "";
};
