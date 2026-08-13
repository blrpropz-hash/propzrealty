import { useState, useMemo, useEffect, useRef, useCallback, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { getProjects, Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";

import { LayoutGrid, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import { SiteFooter } from "@/components/layout/SiteFooter";
import ProjectsHeatmapExplorer, { type MicroMarket } from "@/components/projects/ProjectsHeatmapExplorer";
import ProjectsListingCard from "@/components/projects/ProjectsListingCard";
import { applySeo } from "@/lib/seo";
import { trackSearchSuccess } from "@/lib/metaEvents";
import { BANGALORE_AREAS, resolveBangaloreArea } from "@/lib/luxuryTheme";
import { projectMatchesArea } from "@/lib/mapLocation";
import {
  filterProjects as applyProjectFilters,
  sortProjects,
  type ProjectSortOption,
} from "@/lib/filterProjects";
import {
  SavedSearchItem,
  loadSavedSearches,
} from "@/services/savedSearchService";
import { trackUserActivity } from "@/services/authService";
import {
  estimateCommuteMinutes,
} from "@/lib/projectInsights";

const CustomSearchModal = lazy(() => import("@/components/leads/CustomSearchModal"));

function normalizeTypeFilter(value?: string | null) {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized === "apartments") return "apartment";
  if (normalized === "villas") return "villa";
  if (normalized === "plots") return "plot";

  return normalized;
}

function normalizeSignal(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

const ALLOWED_STATUS_FILTERS = new Set([
  "all",
  "Under Construction",
  "New Launch",
  "Upcoming",
]);

function addSignalWeight(map: Map<string, number>, rawKey: string, weight: number) {
  const key = normalizeSignal(rawKey);
  if (!key) return;
  map.set(key, (map.get(key) || 0) + weight);
}

function resolveMicroMarket(areaName: string): MicroMarket {
  return resolveBangaloreArea(areaName);
}

export default function Projects() {
  const lastFilterLogSignatureRef = useRef("");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeType, setActiveType] = useState("all");
  const [activeStatus, setActiveStatus] = useState("all");
  const [activeArea, setActiveArea] = useState<string>(BANGALORE_AREAS[0].name);
  const [activeBhk, setActiveBhk] = useState("all");
  const [activePossession, setActivePossession] = useState("all");
  const [activeDeveloper, setActiveDeveloper] = useState("all");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [sortBy, setSortBy] = useState<ProjectSortOption>("relevance");
  const [hasReraOnly, setHasReraOnly] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [amenitiesMatch, setAmenitiesMatch] = useState<"all" | "any">("all");
  const [projects, setProjects] = useState<Project[]>(staticProjects as Project[]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [savedSearches, setSavedSearches] = useState<SavedSearchItem[]>([]);
  const [commuteHub, setCommuteHub] = useState("all");
  const [maxCommute, setMaxCommute] = useState(60);
  const [selectedMapProjectId, setSelectedMapProjectId] = useState("");
  const [customSearchOpen, setCustomSearchOpen] = useState(false);

  const { compareList } = useCompare();
  const { shortlistIds } = useShortlist();

  const [params, setSearchParams] = useSearchParams();

  const areaParam = params.get("area");
  const typeParam = params.get("type");
  const bhkParam = params.get("bhk");
  const statusParam = params.get("status");
  const searchParam = params.get("search");
  const possessionParam = params.get("possession");
  const priceMinParam = params.get("priceMin");
  const priceMaxParam = params.get("priceMax");
  const developerParam = params.get("developer");
  const sortParam = params.get("sort");
  const reraParam = params.get("rera");
  const amenitiesParam = params.get("amenities");
  const budgetParam = params.get("budget");

  useEffect(() => {
    if (areaParam) setActiveArea(areaParam);
    if (typeParam) setActiveType(normalizeTypeFilter(typeParam) || "all");
    if (bhkParam) setActiveBhk(bhkParam);
    if (statusParam && ALLOWED_STATUS_FILTERS.has(statusParam)) setActiveStatus(statusParam);
    if (searchParam) setSearchQuery(searchParam);
    if (possessionParam) setActivePossession(possessionParam);
    if (developerParam) setActiveDeveloper(developerParam);

    const hasPriceMinParam = priceMinParam !== null && String(priceMinParam).trim() !== "";
    const hasPriceMaxParam = priceMaxParam !== null && String(priceMaxParam).trim() !== "";
    const parsedMin = hasPriceMinParam ? Number(priceMinParam) : NaN;
    const parsedMax = hasPriceMaxParam ? Number(priceMaxParam) : NaN;

    if (hasPriceMinParam || hasPriceMaxParam) {
      setPriceRange([
        Number.isFinite(parsedMin) ? Math.max(0, Math.min(500, parsedMin)) : 0,
        Number.isFinite(parsedMax) ? Math.max(0, Math.min(500, parsedMax)) : 500,
      ]);
    } else if (budgetParam && !priceMinParam && !priceMaxParam) {
      const m = budgetParam.trim().match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        if (Number.isFinite(a) && Number.isFinite(b)) {
          const lo = Math.max(0, Math.min(500, Math.min(a, b)));
          const hi = Math.max(0, Math.min(500, Math.max(a, b)));
          setPriceRange([lo, hi]);
        }
      }
    }

    if (sortParam && ["relevance", "price_asc", "price_desc", "newest"].includes(sortParam)) {
      setSortBy(sortParam as ProjectSortOption);
    }
    if (reraParam === "1" || reraParam === "true") setHasReraOnly(true);
    if (amenitiesParam) {
      setSelectedAmenities(
        amenitiesParam
          .split(",")
          .map((s) => decodeURIComponent(s.trim()))
          .filter(Boolean)
          .slice(0, 24),
      );
    }
  }, [
    areaParam,
    typeParam,
    bhkParam,
    statusParam,
    searchParam,
    possessionParam,
    priceMinParam,
    priceMaxParam,
    budgetParam,
    developerParam,
    sortParam,
    reraParam,
    amenitiesParam,
  ]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const data = await getProjects();
      if (import.meta.env.DEV) {
        console.log("[Propz Realty] GET /projects resolved, count:", Array.isArray(data) ? data.length : 0);
      }
      if (data && data.length > 0) {
        setProjects(data);
        setFetchError("");
      } else {
        setProjects(staticProjects as Project[]);
        setFetchError(
          "No published projects from the API. Run `npm run seed:projects` in /server (same MongoDB as this app), or publish drafts in Admin.",
        );
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
      setProjects(staticProjects as Project[]);
      const hint = import.meta.env.DEV
        ? "Start the API (`cd server && npm run dev` on port 5002), open the site via Vite (http://127.0.0.1:8080), and leave VITE_API_URL unset so /api proxies locally."
        : "Confirm the API is up and `VITE_API_URL` in the production build points to your API (e.g. https://api.propzrealty.in), then redeploy.";
      setFetchError(`Could not load projects. ${hint}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    applySeo({
      title: "Projects in Bengaluru | Propz Realty Platform",
      description:
        "Browse apartments, villas, and plots across Bengaluru with detailed pricing, configurations, and possession timelines.",
      keywords: ["Bangalore projects", "villa projects", "apartment listings", "property comparison"],
      canonicalUrl: "https://propzrealty.in/projects",
    });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCustomSearchOpen(true);
    }, 30_000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await loadSavedSearches();
        setSavedSearches(data);
      } catch (error) {
        console.error("Error loading saved searches:", error);
      }
    };

    load();
  }, []);

  const selectedCorridor = useMemo(() => resolveMicroMarket(activeArea), [activeArea]);

  useEffect(() => {
    const signature = [
      searchQuery.trim(),
      activeArea,
      activeType,
      activeBhk,
      activeDeveloper,
      priceRange[0],
      priceRange[1],
    ].join("|");

    const hasSignal =
      Boolean(searchQuery.trim()) ||
      activeArea !== "all" ||
      activeType !== "all" ||
      activeBhk !== "all" ||
      activeDeveloper !== "all" ||
      priceRange[0] > 0 ||
      priceRange[1] < 500;

    if (!hasSignal) return;

    const timer = window.setTimeout(() => {
      if (lastFilterLogSignatureRef.current === signature) return;
      lastFilterLogSignatureRef.current = signature;
      trackSearchSuccess({
        searchQuery: searchQuery.trim(),
        area: activeArea,
        type: activeType,
        bhk: activeBhk,
        priceMin: priceRange[0] > 0 ? priceRange[0] : undefined,
        priceMax: priceRange[1] < 500 ? priceRange[1] : undefined,
        developer: activeDeveloper,
      });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [searchQuery, activeArea, activeType, activeBhk, activeDeveloper, priceRange]);

  const filteredBase = useMemo(() => {
    const base = applyProjectFilters(
      {
        searchQuery,
        area: activeArea !== "all" ? activeArea : undefined,
        type: activeType !== "all" ? normalizeTypeFilter(activeType) : undefined,
        status: activeStatus !== "all" ? activeStatus : undefined,
        bhk: activeBhk !== "all" ? activeBhk : undefined,
        priceMin: priceRange[0] > 0 ? priceRange[0] : undefined,
        priceMax: priceRange[1] < 500 ? priceRange[1] : undefined,
        possession: activePossession !== "all" ? activePossession : undefined,
        developer: activeDeveloper !== "all" ? activeDeveloper : undefined,
        amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
        amenitiesMatch: selectedAmenities.length > 0 ? amenitiesMatch : undefined,
        hasReraOnly: hasReraOnly || undefined,
      },
      projects,
    );
    return base;
  }, [
    projects,
    searchQuery,
    activeArea,
    activeType,
    activeStatus,
    activeBhk,
    priceRange,
    activePossession,
    activeDeveloper,
    selectedAmenities,
    amenitiesMatch,
    hasReraOnly,
  ]);

  const preferenceSignals = useMemo(() => {
    const area = new Map<string, number>();
    const type = new Map<string, number>();
    const developer = new Map<string, number>();
    const amenity = new Map<string, number>();

    for (const saved of savedSearches) {
      addSignalWeight(area, saved.filters.area, 1.5);
      addSignalWeight(type, saved.filters.type, 1.5);
      addSignalWeight(developer, saved.filters.developer, 1.2);
      for (const a of saved.filters.amenities || []) {
        addSignalWeight(amenity, a, 1);
      }
    }

    const shortlistedProjects = projects.filter((p) => shortlistIds.includes(String(p.id || p._id || "")));

    for (const p of shortlistedProjects) {
      addSignalWeight(area, p.area, 4);
      addSignalWeight(type, p.type, 3.5);
      addSignalWeight(developer, p.developer || p.builder, 3);
      for (const a of p.amenities || []) {
        addSignalWeight(amenity, a, 1.2);
      }
    }

    for (const p of compareList) {
      addSignalWeight(area, p.area, 2.5);
      addSignalWeight(type, p.type, 2.5);
      addSignalWeight(developer, p.developer || p.builder, 2);
    }

    return { area, type, developer, amenity };
  }, [savedSearches, projects, shortlistIds, compareList]);

  const filtered = useMemo(() => {
    if (sortBy !== "relevance") {
      return sortProjects(filteredBase, sortBy);
    }

    const scored = [...filteredBase].map((project) => {
      let score = 0;

      score += preferenceSignals.area.get(normalizeSignal(project.area)) || 0;
      score += preferenceSignals.type.get(normalizeSignal(project.type)) || 0;
      score += preferenceSignals.developer.get(normalizeSignal(project.developer || project.builder)) || 0;

      const amenities = project.amenities || [];
      for (const a of amenities) {
        score += (preferenceSignals.amenity.get(normalizeSignal(a)) || 0) * 0.25;
      }

      if ((project.status || "").toLowerCase().includes("ready")) score += 1.25;
      if (project.rera && project.rera.trim()) score += 0.9;

      return { project, score };
    });

    scored.sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.project.name.localeCompare(right.project.name);
    });

    return scored.map((item) => item.project);
  }, [filteredBase, sortBy, preferenceSignals]);

  /** Heatmap pins: corridor match (same as homepage) ∩ other active filters. */
  const mapProjects = useMemo(() => {
    const otherFiltered = applyProjectFilters(
      {
        searchQuery,
        type: activeType !== "all" ? normalizeTypeFilter(activeType) : undefined,
        status: activeStatus !== "all" ? activeStatus : undefined,
        bhk: activeBhk !== "all" ? activeBhk : undefined,
        priceMin: priceRange[0] > 0 ? priceRange[0] : undefined,
        priceMax: priceRange[1] < 500 ? priceRange[1] : undefined,
        possession: activePossession !== "all" ? activePossession : undefined,
        developer: activeDeveloper !== "all" ? activeDeveloper : undefined,
        amenities: selectedAmenities.length > 0 ? selectedAmenities : undefined,
        amenitiesMatch: selectedAmenities.length > 0 ? amenitiesMatch : undefined,
        hasReraOnly: hasReraOnly || undefined,
      },
      projects,
    );
    let list = otherFiltered.filter((p) => projectMatchesArea(p, selectedCorridor));
    if (commuteHub !== "all") {
      list = list.filter((p) => estimateCommuteMinutes(p, commuteHub).peak <= maxCommute);
    }
    return list.slice(0, 48);
  }, [
    projects,
    selectedCorridor,
    searchQuery,
    activeType,
    activeStatus,
    activeBhk,
    priceRange,
    activePossession,
    activeDeveloper,
    selectedAmenities,
    amenitiesMatch,
    hasReraOnly,
    commuteHub,
    maxCommute,
  ]);

  /** Cards + header count: same set as heatmap pins (one source of truth). */
  const listingProjects = useMemo(() => {
    if (sortBy !== "relevance") {
      return sortProjects(mapProjects, sortBy);
    }

    const scored = [...mapProjects].map((project) => {
      let score = 0;
      score += preferenceSignals.area.get(normalizeSignal(project.area)) || 0;
      score += preferenceSignals.type.get(normalizeSignal(project.type)) || 0;
      score += preferenceSignals.developer.get(normalizeSignal(project.developer || project.builder)) || 0;
      for (const a of project.amenities || []) {
        score += (preferenceSignals.amenity.get(normalizeSignal(a)) || 0) * 0.25;
      }
      if ((project.status || "").toLowerCase().includes("ready")) score += 1.25;
      if (project.rera && project.rera.trim()) score += 0.9;
      return { project, score };
    });

    scored.sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return left.project.name.localeCompare(right.project.name);
    });

    return scored.map((item) => item.project);
  }, [mapProjects, sortBy, preferenceSignals]);

  useEffect(() => {
    const nextId = String(listingProjects[0]?.id || listingProjects[0]?._id || "");
    if (!nextId) {
      setSelectedMapProjectId("");
      return;
    }
    if (!listingProjects.some((p) => String(p.id || p._id || "") === selectedMapProjectId)) {
      setSelectedMapProjectId(nextId);
    }
  }, [listingProjects, selectedMapProjectId]);

  useEffect(() => {
    const normalizedSearch = searchQuery.trim();
    const hasAnyFilter =
      normalizedSearch.length > 0 ||
      activeType !== "all" ||
      activeStatus !== "all" ||
      activeArea !== "all" ||
      activeBhk !== "all" ||
      activePossession !== "all" ||
      activeDeveloper !== "all" ||
      priceRange[0] > 0 ||
      priceRange[1] < 500 ||
      selectedAmenities.length > 0 ||
      hasReraOnly ||
      sortBy !== "relevance";

    if (!hasAnyFilter) {
      return;
    }

    const metadata = {
      searchQuery: normalizedSearch,
      type: activeType,
      status: activeStatus,
      area: activeArea,
      bhk: activeBhk,
      possession: activePossession,
      priceMin: priceRange[0],
      priceMax: priceRange[1],
      resultCount: filtered.length,
      totalProjects: projects.length,
      appliedFilters: {
        searchQuery: normalizedSearch || undefined,
        type: activeType !== "all" ? activeType : undefined,
        status: activeStatus !== "all" ? activeStatus : undefined,
        area: activeArea !== "all" ? activeArea : undefined,
        bhk: activeBhk !== "all" ? activeBhk : undefined,
        possession: activePossession !== "all" ? activePossession : undefined,
        developer: activeDeveloper !== "all" ? activeDeveloper : undefined,
        amenities: selectedAmenities.length ? selectedAmenities : undefined,
        hasReraOnly: hasReraOnly || undefined,
        sortBy: sortBy !== "relevance" ? sortBy : undefined,
        priceRange:
          priceRange[0] > 0 || priceRange[1] < 500
            ? {
                min: priceRange[0],
                max: priceRange[1],
              }
            : undefined,
      },
    };

    const signature = JSON.stringify(metadata);
    if (signature === lastFilterLogSignatureRef.current) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      lastFilterLogSignatureRef.current = signature;
      void trackUserActivity({
        action: "filter.apply",
        entityType: "project",
        details: `Applied project filters (${filtered.length} results)`,
        metadata,
      });
    }, 900);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    activeArea,
    activeBhk,
    activeDeveloper,
    activePossession,
    activeStatus,
    activeType,
    filtered.length,
    priceRange,
    projects.length,
    searchQuery,
    selectedAmenities,
    hasReraOnly,
    sortBy,
  ]);

  const syncAreaUrl = (value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === "all") {
      next.delete("area");
    } else {
      next.set("area", value);
    }
    setSearchParams(next, { replace: true });
  };

  const handleSelectCorridor = (area: MicroMarket) => {
    setActiveArea(area.name);
    setSelectedMapProjectId("");
    syncAreaUrl(area.name);
  };

  return (
    <div className="min-h-screen bg-luxury-bg">
      <div className="border-b border-luxury-border bg-[linear-gradient(180deg,#FBF7F2_0%,#F5ECDD_100%)]">
        <div className="container py-8 md:py-10">
          {fetchError ? (
            <div
              role="status"
              className="mb-6 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-luxury-heading md:px-5"
            >
              <p className="font-semibold">{projects.length > 0 ? "Could not refresh listings" : "Projects did not load"}</p>
              <p className="mt-1 text-luxury-body">{fetchError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3 rounded-xl border-luxury-border bg-white"
                disabled={loading}
                onClick={() => void loadProjects()}
              >
                {loading ? "Retrying…" : "Retry"}
              </Button>
            </div>
          ) : null}

          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-luxury-primary">Projects</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-semibold leading-tight text-luxury-heading md:text-5xl">
            Explore Bengaluru by micro-market
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-luxury-body md:text-base">
            {loading
              ? "Loading curated listings…"
              : `${listingProjects.length} project${listingProjects.length === 1 ? "" : "s"} in ${selectedCorridor.name} — heatmap and cards update together as you browse.`}
          </p>

        </div>
      </div>

      <div className="container space-y-6 py-6 pb-28 md:py-8 md:pb-12">
        <ProjectsHeatmapExplorer
          allProjects={projects}
          mapProjects={mapProjects}
          activeArea={selectedCorridor}
          focusedId={selectedMapProjectId || null}
          onSelectArea={handleSelectCorridor}
          onFocusProject={(id) => setSelectedMapProjectId(id)}
        />

        <div className="flex justify-center sm:justify-end">
          <button
            type="button"
            onClick={() => setCustomSearchOpen(true)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-luxury-primary px-6 text-sm font-semibold text-white shadow-[0_10px_30px_-12px_rgba(110,9,1,0.55)] transition hover:bg-luxury-primary-hover"
          >
            <Star className="h-4 w-4 fill-current" />
            Custom Property Search
          </button>
        </div>

        {/* Project card grid */}
        <div>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
                Listings in {selectedCorridor.name}
              </p>
              <h2 className="font-display text-xl font-semibold text-luxury-heading md:text-2xl">
                {loading ? "Loading…" : `${listingProjects.length} project${listingProjects.length === 1 ? "" : "s"}`}
              </h2>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[360px] animate-pulse rounded-2xl border border-luxury-border bg-white/70"
                />
              ))}
            </div>
          ) : listingProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {listingProjects.map((project) => {
                const id = String(project.id || project._id || "");
                return (
                  <ProjectsListingCard
                    key={id || project.name}
                    project={project}
                    onTalkToAdvisor={() => setCustomSearchOpen(true)}
                    onHover={setSelectedMapProjectId}
                    className={cn(
                      selectedMapProjectId === id && "ring-2 ring-luxury-primary/30",
                    )}
                  />
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-luxury-border bg-white/60 py-20 text-center">
              <LayoutGrid className="mx-auto mb-4 h-12 w-12 text-luxury-primary/30" />
              <p className="font-display text-xl font-semibold text-luxury-heading">No projects in this corridor</p>
              <p className="mt-2 text-sm text-luxury-muted">Try another micro-market from the sidebar.</p>
            </div>
          )}
        </div>
      </div>

      <SiteFooter />

      {customSearchOpen ? (
        <Suspense fallback={null}>
          <CustomSearchModal
            open={customSearchOpen}
            onClose={() => setCustomSearchOpen(false)}
            context={{
              leadSource: "Projects Listing - Custom Search",
              pageType: "projects",
              projectName: selectedCorridor.name,
              location: selectedCorridor.name,
              submitLabel: "Find My Property",
              successMessage: "Our Property Expert will contact you shortly.",
            }}
            onSuccess={() => setCustomSearchOpen(false)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
