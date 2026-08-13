/** Luxury brand palette — matches homepage design spec */
export const LUXURY = {
  primary: "#6E0901",
  primaryHover: "#5A0701",
  background: "#F5ECDD",
  sectionAlt: "#FBF7F2",
  card: "#FFFFFF",
  border: "#E6D9C8",
  heading: "#2B211D",
  body: "#5F5752",
  muted: "#8A8078",
  accent: "#C8A15A",
} as const;

export const BANGALORE_AREAS = [
  { name: "Whitefield", slug: "whitefield", lat: 12.9698, lng: 77.7499, tagline: "IT corridor east" },
  { name: "Sarjapur Road", slug: "sarjapur", lat: 12.9121, lng: 77.6446, tagline: "SE growth belt" },
  { name: "North Bangalore", slug: "north-bangalore", lat: 13.08, lng: 77.63, tagline: "Hennur–Hebbal belt" },
  { name: "Hoskote", slug: "hoskote", lat: 13.07, lng: 77.8, tagline: "East growth node" },
  { name: "Electronic City", slug: "electronic-city", lat: 12.8399, lng: 77.677, tagline: "South tech hub" },
  { name: "Hebbal", slug: "hebbal", lat: 13.0358, lng: 77.597, tagline: "North gateway" },
  { name: "Yelahanka", slug: "yelahanka", lat: 13.1007, lng: 77.5963, tagline: "Airport north" },
  { name: "Indiranagar", slug: "indiranagar", lat: 12.9784, lng: 77.6408, tagline: "Central lifestyle" },
  { name: "Kanakapura Road", slug: "kanakapura", lat: 12.875, lng: 77.57, tagline: "South west belt" },
  { name: "Devanahalli", slug: "devanahalli", lat: 13.248, lng: 77.7132, tagline: "Airport city" },
] as const;

export type BangaloreArea = (typeof BANGALORE_AREAS)[number];

/** Resolve "Sarjapur", "Sarjapur Road", "sarjapur-road", etc. to one corridor. */
export function resolveBangaloreArea(areaName: string): BangaloreArea {
  const needle = String(areaName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  if (!needle) return BANGALORE_AREAS[0];

  // Sarjapur ≡ Sarjapur Road
  if (/\bsarjapur\b/.test(needle)) {
    return BANGALORE_AREAS.find((a) => a.slug === "sarjapur") || BANGALORE_AREAS[0];
  }

  // North Bangalore aliases
  if (/\bnorth\b/.test(needle) && /\bbangalore|bengaluru\b/.test(needle)) {
    return BANGALORE_AREAS.find((a) => a.slug === "north-bangalore") || BANGALORE_AREAS[0];
  }

  const match = BANGALORE_AREAS.find((area) => {
    const name = area.name.toLowerCase();
    const slug = area.slug.replace(/-/g, " ");
    return (
      name === needle ||
      slug === needle ||
      needle.includes(name) ||
      name.includes(needle) ||
      needle.includes(slug) ||
      slug.includes(needle)
    );
  });

  return match || BANGALORE_AREAS[0];
}

export const HOME_TESTIMONIALS = [
  {
    name: "Ananya & Rohit",
    role: "3 BHK buyers, Whitefield",
    quote:
      "Propz felt like a private advisory desk — not a listing portal. Our advisor curated a match around our budget and commute, then coordinated visits only for homes that fit.",
  },
  {
    name: "Vikram Mehta",
    role: "Investor, Sarjapur Road",
    quote:
      "Transparent developer access, verified project data, and zero spam. The experience matches international luxury property platforms.",
  },
  {
    name: "Priya Nair",
    role: "Villa buyer, North Bangalore",
    quote:
      "From discovery to a personalized shortlist, every detail was curated. We visited only what matched — and decided with confidence.",
  },
] as const;
