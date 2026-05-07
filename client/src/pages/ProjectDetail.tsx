import { useParams, Link, useSearchParams } from "react-router-dom";
import { getProjectById, getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useState, useEffect, useRef } from "react";
import BookVisitModal from "@/components/BookVisitModal";
import { SiteFooter } from "@/components/layout/SiteFooter";
import WhatsAppLeadGate from "@/components/WhatsAppLeadGate";
import {
  MapPin, Building, Scaling, Calendar, Shield, GitCompareArrows,
  ArrowLeft, Phone, CheckCircle2, Heart, ChevronRight, Home,
  IndianRupee, Maximize, Users, Star, Sparkles, Share2, ExternalLink,
  TrendingUp, Video, School, Hospital, Train, Coffee, Trees, Sun, Compass, MessageCircle
} from "lucide-react";
import { processImageSrc, processGalleryImages, pickProjectOgImageSource, toAbsoluteOgImageUrl } from "@/lib/imageUtils";
import { toAbsoluteAssetUrl } from "@/lib/absoluteUrl";
import { applyJsonLd, applySeo, resetFavicon } from "@/lib/seo";
import { getProjectUrl } from "@/lib/projectUrl";
import { trackCta } from "@/lib/ctaTracker";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type NearbyCategory = {
  label: string;
  icon: typeof School;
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
      { label: "Metro / Bus", icon: Train, places: ["Whitefield (Kadugodi) Metro", "Hopefarm Channasandra Metro", "ITPL Bus Stop"] },
      { label: "Restaurants", icon: Coffee, places: ["Windmills Craftworks", "The Whitefield Arms", "Biergarten Whitefield"] },
      { label: "Parks", icon: Trees, places: ["Inner Circle Park", "Nallurhalli Lake Park", "Forum Neighbourhood greens"] },
    ],
  },
  {
    keywords: ["sarjapur", "bellandur", "hsr"],
    categories: [
      { label: "Schools", icon: School, places: ["Oakridge International School", "Harvest International School", "Delhi Public School East"] },
      { label: "Hospitals", icon: Hospital, places: ["Motherhood Hospital Sarjapur", "Columbia Asia Sarjapur Road", "Sakra World Hospital"] },
      { label: "Metro / Bus", icon: Train, places: ["Bellandur Bus Depot", "HSR Layout BDA Complex", "Upcoming Carmelaram Metro access"] },
      { label: "Restaurants", icon: Coffee, places: ["Rural Blues", "Zoey's", "Byg Brewski Sarjapur Road"] },
      { label: "Parks", icon: Trees, places: ["Kaikondrahalli Lake", "Agara Lake Trail", "HSR Sector Parks"] },
    ],
  },
  {
    keywords: ["electronic city", "electronics city"],
    categories: [
      { label: "Schools", icon: School, places: ["Treamis World School", "VIBGYOR Electronic City", "Candor International School"] },
      { label: "Hospitals", icon: Hospital, places: ["Narayana Health City", "Mazumdar Shaw Medical Center", "Cloudnine Electronic City"] },
      { label: "Metro / Bus", icon: Train, places: ["Electronic City Metro", "Infosys Avenue Bus Stop", "Wipro Gate Bus Stop"] },
      { label: "Restaurants", icon: Coffee, places: ["46 Ounces Brewgarden", "The Big Barbeque", "Republic of Noodles"] },
      { label: "Parks", icon: Trees, places: ["Hebbagodi Lake Park", "Velankani Tech Park greens", "Neotown Central Park"] },
    ],
  },
  {
    keywords: ["hebbal", "yelahanka", "airport", "devanahalli"],
    categories: [
      { label: "Schools", icon: School, places: ["Canadian International School", "Vidyashilp Academy", "Stonehill International School"] },
      { label: "Hospitals", icon: Hospital, places: ["Aster CMI Hospital", "Baptist Hospital", "Manipal Hospital Hebbal"] },
      { label: "Metro / Bus", icon: Train, places: ["Hebbal BMTC hub", "Yelahanka Railway Junction", "Airport KIA shuttle access"] },
      { label: "Restaurants", icon: Coffee, places: ["Esteem Mall dining", "The Hebbal Cafe", "Taj Bangalore restaurants"] },
      { label: "Parks", icon: Trees, places: ["Hebbal Lake Park", "Jakkur Lake", "Yelahanka Kere trail"] },
    ],
  },
  {
    keywords: ["kanakapura", "jp nagar", "bannerghatta", "rr nagar", "mysore road"],
    categories: [
      { label: "Schools", icon: School, places: ["National Public School JP Nagar", "Jyothy Kendriya Vidyalaya", "Sherwood High"] },
      { label: "Hospitals", icon: Hospital, places: ["Fortis Bannerghatta", "Apollo Cradle JP Nagar", "BGS Gleneagles Global Hospital"] },
      { label: "Metro / Bus", icon: Train, places: ["Yelachenahalli Metro", "RV Road Metro", "Nayandahalli Metro"] },
      { label: "Restaurants", icon: Coffee, places: ["The Pump House", "Brahma Brews", "Stories Bar & Kitchen"] },
      { label: "Parks", icon: Trees, places: ["JP Park pockets", "Turahalli Forest trail", "Bannerghatta Biological Park access"] },
    ],
  },
];

function getNearbyPlaces(area?: string, location?: string): NearbyCategory[] {
  const lookupValue = `${area || ""} ${location || ""}`.toLowerCase();
  const preset = NEARBY_PLACE_PRESETS.find(({ keywords }) => keywords.some((keyword) => lookupValue.includes(keyword)));

  if (preset) {
    return preset.categories;
  }

  const placeLabel = area || location || "the project location";

  return [
    { label: "Schools", icon: School, places: [`Leading schools around ${placeLabel}`, `Popular preschool options near ${placeLabel}`, `Daily school bus routes in the locality`] },
    { label: "Hospitals", icon: Hospital, places: [`Nearby multispeciality hospitals`, `24x7 clinics around ${placeLabel}`, `Emergency care within a short drive`] },
    { label: "Metro / Bus", icon: Train, places: [`Closest metro and BMTC connections`, `Key commuter junctions near ${placeLabel}`, `Main road access for daily travel`] },
    { label: "Restaurants", icon: Coffee, places: [`Local cafes and family dining spots`, `Popular delivery hubs near ${placeLabel}`, `Weekend food options in the neighbourhood`] },
    { label: "Parks", icon: Trees, places: [`Walking parks in and around ${placeLabel}`, `Open green pockets nearby`, `Lakeside or recreation spots in the zone`] },
  ];
}

type FloorRoom = {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  use: string;
};

const FLOOR_PLAN_PRESETS: Record<string, FloorRoom[]> = {
  apartment: [
    { id: "living", label: "Living", x: 4, y: 8, w: 38, h: 36, use: "Primary day-use zone" },
    { id: "kitchen", label: "Kitchen", x: 44, y: 8, w: 23, h: 23, use: "Open kitchen + utility" },
    { id: "bed1", label: "Bed 1", x: 69, y: 8, w: 27, h: 36, use: "Master bedroom" },
    { id: "bed2", label: "Bed 2", x: 44, y: 33, w: 24, h: 30, use: "Secondary bedroom" },
    { id: "dining", label: "Dining", x: 4, y: 46, w: 38, h: 17, use: "Family dining zone" },
    { id: "balcony", label: "Balcony", x: 69, y: 46, w: 27, h: 17, use: "Outdoor usable space" },
  ],
  villa: [
    { id: "living", label: "Living", x: 4, y: 8, w: 35, h: 28, use: "Double-height living" },
    { id: "family", label: "Family", x: 41, y: 8, w: 28, h: 28, use: "Family lounge" },
    { id: "kitchen", label: "Kitchen", x: 71, y: 8, w: 25, h: 28, use: "Kitchen + store" },
    { id: "bed1", label: "Bed 1", x: 4, y: 38, w: 30, h: 24, use: "Ground bedroom" },
    { id: "bed2", label: "Bed 2", x: 36, y: 38, w: 30, h: 24, use: "Upper bedroom" },
    { id: "garden", label: "Garden", x: 68, y: 38, w: 28, h: 24, use: "Outdoor private space" },
  ],
  plot: [
    { id: "entry", label: "Entry", x: 4, y: 8, w: 20, h: 22, use: "Main access / parking" },
    { id: "core", label: "Buildable Core", x: 26, y: 8, w: 48, h: 54, use: "Ideal building envelope" },
    { id: "setback", label: "Setback", x: 76, y: 8, w: 20, h: 54, use: "Mandatory clearance" },
    { id: "open", label: "Open Yard", x: 4, y: 32, w: 20, h: 30, use: "Landscape / utility" },
  ],
};

function getFloorPlanRooms(type?: string): FloorRoom[] {
  const key = (type || "apartment").toLowerCase();
  if (key.includes("villa")) return FLOOR_PLAN_PRESETS.villa;
  if (key.includes("plot")) return FLOOR_PLAN_PRESETS.plot;
  return FLOOR_PLAN_PRESETS.apartment;
}

function getSunlightHint(location?: string): { direction: string; note: string } {
  const raw = (location || "bengaluru").toLowerCase();
  const hash = Array.from(raw).reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const dirs = ["East", "South-East", "South", "West", "North-East"];
  const direction = dirs[hash % dirs.length];
  return {
    direction,
    note: `${direction} facing side gets stronger daylight; balance it with curtains and ventilation for thermal comfort.`,
  };
}

export default function ProjectDetail() {
  const { id, slug } = useParams();
  const [searchParams] = useSearchParams();
  const fallbackProjectId = searchParams.get("pid") || "";
  const routeIdentifier = slug || id || "";
  const projectLookupKey = fallbackProjectId || routeIdentifier;
  const staticProjectInitial =
    projectLookupKey
      ? staticProjects.find(
          (p) =>
            p.id === projectLookupKey ||
            p.name.toLowerCase().replace(/\s+/g, "-") === String(routeIdentifier || "").toLowerCase(),
        ) || null
      : null;

  const [project, setProject] = useState<Project | null>(staticProjectInitial);
  const [allProjects, setAllProjects] = useState<Project[]>(staticProjects as Project[]);
  const [loading, setLoading] = useState(!staticProjectInitial);
  const { addToCompare, removeFromCompare, isInCompare } = useCompare();
  const { isShortlisted, toggleShortlist: toggleProjectShortlist } = useShortlist();
  const [showBookVisit, setShowBookVisit] = useState(false);
  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);
  const [showShareWhatsAppGate, setShowShareWhatsAppGate] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "configuration" | "amenities" | "gallery" | "location" | "virtualtour">("overview");
  const [selectedImage, setSelectedImage] = useState<number | null>(null);
  const [tourPan, setTourPan] = useState(50);
  const [isTourDragging, setIsTourDragging] = useState(false);
  const [tourDragStartX, setTourDragStartX] = useState(0);
  const [tourPanStart, setTourPanStart] = useState(50);
  const [selectedRoomId, setSelectedRoomId] = useState("living");
  const similarScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (projectLookupKey) {
          const projectData = await getProjectById(projectLookupKey);
          if (projectData) {
            setProject(projectData);
          }
        }
        const allData = await getProjects();
        if (allData && allData.length > 0) {
          setAllProjects(allData);
        } else {
          setAllProjects(staticProjects as Project[]);
        }
      } catch (error) {
        console.error("Error fetching project:", error);
        // Fallback to static data
        if (projectLookupKey) {
          const staticProject = staticProjects.find(
            (p) =>
              p.id === projectLookupKey ||
              p.name.toLowerCase().replace(/\s+/g, "-") === String(routeIdentifier || "").toLowerCase(),
          );
          if (staticProject) {
            setProject(staticProject as Project);
          }
        }
        setAllProjects(staticProjects as Project[]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [routeIdentifier, projectLookupKey]);

  useEffect(() => {
    if (!project) return;

    const apiBase = (import.meta.env.VITE_API_URL || "https://api.propzrealty.in").replace(/\/+$/, "");
    const siteBase = (import.meta.env.VITE_PUBLIC_URL || "https://propzrealty.in").replace(/\/+$/, "");
    const rawImage = pickProjectOgImageSource(project);
    const ogImage = toAbsoluteOgImageUrl(rawImage, { apiBase, siteBase });

    // Canonical URL for this project page (used in og:url and <link rel="canonical">)
    const projectPath = getProjectUrl(project);
    const canonicalUrl = projectPath ? `${siteBase}${projectPath}` : undefined;

    applySeo({
      title: project.seoTitle || `${project.name} in ${project.location} | Propz Realty`,
      description:
        project.seoDescription ||
        project.description ||
        `Explore ${project.name} by ${project.developer || project.builder} in ${project.location}. ${
          project.type ? `${project.type} project` : "Premium project"
        }${project.priceRange ? ` starting from ${project.priceRange}` : ""}. Book a free site visit today.`,
      keywords:
        project.seoKeywords && project.seoKeywords.length > 0
          ? project.seoKeywords
          : [project.name, project.location || "Bengaluru", project.area || "", project.type || "apartment", "site visit", "Propz Realty"].filter(Boolean),
      ogImage,
      canonicalUrl,
      favicon: project.favicon || undefined,
    });

    const projectSchema = {
      "@context": "https://schema.org",
      "@type": "Residence",
      "@id": `${canonicalUrl || `${siteBase}/projects` }#residence`,
      name: project.name,
      description:
        project.seoDescription ||
        project.description ||
        `Explore ${project.name} in ${project.location || "Bengaluru"} with Propz Realty.`,
      image: ogImage ? [ogImage] : undefined,
      url: canonicalUrl || undefined,
      address: {
        "@type": "PostalAddress",
        addressLocality: project.location || "Bengaluru",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
      numberOfRooms: project.units || undefined,
      floorSize: project.sizes
        ? {
            "@type": "QuantitativeValue",
            value: project.sizes,
            unitText: "sq ft",
          }
        : undefined,
      amenityFeature: (project.amenities || []).map((amenity) => ({
        "@type": "LocationFeatureSpecification",
        name: amenity,
        value: true,
      })),
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: project.priceRange || undefined,
        availability: "https://schema.org/InStock",
        url: canonicalUrl || undefined,
      },
    };

    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteBase,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Projects",
          item: `${siteBase}/projects`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: project.name,
          item: canonicalUrl || `${siteBase}/projects`,
        },
      ],
    };

    applyJsonLd("project-detail", projectSchema);
    applyJsonLd("project-breadcrumb", breadcrumbSchema);

    // Reset favicon to default when leaving (cleanup on unmount)
    return () => {
      resetFavicon();
      applyJsonLd("project-detail", null);
      applyJsonLd("project-breadcrumb", null);
    };
  }, [project]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mesh">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-mesh">
        <div className="container py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-foreground">Project Not Found</h1>
          <p className="text-muted-foreground font-body mt-3">The project you're looking for doesn't exist or has been removed.</p>
          <Link to="/projects" className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors font-body">
            <ArrowLeft className="h-4 w-4" /> Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const toggleShortlist = () => {
    void toggleProjectShortlist(project.id);
  };

  // Use project phone if available, otherwise fallback to default
  const phoneNumber = project.phone || "8951615151";
  
  // Combine hero image + gallery for full gallery
  const galleryImages = [processImageSrc(project.image), ...processGalleryImages(project.gallery.filter(url => url !== project.image))];

  /** Brochure & cost sheet are not shown on the public page; we attach links in WhatsApp messages only. */
  const brochureAbs = toAbsoluteAssetUrl(project.brochureUrl);
  const costSheetAbs = toAbsoluteAssetUrl(project.costSheetUrl);
  const docLines: string[] = [];
  if (brochureAbs) docLines.push(`Brochure: ${brochureAbs}`);
  if (costSheetAbs) docLines.push(`Cost sheet: ${costSheetAbs}`);
  const docBlock = docLines.length ? `\n\n${docLines.join("\n")}` : "";

  const whatsappUrl = `https://wa.me/91${phoneNumber}?text=${encodeURIComponent(
    `Hi, I'm interested in ${project.name}.${docBlock}\n\nPlease share more details.`
  )}`;
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${project.name} in ${project.location} on Propz Realty!\n${window.location.href}${docBlock}`
  )}`;

  const statusColor = {
    "Ready to Move": "bg-badge-ready",
    "Under Construction": "bg-primary",
    "New Launch": "bg-badge-new",
    "Upcoming": "bg-badge-upcoming",
  }[project.status] || "bg-primary";

  const highlights = [
    { icon: IndianRupee, label: "Starting Price", value: project.priceRange },
    { icon: Building, label: "Configuration", value: project.sizes },
    { icon: Maximize, label: "Price/sq.ft", value: project.pricePerSqft },
    { icon: Users, label: "Total Units", value: project.units },
    { icon: Calendar, label: "Possession", value: project.possession },
  ];

  const tabs = [
    { key: "overview" as const, label: "About" },
    { key: "configuration" as const, label: "Unit Configuration" },
    { key: "amenities" as const, label: "Amenities" },
    { key: "gallery" as const, label: "Gallery" },
    { key: "location" as const, label: "Location" },
    ...(project.virtualTour ? [{ key: "virtualtour" as const, label: "360 View" }] : []),
  ] as { key: "overview" | "configuration" | "amenities" | "gallery" | "location" | "virtualtour"; label: string }[];

  // Smart similar projects: scored by relevance (type, area, price proximity, status)
  const similar = allProjects
    .filter((p) => p.id !== project.id)
    .map((p) => {
      let score = 0;
      if (p.type === project.type) score += 3;
      if (p.area === project.area) score += 3;
      if (p.location === project.location) score += 2;
      if (p.status === project.status) score += 1;
      // Rough price proximity
      if (p.priceRange && project.priceRange) {
        const extractNum = (s: string) => parseFloat(s.replace(/[^0-9.]/g, "")) || 0;
        const diff = Math.abs(extractNum(p.priceRange) - extractNum(project.priceRange));
        if (diff < 50) score += 2;
        else if (diff < 150) score += 1;
      }
      return { ...p, _score: score };
    })
    .filter((p) => p._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, 3);

  const scrollSimilarProjects = (direction: "left" | "right") => {
    const el = similarScrollRef.current;
    if (!el) return;
    const amount = Math.max(220, Math.floor(el.clientWidth * 0.85));
    el.scrollBy({ left: direction === "right" ? amount : -amount, behavior: "smooth" });
  };

  const nearbyPlaces = getNearbyPlaces(project.area, project.location);
  const floorRooms = getFloorPlanRooms(project.type);
  const selectedRoom = floorRooms.find((r) => r.id === selectedRoomId) || floorRooms[0];
  const sunlight = getSunlightHint(project.location || project.area);

  return (
    <div className="min-h-screen bg-mesh">
      {/* Hero Section */}
      <div className="relative h-[45vh] md:h-[65vh] overflow-hidden">
        <img
          src={processImageSrc(project.image)}
          alt={project.imageAlt || project.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/40 to-foreground/10" />

        {/* Breadcrumb */}
        <div className="absolute top-4 left-0 right-0 container">
          <nav className="flex items-center gap-1.5 text-xs md:text-sm font-body overflow-hidden">
            <Link to="/" className="text-primary-foreground/70 hover:text-primary-foreground transition-colors truncate">Home</Link>
            <ChevronRight className="h-3 w-3 text-primary-foreground/50 shrink-0" />
            <Link to="/projects" className="text-primary-foreground/70 hover:text-primary-foreground transition-colors truncate">Projects</Link>
            <ChevronRight className="h-3 w-3 text-primary-foreground/50 shrink-0" />
            <span className="text-primary-foreground font-medium truncate">{project.name}</span>
          </nav>
        </div>

        {/* Hero Content */}
        <div className="absolute bottom-0 left-0 right-0">
          <div className="container pb-6 md:pb-12">
            <div className="flex flex-wrap items-center gap-2 mb-3 md:mb-4">
              <span className={`px-3 py-1 text-[10px] md:text-xs font-bold rounded-full text-primary-foreground ${statusColor}`}>
                {project.status}
              </span>
              <span className="px-3 py-1 text-[10px] md:text-xs font-bold rounded-full bg-primary-foreground/20 text-primary-foreground backdrop-blur-sm capitalize">
                {project.type}
              </span>
            </div>
            <h1 className="font-display text-2xl md:text-4xl lg:text-5xl font-bold text-primary-foreground leading-tight line-clamp-2">
              {project.name}
            </h1>
            <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-4 mt-2 md:mt-3">
              <p className="text-sm md:text-base text-primary-foreground/80 font-body">
                by <span className="text-primary-foreground font-medium">{project.developer}</span>
              </p>
              <div className="flex items-center gap-1.5 text-sm md:text-base text-primary-foreground/80 font-body">
                <MapPin className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span className="truncate max-w-[200px] md:max-w-none">{project.location}</span>
              </div>
            </div>
            <p className="font-display text-xl md:text-2xl lg:text-3xl font-bold text-primary-foreground mt-3 md:mt-4">
              {project.priceRange}
            </p>
          </div>
        </div>

        {/* Floating Actions (top right) */}
        <div className="absolute top-12 md:top-4 right-4 md:right-8 flex items-center gap-2">
          <button
            onClick={toggleShortlist}
            className="press-scale rounded-full border border-white/25 bg-white/15 p-2.5 shadow-glass backdrop-blur-xl transition-colors hover:bg-white/25 md:p-3"
            aria-label="Shortlist"
          >
            <Heart className={`h-4 md:h-5 w-4 md:w-5 transition-colors ${isShortlisted(project.id) ? "fill-primary text-primary" : "text-foreground"}`} />
          </button>
          <button
            onClick={() => isInCompare(project.id) ? removeFromCompare(project.id) : addToCompare(project)}
            className={`press-scale rounded-full border p-2.5 shadow-glass backdrop-blur-xl transition-colors md:p-3 ${isInCompare(project.id) ? "border-primary/40 bg-primary text-primary-foreground" : "border-white/25 bg-white/15 text-foreground hover:bg-white/25"}`}
            aria-label="Compare"
          >
            <GitCompareArrows className="h-4 md:h-5 w-4 md:w-5" />
          </button>
        </div>
      </div>

      {/* Highlights Strip */}
      <div className="overflow-x-auto border-b border-border/40 bg-card/65 backdrop-blur-xl">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-x divide-border">
            {highlights.map(({ icon: Icon, label, value }) => (
              <div key={label} className="py-4 md:py-5 px-3 md:px-4 text-center min-w-[120px]">
                <Icon className="h-4 md:h-5 w-4 md:w-5 text-primary mx-auto mb-1.5 md:mb-2" />
                <p className="text-xs text-muted-foreground font-body uppercase tracking-wider">{label}</p>
                <p className="text-xs md:text-sm font-bold text-foreground font-body mt-1 line-clamp-1">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container py-8 pb-28 md:py-12 md:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left: Tabbed Content */}
          <div className="lg:col-span-2 space-y-8">

            {/* Tabs */}
            <div className="glass-subtle flex w-full items-center gap-1 overflow-x-auto rounded-2xl p-1.5">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 md:px-5 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-medium transition-all font-body whitespace-nowrap
                    ${activeTab === tab.key
                      ? "bg-primary text-primary-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* About tab */}
            {activeTab === "overview" && (
              <div className="space-y-8 animate-fade-in">
                {/* About */}
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Home className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">About {project.name}</h2>
                  </div>
                  <p className="text-muted-foreground font-body leading-relaxed text-[15px]">{project.description}</p>
                </div>

                {/* Key Details */}
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Star className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Key Details</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { label: "Developer", value: project.developer },
                      { label: "Location", value: project.location },
                      { label: "Property Type", value: project.type.charAt(0).toUpperCase() + project.type.slice(1) },
                      { label: "Configuration", value: project.sizes },
                      { label: "Price Range", value: project.priceRange },
                      { label: "Price per sq.ft", value: project.pricePerSqft },
                      { label: "Total Units", value: project.units },
                      { label: "Possession", value: project.possession },
                      { label: "RERA Number", value: project.rera },
                      { label: "Status", value: project.status },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-start gap-3 py-3 border-b last:border-0">
                        <span className="text-sm text-muted-foreground font-body min-w-[110px] shrink-0">{label}</span>
                        <span className="text-sm font-semibold text-foreground font-body break-all">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Price History Chart */}
                {project.priceHistory && project.priceHistory.length > 1 && (
                  <div className="glass-panel p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2.5 rounded-xl bg-primary/10">
                        <TrendingUp className="h-5 w-5 text-primary" />
                      </div>
                      <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Price Trend</h2>
                    </div>
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={project.priceHistory} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <defs>
                          <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} width={50} />
                        <Tooltip formatter={(v: unknown) => [`${v}`, "Price"]} />
                        <Area type="monotone" dataKey="price" stroke="hsl(var(--primary))" fill="url(#priceGradient)" strokeWidth={2} dot={{ r: 4 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {/* Amenities Tab */}
            {activeTab === "amenities" && (
              <div className="animate-fade-in">
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Sparkles className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Amenities & Features</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {project.amenities.map((a, i) => (
                      <div
                        key={a}
                        className="glass-inset flex animate-fade-in items-center gap-3 p-4 transition-all duration-300 hover:border-primary/35 hover:shadow-card"
                        style={{ animationDelay: `${i * 0.04}s` }}
                      >
                        <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                        <span className="text-sm font-medium font-body text-foreground">{a}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Gallery Tab */}
            {activeTab === "gallery" && (
              <div className="animate-fade-in">
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Maximize className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Project Gallery</h2>
                  </div>
                  {galleryImages.length > 0 ? (
                    <>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {galleryImages.map((img, i) => (
                          <button
                            key={i}
                            onClick={() => setSelectedImage(i)}
                            className={`group relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all duration-300 ${
                              selectedImage === i ? "border-primary shadow-card-hover" : "border-transparent hover:border-primary/30"
                            }`}
                          >
                            <img
                              src={img}
                              alt={(project.galleryAlts || [])[i] || `${project.name} - View ${i + 1}`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 transition-colors duration-300" />
                          </button>
                        ))}
                      </div>
                      {selectedImage !== null && (
                        <div className="mt-4 rounded-2xl overflow-hidden animate-fade-in">
                          <img
                            src={galleryImages[selectedImage]}
                            alt={(project.galleryAlts || [])[selectedImage] || `${project.name} - View ${selectedImage + 1}`}
                            className="w-full h-auto object-cover max-h-[500px]"
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground font-body text-sm">No gallery images available for this project.</p>
                  )}
                </div>
              </div>
            )}

            {/* Configuration Tab */}
            {activeTab === "configuration" && (
              <div className="animate-fade-in">
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Building className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Unit Configuration</h2>
                  </div>

                  <div className="mb-8 rounded-2xl border border-border/60 bg-background p-4 md:p-5">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Interactive Floor Plan Explorer</p>
                        <p className="mt-1 text-sm text-muted-foreground">Tap a room to inspect usable intent, daylight hints, and practical livability feel.</p>
                      </div>
                      <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card px-3 py-1.5 text-xs font-semibold text-foreground">
                        <Compass className="h-3.5 w-3.5 text-primary" />
                        Best daylight: {sunlight.direction}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                      <div className="rounded-xl border border-border/60 bg-card p-3">
                        <div className="relative aspect-[16/10] rounded-lg border border-border/50 bg-[linear-gradient(135deg,hsl(var(--primary)/0.08),transparent_55%),linear-gradient(0deg,hsl(var(--muted)/0.35),hsl(var(--muted)/0.35))]">
                          {floorRooms.map((room) => (
                            <button
                              key={room.id}
                              type="button"
                              onClick={() => setSelectedRoomId(room.id)}
                              style={{
                                left: `${room.x}%`,
                                top: `${room.y}%`,
                                width: `${room.w}%`,
                                height: `${room.h}%`,
                              }}
                              className={`absolute rounded-md border text-left transition-all ${
                                selectedRoom.id === room.id
                                  ? "border-primary bg-primary/15 shadow-sm"
                                  : "border-border/70 bg-background/75 hover:border-primary/40"
                              }`}
                            >
                              <span className="absolute left-2 top-1.5 text-[11px] font-semibold text-foreground">{room.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="rounded-xl border border-border/60 bg-card p-3.5">
                          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Selected room</p>
                          <p className="mt-1 font-semibold text-foreground">{selectedRoom.label}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{selectedRoom.use}</p>
                        </div>

                        <div className="rounded-xl border border-border/60 bg-card p-3.5">
                          <div className="flex items-center gap-2">
                            <Sun className="h-4 w-4 text-primary" />
                            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">Sunlight direction hint</p>
                          </div>
                          <p className="mt-2 text-sm text-foreground">{sunlight.note}</p>
                        </div>

                      </div>
                    </div>
                  </div>

                  {project.unitConfigs && project.unitConfigs.length > 0 ? (
                    <div className="space-y-2">
                      {/* Table Header - Desktop */}
                      <div className="hidden sm:grid sm:grid-cols-12 bg-muted/50 rounded-lg px-4 py-2.5 gap-2">
                        <div className="sm:col-span-5 text-xs font-bold text-muted-foreground uppercase tracking-wider font-body">Unit Type</div>
                        <div className="sm:col-span-4 text-xs font-bold text-muted-foreground uppercase tracking-wider font-body">Area</div>
                        <div className="sm:col-span-3 text-xs font-bold text-muted-foreground uppercase tracking-wider font-body text-right">Price</div>
                      </div>
                      {/* Table Rows */}
                      {project.unitConfigs.map((config, i) => (
                        <div
                          key={i}
                          className="sm:grid sm:grid-cols-12 sm:gap-2 sm:items-center sm:px-4 sm:py-3 rounded-xl border border-border hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 animate-fade-in px-4 py-3"
                          style={{ animationDelay: `${i * 0.03}s` }}
                        >
                          {/* Mobile: Stacked layout */}
                          <div className="sm:hidden flex flex-col gap-1.5">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="p-1.5 rounded-lg bg-primary/10">
                                  <Home className="h-3.5 w-3.5 text-primary" />
                                </div>
                                <span className="text-sm font-bold text-foreground font-body">{config.type}</span>
                              </div>
                              <span className="text-sm font-bold text-primary font-body">{config.price}</span>
                            </div>
                            <div className="flex items-center gap-2 pl-9">
                              <Maximize className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground font-body">{config.size}</span>
                            </div>
                          </div>
                          {/* Desktop: Inline layout */}
                          <div className="hidden sm:flex sm:col-span-5 items-center gap-2.5">
                            <div className="p-1 rounded-lg bg-primary/10">
                              <Home className="h-3.5 w-3.5 text-primary" />
                            </div>
                            <span className="text-sm font-semibold text-foreground font-body">{config.type}</span>
                          </div>
                          <div className="hidden sm:flex sm:col-span-4 items-center gap-2">
                            <Maximize className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm text-foreground font-body">{config.size}</span>
                          </div>
                          <div className="hidden sm:flex sm:col-span-3 justify-end">
                            <span className="text-sm font-bold text-primary font-body">{config.price}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground font-body text-sm">Unit configuration details are not available yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* Location & Nearby Tab */}
            {activeTab === "location" && (
              <div className="animate-fade-in space-y-6">
                {/* Map Embed */}
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Location & Neighbourhood</h2>
                  </div>
                  <div className="rounded-xl overflow-hidden border aspect-video">
                    <iframe
                      title="Project Location"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      loading="lazy"
                      allowFullScreen
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(project.location || "Bengaluru")}&output=embed`}
                    />
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(project.location || "Bengaluru")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-2 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="h-4 w-4" /> Open in Google Maps
                  </a>
                </div>

                {/* Nearby Categories */}
                <div className="glass-panel p-6 md:p-8">
                  <h3 className="font-display text-lg font-bold text-foreground mb-4">Explore Nearby</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {nearbyPlaces.map(({ icon: Icon, label, places }) => (
                      <div
                        key={label}
                        className="rounded-xl border bg-background p-4 hover:border-primary/40 transition-colors"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <Icon className="h-5 w-5 text-primary" />
                          <span className="text-sm font-semibold font-body text-foreground">{label}</span>
                        </div>
                        <div className="space-y-2">
                          {places.map((place) => (
                            <p key={place} className="text-sm text-muted-foreground font-body leading-relaxed">
                              {place}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Virtual Tour Tab */}
            {activeTab === "virtualtour" && project.virtualTour && (
              <div className="animate-fade-in">
                <div className="glass-panel p-6 md:p-8">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="p-2.5 rounded-xl bg-primary/10">
                      <Video className="h-5 w-5 text-primary" />
                    </div>
                    <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">360 View</h2>
                  </div>
                  <p className="text-sm text-muted-foreground font-body mb-4">
                    Drag left or right to explore the uploaded 360 image.
                  </p>
                  <div
                    className="rounded-xl overflow-hidden border aspect-video relative bg-black cursor-grab active:cursor-grabbing"
                    onMouseDown={(event) => {
                      setIsTourDragging(true);
                      setTourDragStartX(event.clientX);
                      setTourPanStart(tourPan);
                    }}
                    onMouseMove={(event) => {
                      if (!isTourDragging) return;
                      const delta = event.clientX - tourDragStartX;
                      const next = Math.min(100, Math.max(0, tourPanStart - delta * 0.08));
                      setTourPan(next);
                    }}
                    onMouseUp={() => setIsTourDragging(false)}
                    onMouseLeave={() => setIsTourDragging(false)}
                    onTouchStart={(event) => {
                      setIsTourDragging(true);
                      setTourDragStartX(event.touches[0].clientX);
                      setTourPanStart(tourPan);
                    }}
                    onTouchMove={(event) => {
                      if (!isTourDragging) return;
                      const delta = event.touches[0].clientX - tourDragStartX;
                      const next = Math.min(100, Math.max(0, tourPanStart - delta * 0.08));
                      setTourPan(next);
                    }}
                    onTouchEnd={() => setIsTourDragging(false)}
                  >
                    <img
                      src={processImageSrc(project.virtualTour)}
                      alt={`${project.name} 360 view`}
                      className="h-full w-[220%] max-w-none object-cover select-none pointer-events-none"
                      draggable={false}
                      style={{ transform: `translateX(${-1.2 * tourPan}%)` }}
                    />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTourPan(50)}
                      className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border hover:bg-muted"
                    >
                      Reset View
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile CTA (above Similar Projects) */}
            <div className="glass-panel space-y-3 p-4 md:hidden">
              <button
                onClick={() => { trackCta({ ctaType: "book-visit", project: project?.name }); setShowBookVisit(true); }}
                className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
              >
                Book Site Visit
              </button>
              <button
                type="button"
                onClick={() => { trackCta({ ctaType: "whatsapp", project: project?.name }); setShowWhatsAppGate(true); }}
                className="w-full rounded-xl bg-whatsapp py-3 text-sm font-semibold text-primary-foreground"
              >
                WhatsApp Us
              </button>
              <a
                href={`tel:+91${phoneNumber}`}
                onClick={() => trackCta({ ctaType: "call", project: project?.name })}
                className="flex w-full items-center justify-center rounded-xl border py-3 text-sm font-semibold text-foreground"
              >
                Call Now
              </a>
            </div>

            {/* Similar Projects */}
            {similar.length > 0 && (
              <div>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">Similar Projects</h2>
                  <div className="flex items-center gap-2 md:hidden">
                    <button
                      type="button"
                      aria-label="Scroll similar projects left"
                      onClick={() => scrollSimilarProjects("left")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-foreground"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Scroll similar projects right"
                      onClick={() => scrollSimilarProjects("right")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/70 bg-background text-foreground"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div
                  ref={similarScrollRef}
                  className="grid grid-flow-col auto-cols-[86%] gap-4 overflow-x-auto pb-1 snap-x snap-mandatory md:grid-flow-row md:auto-cols-auto md:grid-cols-3 md:overflow-visible"
                >
                  {similar.map((p, i) => (
                    <Link
                      key={p.id}
                      to={getProjectUrl(p)}
                      className="group block w-full snap-start glass-panel animate-fade-in overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
                      style={{ animationDelay: `${i * 0.1}s` }}
                    >
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <img
                          src={processImageSrc(p.image)}
                          alt={p.imageAlt || p.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <span className="absolute top-2 left-2 px-2.5 py-1 text-[10px] font-bold rounded-full bg-primary text-primary-foreground">
                          {p.status}
                        </span>
                      </div>
                      <div className="p-4">
                        <h3 className="font-display text-base font-bold text-foreground line-clamp-1">{p.name}</h3>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground font-body">
                          <MapPin className="h-3 w-3 text-primary" />
                          {p.location}
                        </div>
                        <p className="font-display text-sm font-bold text-primary mt-2">{p.priceRange}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="hidden space-y-4 lg:block">
            <div className="glass-panel sticky top-20 space-y-5 p-6">
              <div>
                <p className="text-xs text-muted-foreground font-body uppercase tracking-wider">Starting from</p>
                <p className="font-display text-2xl font-bold text-primary mt-1">{project.priceRange}</p>
                <p className="text-xs text-muted-foreground font-body mt-0.5">{project.pricePerSqft}</p>
              </div>

              <button
                onClick={() => { trackCta({ ctaType: "book-visit", project: project?.name }); setShowBookVisit(true); }}
                className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-card hover:shadow-card-hover font-body"
              >
                Book Site Visit
              </button>

              <button
                type="button"
                onClick={() => { trackCta({ ctaType: "whatsapp", project: project?.name }); setShowWhatsAppGate(true); }}
                className="w-full py-3.5 rounded-xl bg-whatsapp text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity font-body flex items-center justify-center gap-2"
              >
                <Phone className="h-4 w-4" /> WhatsApp Us
              </button>


              <a
                href={`tel:+91${phoneNumber}`}
                onClick={() => trackCta({ ctaType: "call", project: project?.name })}
                className="w-full py-3.5 rounded-xl border font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2 text-foreground hover:bg-muted"
              >
                <Phone className="h-4 w-4 text-primary" /> Call Now
              </a>

              <div className="h-px bg-border" />

              <button
                onClick={() => isInCompare(project.id) ? removeFromCompare(project.id) : addToCompare(project)}
                className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2
                  ${isInCompare(project.id)
                    ? "bg-primary text-primary-foreground"
                    : "border text-foreground hover:bg-muted"
                  }`}
              >
                <GitCompareArrows className="h-4 w-4" />
                {isInCompare(project.id) ? "Added to Compare" : "Add to Compare"}
              </button>

              <button
                onClick={toggleShortlist}
                className={`w-full py-3 rounded-xl border font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2
                  ${isShortlisted(project.id) ? "border-primary text-primary" : "text-foreground hover:bg-muted"}`}
              >
                <Heart className={`h-4 w-4 ${isShortlisted(project.id) ? "fill-primary text-primary" : ""}`} />
                {isShortlisted(project.id) ? "Shortlisted" : "Shortlist"}
              </button>

              {/* RERA Info */}
              <div className="glass-inset p-4">
                <div className="mb-2 flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground font-body">RERA Number</span>
                </div>
                <p className="text-xs text-muted-foreground font-body break-all leading-relaxed select-all" title={project.rera}>
                  {project.rera}
                </p>
              </div>

              {/* Share Project */}
              <button
                type="button"
                onClick={() => setShowShareWhatsAppGate(true)}
                className="w-full py-3 rounded-xl border font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2 text-foreground hover:bg-muted"
              >
                <Share2 className="h-4 w-4 text-primary" /> Share on WhatsApp
              </button>

              <p className="text-[11px] text-muted-foreground leading-snug">
                Brochure and cost sheet are not shown here — they are included as links when you use WhatsApp above.
              </p>
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />

      <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-3 right-3 z-50 md:hidden">
        <div className="grid grid-cols-4 gap-2 rounded-2xl border border-border/60 bg-background/95 p-2 shadow-[0_16px_40px_-18px_rgba(0,0,0,0.38)] backdrop-blur-xl">
          <a
            href={`tel:+91${phoneNumber}`}
            onClick={() => trackCta({ ctaType: "call", project: project?.name })}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-border/70 py-2 text-[11px] font-semibold text-foreground"
          >
            <Phone className="h-4 w-4 text-primary" />
            Call
          </a>
          <button
            type="button"
            onClick={() => { trackCta({ ctaType: "whatsapp", project: project?.name }); setShowWhatsAppGate(true); }}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-border/70 py-2 text-[11px] font-semibold text-foreground"
          >
            <MessageCircle className="h-4 w-4 text-primary" />
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => { trackCta({ ctaType: "book-visit", project: project?.name }); setShowBookVisit(true); }}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl bg-primary py-2 text-[11px] font-semibold text-primary-foreground"
          >
            <Calendar className="h-4 w-4" />
            Visit
          </button>
          <button
            type="button"
            onClick={toggleShortlist}
            className={`inline-flex flex-col items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-semibold transition-colors ${
              isShortlisted(project.id)
                ? "border-primary/60 bg-primary/10 text-primary"
                : "border-border/70 text-foreground"
            }`}
          >
            <Heart className={`h-4 w-4 ${isShortlisted(project.id) ? "fill-primary text-primary" : ""}`} />
            {isShortlisted(project.id) ? "Saved" : "Save"}
          </button>
        </div>
      </div>

      {showBookVisit && (
        <BookVisitModal
          projectId={project.id}
          projectName={project.name}
          projectLocation={project.location}
          onClose={() => setShowBookVisit(false)}
        />
      )}

      <WhatsAppLeadGate
        isOpen={showWhatsAppGate}
        onClose={() => setShowWhatsAppGate(false)}
        whatsappUrl={whatsappUrl}
        projectInterested={project.name}
        location={project.location || "WhyPropz"}
      />

      <WhatsAppLeadGate
        isOpen={showShareWhatsAppGate}
        onClose={() => setShowShareWhatsAppGate(false)}
        whatsappUrl={shareUrl}
        projectInterested={`${project.name} Share on WhatsApp`}
        location={project.location || "WhyPropz"}
      />
    </div>
  );
}
