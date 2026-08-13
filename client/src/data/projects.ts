export type ProjectType = "apartment" | "villa" | "plot";
export type ProjectStatus = "Ready to Move" | "Under Construction" | "New Launch" | "Upcoming";

export interface UnitConfig {
  type: string;
  size?: string;
  superBuiltUp?: string;
  carpetArea?: string;
  price: string;
  floorPlanUrl?: string;
}

export interface Project {
  id: string;
  slug?: string;
  name: string;
  developer: string;
  location: string;
  area: string;
  type: ProjectType;
  status: ProjectStatus;
  priceRange: string;
  pricePerSqft: string;
  sizes: string;
  units: string;
  image: string;
  gallery: string[];
  amenities: string[];
  description: string;
  possession: string;
  rera: string;
  unitConfigs: UnitConfig[];
  phone?: string;
  whatsapp?: string;
}

/** Empty fallback when GET /api/projects fails — no fake rows (avoids “only 2” confusion). */
export const projects: Project[] = [];
