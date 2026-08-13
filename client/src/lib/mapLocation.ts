import type { Project } from "@/services/projectService";
import { BANGALORE_AREAS, type BangaloreArea } from "@/lib/luxuryTheme";

type ParsedMapLocation = {
  location: string;
  area: string;
};

export type LatLng = { lat: number; lng: number };

export function isValidMapLatLng(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 8 && lat <= 20 && lng >= 68 && lng <= 98;
}

const CITY_STOP_WORDS = new Set([
  "bengaluru",
  "bangalore",
  "karnataka",
  "india",
  "in",
]);

/** Synonyms so micro-market filters catch common locality spellings. */
const AREA_ALIASES: Record<string, string[]> = {
  whitefield: ["whitefield", "kadugodi", "itpl", "hoodi", "varthur", "thirumalasettihalli", "thirumalashettyhalli", "chikka tirupathi", "chikkatirupathi"],
  /** Sarjapur and Sarjapur Road are the same corridor. */
  sarjapur: ["sarjapur road", "sarjapur", "sarjapura", "kodathi", "chikkakannalli", "dommasandra"],
  "north-bangalore": [
    "north bangalore",
    "north bengaluru",
    "hennur",
    "jakkur",
    "jakkuru",
    "amrutahalli",
    "thanisandra",
  ],
  hoskote: ["hoskote", "hosakote"],
  "electronic-city": ["electronic city", "electronic-city", "e-city", "ecity"],
  hebbal: ["hebbal", "manyata"],
  yelahanka: ["yelahanka"],
  indiranagar: ["indiranagar", "indira nagar"],
  kanakapura: ["kanakapura", "kanakapura road", "kumbalgodu", "mysore road"],
  devanahalli: ["devanahalli", "airport road"],
};

/** Groups of area names/slugs that mean the same micro-market. */
const AREA_EQUIVALENCE_GROUPS: string[][] = [
  ["sarjapur", "sarjapur-road", "sarjapura", "sarjapur road"],
];

export function slugifyAreaKey(value?: string | null): string {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** True when two area labels/slugs refer to the same corridor (e.g. Sarjapur ≡ Sarjapur Road). */
export function areaKeysEquivalent(a?: string | null, b?: string | null): boolean {
  const sa = slugifyAreaKey(a);
  const sb = slugifyAreaKey(b);
  if (!sa || !sb) return false;
  if (sa === sb) return true;
  return AREA_EQUIVALENCE_GROUPS.some((group) => {
    const set = new Set(group.map((item) => slugifyAreaKey(item)));
    return set.has(sa) && set.has(sb);
  });
}

function explicitAreaMatchesCorridor(
  explicitArea: string,
  area: { name: string; slug: string },
  aliases: string[],
): boolean {
  if (!explicitArea) return false;
  if (areaKeysEquivalent(explicitArea, area.name) || areaKeysEquivalent(explicitArea, area.slug)) {
    return true;
  }
  return aliases.some(
    (alias) =>
      explicitArea.includes(alias.toLowerCase()) || areaKeysEquivalent(explicitArea, alias),
  );
}

function explicitAreaBelongsToOtherCorridor(
  explicitArea: string,
  currentSlug: string,
): boolean {
  if (!explicitArea) return false;
  return Object.entries(AREA_ALIASES).some(([slug, aliases]) => {
    if (slug === currentSlug) return false;
    if (areaKeysEquivalent(explicitArea, slug)) return true;
    return aliases.some(
      (alias) =>
        explicitArea.includes(alias.toLowerCase()) || areaKeysEquivalent(explicitArea, alias),
    );
  });
}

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

/** Pull coordinates from common Google Maps URL shapes. */
export const extractLatLngFromMapLink = (link?: string | null): LatLng | null => {
  const raw = String(link || "").trim();
  if (!raw) return null;

  const atMatch = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }

  const bang3d = raw.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (bang3d) {
    const lat = Number(bang3d[1]);
    const lng = Number(bang3d[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }

  const qMatch = raw.match(/[?&](?:q|ll|center)=(-?\d+\.\d+)[,+](-?\d+\.\d+)/i);
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }

  return null;
};

export const getProjectStoredLatLng = (project: Project): LatLng | null => {
  const override = getProjectMapOverride(project);
  if (override?.lat != null && override?.lng != null) {
    return { lat: override.lat, lng: override.lng };
  }

  const lat = Number(project.latitude);
  const lng = Number(project.longitude);
  if (isValidMapLatLng(lat, lng)) {
    return { lat, lng };
  }
  const fromLink = extractLatLngFromMapLink(project.locationLink || override?.locationLink);
  if (fromLink && isValidMapLatLng(fromLink.lat, fromLink.lng)) return fromLink;
  return null;
};

/** Known map pins when API data is missing or outdated. */
const PROJECT_MAP_OVERRIDES: Record<
  string,
  { location: string; locationLink?: string; lat: number; lng: number }
> = {
  "isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru": {
    location:
      "Isha Hi-Life, Sy.no:17, Thirumalashettyhalli road, Whitefield, Chikka Tirupathi, Bengaluru, Karnataka 560117",
    locationLink: "https://maps.google.com/maps?q=Isha+Hi-Life+Thirumalasettihalli+Whitefield+Bengaluru",
    lat: 12.9830107,
    lng: 77.7836575,
  },
  "riviera-uno-4bhk-villas-for-sale-near-soukya-road-whitefield-bangalore": {
    location:
      "Riviera Uno - Goyal & Co | Hariyana Group, Soukya Rd, Thirumalashettyhally, Whitefield, Bengaluru, Karnataka 560067",
    locationLink: "https://maps.app.goo.gl/PhHvh15xwGzA3nS46",
    lat: 12.9925984,
    lng: 77.7914595,
  },
};

function getProjectSlugKey(project: Project): string {
  return String(project.slug || project.id || project._id || "")
    .trim()
    .toLowerCase();
}

export function getProjectMapOverride(project: Project) {
  const slug = getProjectSlugKey(project);
  if (slug && PROJECT_MAP_OVERRIDES[slug]) return PROJECT_MAP_OVERRIDES[slug];
  const name = String(project.name || project.publicDisplayName || "").toLowerCase();
  if (name.includes("isha") && (name.includes("hilife") || name.includes("hi-life") || name.includes("hi life"))) {
    return PROJECT_MAP_OVERRIDES["isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru"];
  }
  return null;
}

export const getProjectEffectiveLocation = (project: Project): string => {
  const override = getProjectMapOverride(project);
  if (override?.location) return override.location;
  const location = String(project.location || "").trim();
  if (location) return location;
  return getProjectGeocodeQuery(project);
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

export const getProjectGeocodeQuery = (project: Project): string => {
  const override = getProjectMapOverride(project);
  if (override?.location) return override.location;

  const location = String(project.location || "").trim();
  const area = getProjectEffectiveArea(project);
  const name = String(project.name || "").trim();
  const base = location || area || name;
  if (!base) return "Bengaluru, India";
  return /bengaluru|bangalore/i.test(base) ? base : `${base}, Bengaluru, India`;
};

export function getProjectMapEmbedSrc(project: Project, zoom = 16): string {
  const coords = getProjectStoredLatLng(project);
  if (coords) {
    return `https://maps.google.com/maps?q=${coords.lat},${coords.lng}&z=${zoom}&hl=en&output=embed`;
  }
  const q = encodeURIComponent(getProjectGeocodeQuery(project));
  return `https://maps.google.com/maps?q=${q}&z=${zoom}&hl=en&output=embed`;
}

export function projectMatchesArea(
  project: Project,
  area: { name: string; slug: string },
): boolean {
  const aliases = AREA_ALIASES[area.slug] || [area.name.toLowerCase()];
  const explicitArea = String(project.area || "").trim().toLowerCase();

  // Prefer CMS area: Birla Evara is Sarjapur Road even though the address mentions Varthur.
  if (explicitArea) {
    if (explicitAreaMatchesCorridor(explicitArea, area, aliases)) return true;
    if (explicitAreaBelongsToOtherCorridor(explicitArea, area.slug)) return false;
  }

  const haystack = [
    project.area,
    project.location,
    getProjectEffectiveArea(project),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (!haystack) return false;

  return aliases.some((alias) => haystack.includes(alias.toLowerCase()));
}

/** Corridor switchers — hide areas with zero matching projects. */
export function getNonEmptyBangaloreAreas(projects: Project[]): BangaloreArea[] {
  return BANGALORE_AREAS.filter((area) => projects.some((p) => projectMatchesArea(p, area)));
}
