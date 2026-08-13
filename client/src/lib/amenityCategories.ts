export type AmenityTab = {
  id: string;
  label: string;
  items: string[];
};

const CATEGORY_RULES: Array<{ id: string; label: string; keywords: string[] }> = [
  {
    id: "kids",
    label: "Kids & Family",
    keywords: [
      "kids",
      "children",
      "toddler",
      "play",
      "creche",
      "daycare",
      "sandbox",
      "trampoline",
      "skating",
      "school",
    ],
  },
  {
    id: "wellness",
    label: "Wellness",
    keywords: [
      "yoga",
      "spa",
      "gym",
      "fitness",
      "health",
      "meditation",
      "sauna",
      "steam",
      "jacuzzi",
      "pool",
      "swimming",
    ],
  },
  {
    id: "sports",
    label: "Sports",
    keywords: [
      "basketball",
      "tennis",
      "badminton",
      "cricket",
      "soccer",
      "football",
      "volleyball",
      "court",
      "track",
      "golf",
      "squash",
      "sports",
    ],
  },
  {
    id: "lifestyle",
    label: "Lifestyle",
    keywords: [
      "club",
      "lounge",
      "party",
      "banquet",
      "amphitheatre",
      "theatre",
      "theater",
      "cinema",
      "cafe",
      "restaurant",
      "retail",
      "library",
      "cowork",
      "co-work",
      "event",
      "lawn",
      "garden",
      "farming",
      "walking",
      "trail",
      "deck",
    ],
  },
];

function matchesKeywords(label: string, keywords: string[]): boolean {
  const lower = label.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

/** Group flat amenity strings into landing-style tabs; always includes All. */
export function groupAmenitiesIntoTabs(amenities: string[]): AmenityTab[] {
  const cleaned = amenities.map((a) => String(a || "").trim()).filter(Boolean);
  if (!cleaned.length) return [];

  const used = new Set<string>();
  const tabs: AmenityTab[] = [{ id: "all", label: "All", items: cleaned }];

  for (const rule of CATEGORY_RULES) {
    const items = cleaned.filter((item) => {
      if (used.has(item)) return false;
      return matchesKeywords(item, rule.keywords);
    });
    items.forEach((item) => used.add(item));
    if (items.length) {
      tabs.push({ id: rule.id, label: rule.label, items });
    }
  }

  const other = cleaned.filter((item) => !used.has(item));
  if (other.length && tabs.length > 1) {
    tabs.push({ id: "more", label: "More", items: other });
  }

  return tabs;
}
