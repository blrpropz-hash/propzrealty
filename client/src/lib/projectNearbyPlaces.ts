import type { LucideIcon } from "lucide-react";
import { School, Hospital, Train, Coffee, Trees, Building2, ShoppingBag } from "lucide-react";

export type NearbyCategory = {
  label: string;
  icon: LucideIcon;
  places: string[];
};

const NEARBY_PLACE_PRESETS: Array<{
  keywords: string[];
  categories: NearbyCategory[];
}> = [
  {
    keywords: ["whitefield", "kadugodi"],
    categories: [
      { label: "Schools", icon: School, places: ["Vydehi School of Excellence", "Delhi Public School Whitefield", "Glentree Academy"] },
      { label: "Hospitals", icon: Hospital, places: ["Manipal Hospital Whitefield", "Vydehi Hospital", "Sri Sathya Sai Hospital"] },
      { label: "Tech Parks", icon: Building2, places: ["ITPL", "Prestige Tech Park", "Outer Ring Road IT corridor"] },
      { label: "Retail", icon: ShoppingBag, places: ["Phoenix Marketcity", "Forum Neighbourhood Mall", "VR Bengaluru"] },
      { label: "Metro / Bus", icon: Train, places: ["Whitefield (Kadugodi) Metro", "Hopefarm Channasandra Metro", "ITPL Bus Stop"] },
      { label: "Parks", icon: Trees, places: ["Inner Circle Park", "Nallurhalli Lake Park", "Forum Neighbourhood greens"] },
    ],
  },
  {
    keywords: ["sarjapur", "bellandur", "hsr"],
    categories: [
      { label: "Schools", icon: School, places: ["Oakridge International School", "Harvest International School", "Delhi Public School East"] },
      { label: "Hospitals", icon: Hospital, places: ["Motherhood Hospital Sarjapur", "Columbia Asia Sarjapur Road", "Sakra World Hospital"] },
      { label: "Tech Parks", icon: Building2, places: ["RMZ Ecoworld", "Embassy Tech Village", "Wipro SEZ"] },
      { label: "Retail", icon: ShoppingBag, places: ["Forum Neighbourhood Mall", "Soul Space Arena", "Market Square"] },
      { label: "Metro / Bus", icon: Train, places: ["Bellandur Bus Depot", "HSR Layout BDA Complex", "Upcoming Carmelaram Metro access"] },
      { label: "Parks", icon: Trees, places: ["Kaikondrahalli Lake", "Agara Lake Trail", "HSR Sector Parks"] },
    ],
  },
  {
    keywords: ["electronic city", "electronics city"],
    categories: [
      { label: "Schools", icon: School, places: ["Treamis World School", "VIBGYOR Electronic City", "Candor International School"] },
      { label: "Hospitals", icon: Hospital, places: ["Narayana Health City", "Mazumdar Shaw Medical Center", "Cloudnine Electronic City"] },
      { label: "Tech Parks", icon: Building2, places: ["Infosys Campus", "Wipro Electronic City", "Tech Mahindra"] },
      { label: "Retail", icon: ShoppingBag, places: ["Veerandra Complex", "Decathlon Electronic City", "Local high-street retail"] },
      { label: "Metro / Bus", icon: Train, places: ["Electronic City Metro", "Infosys Avenue Bus Stop", "Wipro Gate Bus Stop"] },
      { label: "Parks", icon: Trees, places: ["Hebbagodi Lake Park", "Velankani Tech Park greens", "Neotown Central Park"] },
    ],
  },
  {
    keywords: ["hebbal", "yelahanka", "airport", "devanahalli"],
    categories: [
      { label: "Schools", icon: School, places: ["Canadian International School", "Vidyashilp Academy", "Stonehill International School"] },
      { label: "Hospitals", icon: Hospital, places: ["Aster CMI Hospital", "Baptist Hospital", "Manipal Hospital Hebbal"] },
      { label: "Tech Parks", icon: Building2, places: ["Manyata Tech Park", "Kiadb Aerospace Park", "Yelahanka industrial corridor"] },
      { label: "Retail", icon: ShoppingBag, places: ["Esteem Mall", "Elements Mall", "Airport retail"] },
      { label: "Metro / Bus", icon: Train, places: ["Hebbal BMTC hub", "Yelahanka Railway Junction", "Airport KIA shuttle access"] },
      { label: "Parks", icon: Trees, places: ["Hebbal Lake Park", "Jakkur Lake", "Yelahanka Kere trail"] },
    ],
  },
  {
    keywords: ["kanakapura", "jp nagar", "bannerghatta", "rr nagar", "mysore road"],
    categories: [
      { label: "Schools", icon: School, places: ["National Public School JP Nagar", "Jyothy Kendriya Vidyalaya", "Sherwood High"] },
      { label: "Hospitals", icon: Hospital, places: ["Fortis Bannerghatta", "Apollo Cradle JP Nagar", "BGS Gleneagles Global Hospital"] },
      { label: "Tech Parks", icon: Building2, places: ["Gopalan Innovation Mall IT", "JB Nagar tech pockets", "Bannerghatta Road offices"] },
      { label: "Retail", icon: ShoppingBag, places: ["Mantri Arena Mall", "Forum South Bangalore", "Local high streets"] },
      { label: "Metro / Bus", icon: Train, places: ["Yelachenahalli Metro", "RV Road Metro", "Nayandahalli Metro"] },
      { label: "Restaurants", icon: Coffee, places: ["The Pump House", "Brahma Brews", "Stories Bar & Kitchen"] },
      { label: "Parks", icon: Trees, places: ["JP Park pockets", "Turahalli Forest trail", "Bannerghatta Biological Park access"] },
    ],
  },
];

export type ProjectNearbyPlace = {
  category?: string;
  name: string;
  distance?: string;
};

/** Prefer CMS nearby places when present; otherwise area presets. */
export function getNearbyPlaces(
  area?: string,
  location?: string,
  custom?: ProjectNearbyPlace[] | null,
): NearbyCategory[] {
  const customList = Array.isArray(custom) ? custom.filter((p) => String(p?.name || "").trim()) : [];
  if (customList.length) {
    const byCategory = new Map<string, string[]>();
    customList.forEach((place) => {
      const category = String(place.category || "Nearby").trim() || "Nearby";
      const label = place.distance?.trim()
        ? `${place.name.trim()} (${place.distance.trim()})`
        : place.name.trim();
      const list = byCategory.get(category) || [];
      list.push(label);
      byCategory.set(category, list);
    });
    return [...byCategory.entries()].map(([label, places]) => ({
      label,
      icon: Building2,
      places,
    }));
  }

  const lookupValue = `${area || ""} ${location || ""}`.toLowerCase();
  const preset = NEARBY_PLACE_PRESETS.find(({ keywords }) =>
    keywords.some((keyword) => lookupValue.includes(keyword)),
  );

  if (preset) {
    return preset.categories;
  }

  const placeLabel = area || location || "the project location";

  return [
    { label: "Schools", icon: School, places: [`Leading schools around ${placeLabel}`, `Popular preschool options near ${placeLabel}`, `Daily school bus routes in the locality`] },
    { label: "Hospitals", icon: Hospital, places: [`Nearby multispeciality hospitals`, `24x7 clinics around ${placeLabel}`, `Emergency care within a short drive`] },
    { label: "Tech Parks", icon: Building2, places: [`IT / business parks near ${placeLabel}`, `Major employment hubs within commuting distance`, `Growing office demand in the micro-market`] },
    { label: "Retail", icon: ShoppingBag, places: [`Malls and high-street retail near ${placeLabel}`, `Daily essentials within easy reach`, `Weekend leisure destinations nearby`] },
    { label: "Metro / Bus", icon: Train, places: [`Closest metro and BMTC connections`, `Key commuter junctions near ${placeLabel}`, `Main road access for daily travel`] },
    { label: "Parks", icon: Trees, places: [`Walking parks in and around ${placeLabel}`, `Open green pockets nearby`, `Lakeside or recreation spots in the zone`] },
  ];
}
