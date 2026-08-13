import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { formatMetaTitle } from "@/lib/seo";
import { Link, useLocation, useParams } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import { LayoutGrid, Star } from "lucide-react";
import ProjectsListingCard from "@/components/projects/ProjectsListingCard";
import ProjectsHeatmapExplorer, { type MicroMarket } from "@/components/projects/ProjectsHeatmapExplorer";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { applyJsonLd } from "@/lib/seo";
import { DEFAULT_ROBOTS } from "@/lib/siteUrl";
import { setMetaPathInterest } from "@/lib/metaPageInterest";
import { BANGALORE_AREAS, resolveBangaloreArea } from "@/lib/luxuryTheme";
import { projectMatchesArea } from "@/lib/mapLocation";
import {
  filterProjectsForSeoListing,
  getSeoListingBySlug,
  seoListingToProjectsQuery,
  type SeoListingConfig,
} from "@/lib/seoListings";
import { getPublicSeoListingBySlug } from "@/services/seoListingService";
import { getProjectUrl } from "@/lib/projectUrl";
import { getProjects, type Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { cn } from "@/lib/utils";

const CustomSearchModal = lazy(() => import("@/components/leads/CustomSearchModal"));

function resolveListingSlug(paramSlug: string | undefined, pathname: string): string {
  const fromParam = String(paramSlug || "").trim();
  if (fromParam) return fromParam;
  return pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean)[0] || "";
}

function resolveMicroMarket(areaName: string): MicroMarket {
  return resolveBangaloreArea(areaName);
}

export default function SeoListingPage() {
  const { listingSlug: paramSlug } = useParams<{ listingSlug?: string }>();
  const { pathname } = useLocation();
  const listingSlug = resolveListingSlug(paramSlug, pathname);
  const staticConfig = getSeoListingBySlug(listingSlug);
  const [config, setConfig] = useState<SeoListingConfig | null>(staticConfig ?? null);
  const [configLoading, setConfigLoading] = useState(!staticConfig);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [customSearchOpen, setCustomSearchOpen] = useState(false);
  const [activeArea, setActiveArea] = useState<MicroMarket>(BANGALORE_AREAS[0]);
  const [selectedMapProjectId, setSelectedMapProjectId] = useState("");

  useEffect(() => {
    let cancelled = false;
    const staticMatch = getSeoListingBySlug(listingSlug);
    if (staticMatch) {
      setConfig(staticMatch);
      setConfigLoading(false);
      if (staticMatch.areaLabel || staticMatch.areaSlug) {
        setActiveArea(resolveMicroMarket(staticMatch.areaLabel || staticMatch.areaSlug || ""));
      }
    } else {
      setConfig(null);
      setConfigLoading(true);
    }

    (async () => {
      const apiConfig = await getPublicSeoListingBySlug(listingSlug);
      if (cancelled) return;
      if (apiConfig) {
        setConfig(apiConfig);
        if (apiConfig.areaLabel || apiConfig.areaSlug) {
          setActiveArea(resolveMicroMarket(apiConfig.areaLabel || apiConfig.areaSlug || ""));
        }
      } else if (!staticMatch) {
        setConfig(null);
      }
      setConfigLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [listingSlug]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await getProjects();
        if (!cancelled) setProjects(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setProjects(staticProjects as Project[]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listingSlug]);

  const filtered = useMemo(() => {
    if (!config) return [];
    return filterProjectsForSeoListing(projects, config);
  }, [projects, config]);

  /** Citywide (Bangalore) categories can switch areas; area-wise categories stay locked. */
  const isAreaLocked = Boolean(config?.areaSlug);

  /** Pins + cards: only category matches (optionally ∩ selected micro-market). */
  const mapProjects = useMemo(() => {
    if (!filtered.length) return [];
    if (isAreaLocked) return filtered.slice(0, 48);
    return filtered.filter((p) => projectMatchesArea(p, activeArea)).slice(0, 48);
  }, [filtered, activeArea, isAreaLocked]);

  const listingProjects = useMemo(() => {
    if (isAreaLocked) return filtered;
    if (mapProjects.length > 0) return mapProjects;
    return [];
  }, [isAreaLocked, filtered, mapProjects]);

  useEffect(() => {
    if (!config || !isAreaLocked) return;
    const locked = resolveMicroMarket(config.areaLabel || config.areaSlug || "");
    setActiveArea(locked);
  }, [config, isAreaLocked]);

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

  const projectsBrowseHref = config ? seoListingToProjectsQuery(config) : "/projects";

  useEffect(() => {
    if (!config) return;

    setMetaPathInterest({
      pageType: "seo_landing",
      path: `/${config.slug}`,
      bhk: config.bhk ? `${config.bhk} BHK` : undefined,
      unitCategory: config.bhk ? `${config.bhk} BHK` : undefined,
      propertyType:
        config.propertyType === "villa"
          ? "Villa"
          : config.propertyType === "plot"
            ? "Plot"
            : "Apartment",
      locality: config.areaLabel || undefined,
    });

    const itemList = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: config.h1,
      description: config.description,
      numberOfItems: filtered.length,
      itemListElement: filtered.slice(0, 24).map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `https://propzrealty.in${getProjectUrl(project)}`,
        name: project.name,
      })),
    };

    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://propzrealty.in/" },
        { "@type": "ListItem", position: 2, name: "Projects", item: "https://propzrealty.in/projects" },
        { "@type": "ListItem", position: 3, name: config.h1, item: config.canonicalUrl },
      ],
    };

    applyJsonLd("seo-listing-itemlist", itemList);
    applyJsonLd("seo-listing-breadcrumb", breadcrumb);

    return () => {
      applyJsonLd("seo-listing-itemlist", null);
      applyJsonLd("seo-listing-breadcrumb", null);
    };
  }, [config, filtered]);

  if (configLoading) {
    return (
      <div className="min-h-screen bg-luxury-bg">
        <div className="container flex min-h-[40vh] items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-luxury-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!config) {
    return <NotFound />;
  }

  // Hide empty category pages (no matching published inventory)
  if (!loading && !configLoading && filtered.length === 0) {
    return <NotFound />;
  }

  const pageTitle = formatMetaTitle(config.title);

  return (
    <div className="min-h-screen bg-luxury-bg">
      <Helmet>
        <title>{pageTitle}</title>
        <meta name="description" content={config.description} />
        <link rel="canonical" href={config.canonicalUrl} />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={config.description} />
        <meta property="og:url" content={config.canonicalUrl} />
        <meta property="og:image" content="https://propzrealty.in/propz-preview.jpg" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={config.description} />
        {config.seoKeywords ? <meta name="keywords" content={config.seoKeywords} /> : null}
        <meta name="robots" content={DEFAULT_ROBOTS} />
        <meta name="googlebot" content={DEFAULT_ROBOTS} />
      </Helmet>

      {/* Same header band as /projects filter page */}
      <div className="border-b border-luxury-border bg-[linear-gradient(180deg,#FBF7F2_0%,#F5ECDD_100%)]">
        <div className="container py-8 md:py-10">
          <nav className="mb-4 text-sm text-luxury-muted" aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link to="/" className="hover:text-luxury-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link to="/projects" className="hover:text-luxury-primary">
                  Projects
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="font-medium text-luxury-heading line-clamp-1">{config.h1}</li>
            </ol>
          </nav>

          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-luxury-primary">
            {config.areaLabel || "Bengaluru"} · Category
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-semibold leading-tight text-luxury-heading md:text-5xl">
            {config.h1}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-luxury-body md:text-base">
            {loading
              ? "Loading curated listings…"
              : `${filtered.length} matching project${filtered.length === 1 ? "" : "s"} — ${config.intro}`}
          </p>
          <p className="mt-2 text-sm text-luxury-muted">
            Prefer the full filter map?{" "}
            <Link to={projectsBrowseHref} className="font-semibold text-luxury-primary hover:underline">
              Open in project filters
            </Link>
          </p>
        </div>
      </div>

      <div className="container space-y-6 py-6 pb-28 md:py-8 md:pb-12">
        <ProjectsHeatmapExplorer
          allProjects={filtered}
          mapProjects={mapProjects}
          activeArea={activeArea}
          focusedId={selectedMapProjectId || null}
          lockArea={isAreaLocked}
          onSelectArea={(area) => {
            if (isAreaLocked) return;
            setActiveArea(area);
            setSelectedMapProjectId("");
          }}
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

        <div>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-luxury-muted">
                Listings in {activeArea.name}
              </p>
              <h2 className="font-display text-xl font-semibold text-luxury-heading md:text-2xl">
                {loading
                  ? "Loading…"
                  : `${listingProjects.length} project${listingProjects.length === 1 ? "" : "s"}`}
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
                    className={cn(selectedMapProjectId === id && "ring-2 ring-luxury-primary/30")}
                  />
                );
              })}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-luxury-border bg-white/60 py-20 text-center">
              <LayoutGrid className="mx-auto mb-4 h-12 w-12 text-luxury-primary/30" />
              <p className="font-display text-xl font-semibold text-luxury-heading">
                No projects in this corridor
              </p>
              <p className="mt-2 text-sm text-luxury-muted">
                Try another micro-market from the sidebar, or{" "}
                <Link to={projectsBrowseHref} className="font-semibold text-luxury-primary hover:underline">
                  browse with filters
                </Link>
                .
              </p>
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
              leadSource: "SEO Listing - Custom Search",
              pageType: "seo_landing",
              projectName: config.h1,
              location: config.areaLabel || activeArea.name || "Bengaluru",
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
