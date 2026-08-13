import {
  useParams,
  Link,
  useSearchParams,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  getProjectById,
  getProjects,
  Project,
} from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import {
  useState,
  useEffect,
  useRef,
  useMemo,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import BookVisitModal from "@/components/BookVisitModal";
import ProjectComparePromo from "@/components/projects/ProjectComparePromo";
import { isComparePromoEnabled } from "@/lib/featureFlags";
import FloorPlanLeadModal from "@/components/projects/FloorPlanLeadModal";
import FloorPlansPricing from "@/components/projects/FloorPlansPricing";
import ProjectLandingOfferBar from "@/components/projects/ProjectLandingOfferBar";
import ProjectLandingNav from "@/components/projects/ProjectLandingNav";
import ProjectLandingHero from "@/components/projects/ProjectLandingHero";
import ProjectLandingStats from "@/components/projects/ProjectLandingStats";
import ProjectLandingAbout from "@/components/projects/ProjectLandingAbout";
import ProjectLandingEnquire from "@/components/projects/ProjectLandingEnquire";
import ProjectWhyChoose from "@/components/projects/ProjectWhyChoose";
import ProjectAmenitiesTabs from "@/components/projects/ProjectAmenitiesTabs";
import ProjectLocationTabs from "@/components/projects/ProjectLocationTabs";
import {
  LANDING_INNER,
  LANDING_PAGE_SHELL,
  LANDING_SECTION,
} from "@/lib/projectLandingLayout";
import ProjectVideoSection from "@/components/projects/ProjectVideoSection";
import ProjectDeveloperSection from "@/components/projects/ProjectDeveloperSection";
import ProjectExpertOpinion from "@/components/projects/ProjectExpertOpinion";
import {
  buildDeveloperSummaries,
  getPrimaryDeveloperName,
  slugifyDeveloperName,
} from "@/lib/developerDirectory";
import { SiteFooter } from "@/components/layout/SiteFooter";
import {
  MapPin,
  Shield,
  GitCompareArrows,
  ArrowLeft,
  Phone,
  Heart,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Home,
  Share2,
  Video,
  Play,
  MessageCircle,
  Search,
  Download,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  clearPendingAuthAction,
  getPendingAuthAction,
  setPendingAuthAction,
} from "@/lib/pendingAuthAction";
import { getAuthChangeEventName, isSiteUserLoggedIn, getStoredUser } from "@/services/authService";
import { trackBrochureDownload } from "@/services/brochureDownloadService";
import { getDeviceType } from "@/lib/deviceType";
import FloatingFooter from "@/components/FloatingFooter";

const CustomSearchModal = lazy(() => import("@/components/leads/CustomSearchModal"));
const BrochureReadyModal = lazy(
  () => import("@/components/projects/BrochureReadyModal"),
);
const LoginModal = lazy(() => import("@/components/LoginModal"));
import { toHeadingTitleCase } from "@/lib/displayText";
import { FormattedTextBlock, renderFormattedInline } from "@/lib/formattedText";
import {
  getSectionLeadClassName,
  SECTION_CONTENT_DIVIDER_CLASS,
  SECTION_CONTENT_STACK_CLASS,
  SECTION_HEADER_ROW_CLASS,
  SECTION_HEADER_TEXT_CLASS,
  SECTION_ICON_WRAP_CLASS,
  SECTION_PANEL_PADDING,
  SECTION_TITLE_CLASS,
} from "@/lib/projectSectionTypography";
import {
  getFloorPlanGuestMessage,
  getProjectHeroSubtitle,
  getProjectHeroTitle,
  shouldShowHeroSubtitle,
  getProjectPublicName,
  resolveSectionCopy,
  stripProjectMarketingTail,
} from "@/lib/projectDetailSections";
import { projectHasVideos } from "@/lib/projectMedia";
import {
  resolveProjectFaqs,
  resolveProjectFaqTopic,
  type ProjectFaqItem,
} from "@/lib/projectFaqs";
import {
  FALLBACK_PROJECT_FAQ_LINKS,
  getProjectFaqAnswerLinks,
  isFaqRouteLink,
} from "@/lib/projectFaqInterlinks";
import { normalizePathname } from "@/lib/internalLinks";
import { findSimilarProjects } from "@/lib/projectSimilar";
import {
  PROJECT_SECTION_SCROLL_OFFSET_PX,
  resolveProjectSectionId,
  scrollToProjectSection,
} from "@/lib/inPageNav";
import {
  buildOrganizationJsonLd,
  getOrganizationId,
} from "@/lib/organizationSchema";
import { buildCanonicalUrl, getSiteOrigin } from "@/lib/siteUrl";
import { getWhatsAppHref } from "@/lib/siteSettings";
import {
  processImageSrc,
  processGalleryImages,
  pickProjectOgImageSource,
  toAbsoluteOgImageUrl,
} from "@/lib/imageUtils";
import { toAbsoluteAssetUrl } from "@/lib/absoluteUrl";
import { applyJsonLd, applySeo, resetFavicon } from "@/lib/seo";
import { getProjectUrl } from "@/lib/projectUrl";
import { trackCta } from "@/lib/ctaTracker";
import { projectToMetaContext } from "@/lib/metaPixel";
import { trackViewContentSuccess } from "@/lib/metaEvents";
import {
  setMetaPageContext,
  setMetaPathInterest,
  parsePathInterest,
} from "@/lib/metaPageInterest";
import { getProjectStoredLatLng, parseGoogleMapLocation } from "@/lib/mapLocation";
import { getNearbyPlaces } from "@/lib/projectNearbyPlaces";
import { getResolvedProjectPage, blockCopy, isBlockTypeEnabled } from "@/cms/resolveProjectPageClient";
import type { ResolvedProjectPage } from "@/cms/types";
import { isMasterPlanVisible } from "@/cms/types";

/** White panels on cream page — clear hierarchy without extra section colors. */
const DETAIL_PANEL =
  "rounded-xl border border-border/60 bg-card text-card-foreground shadow-sm";

/** Sticky section nav — landing-style short labels */
const PROJECT_DETAIL_SECTIONS = [
  { id: "about", label: "Overview" },
  { id: "unit-configuration", label: "Floor Plans" },
  { id: "amenities", label: "Amenities" },
  { id: "location", label: "Location" },
  { id: "faq", label: "FAQ" },
] as const;

/** Header (3.5–4rem) + sticky section nav — anchor targets sit below both */
const SECTION_SCROLL_MT = "scroll-mt-[7.75rem] md:scroll-mt-[8.5rem]";

const FAQ_IN_PAGE_LINK_CLASS =
  "font-semibold text-primary underline-offset-2 hover:underline";

function ProjectFaqInPageLink({
  sectionId,
  children,
}: {
  sectionId: string;
  children: ReactNode;
}) {
  return (
    <a
      href={`#${sectionId}`}
      className={FAQ_IN_PAGE_LINK_CLASS}
      onClick={(e) => {
        e.preventDefault();
        scrollToProjectSection(sectionId);
      }}
    >
      {children}
    </a>
  );
}

function ProjectFaqAnswerContent({
  faq,
  showDeveloperSection,
}: {
  faq: ProjectFaqItem;
  showDeveloperSection: boolean;
}) {
  const topic = resolveProjectFaqTopic(faq);
  let links = getProjectFaqAnswerLinks(topic, { showDeveloperSection });
  if (!links.length && !topic) {
    links = FALLBACK_PROJECT_FAQ_LINKS;
  }

  if (!links.length) return <>{faq.answer}</>;

  const prefix = links.length === 1 ? "See " : "See also ";

  return (
    <>
      {renderFormattedInline(faq.answer.replace(/\n/g, " "))}{" "}
      <span>
        {prefix}
        {links.map((link, index) => (
          <span key={isFaqRouteLink(link) ? link.to : link.sectionId}>
            {index > 0 && (index === links.length - 1 ? " and " : ", ")}
            {isFaqRouteLink(link) ? (
              <Link to={link.to} className={FAQ_IN_PAGE_LINK_CLASS}>
                {link.label}
              </Link>
            ) : (
              <ProjectFaqInPageLink sectionId={link.sectionId}>
                {link.label}
              </ProjectFaqInPageLink>
            )}
          </span>
        ))}
        .
      </span>
    </>
  );
}

function ProjectSectionNav({ projectName }: { projectName: string }) {
  const links = PROJECT_DETAIL_SECTIONS;
  const [activeId, setActiveId] = useState<string>(links[0]?.id ?? "about");

  useEffect(() => {
    setActiveId(links[0]?.id ?? "about");
  }, [links]);

  useEffect(() => {
    const sectionEls = links
      .map(({ id }) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!sectionEls.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const id = visible[0]?.target?.id;
        if (id) setActiveId(id);
      },
      {
        rootMargin: `-${PROJECT_SECTION_SCROLL_OFFSET_PX}px 0px -58% 0px`,
        threshold: [0.05, 0.15, 0.35],
      },
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [links]);

  const scrollToSection = (id: string) => {
    scrollToProjectSection(id);
    setActiveId(id);
  };

  return (
    <nav
      aria-label={`${projectName} — on this page`}
      className="sticky top-[180px] z-40 mb-6 px-1 sm:px-0 md:mb-8"
    >
      <div
        className={cn(
          "mx-auto max-w-full rounded-2xl border border-border/80 bg-card/95 p-1 shadow-sm backdrop-blur-md",
          "md:w-fit md:p-1.5",
        )}
      >
        <ul
          className={cn(
            "scrollbar-hide flex list-none items-center gap-0.5 overflow-x-auto overscroll-x-contain px-0.5",
            "[-webkit-overflow-scrolling:touch]",
            "md:justify-center md:gap-1 md:overflow-visible md:px-1 md:py-0.5",
          )}
        >
          {links.map(({ id, label }) => {
            const isActive = activeId === id;
            return (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(id);
                  }}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "relative flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors duration-150 font-body",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    "sm:min-h-11 sm:px-4 sm:py-2.5 sm:text-sm",
                    "md:px-4 md:py-3",
                    isActive
                      ? "bg-primary/10 text-foreground shadow-sm ring-1 ring-primary/25"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function ProjectDetailSection({
  id,
  title,
  icon: Icon,
  lead,
  body,
  bodyAfterChildren = false,
  contentFirst = false,
  preserveTitleCase = false,
  children,
  unboxed = false,
  className,
}: {
  id: string;
  title: string;
  icon: LucideIcon;
  lead?: string;
  /** Admin SEO paragraphs (below subheading, above or below section content). */
  body?: string;
  /** Render section paragraphs after children (e.g. floor plans). */
  bodyAfterChildren?: boolean;
  /** Render lead + body after main content (map/gallery/grid first). */
  contentFirst?: boolean;
  /** When true, show admin heading exactly (no auto title-case). */
  preserveTitleCase?: boolean;
  children: ReactNode;
  unboxed?: boolean;
  className?: string;
}) {
  const headingText = preserveTitleCase ? title : toHeadingTitleCase(title);
  const headingId = `${id}-heading`;
  const hasIntroCopy = Boolean(
    !contentFirst && (lead?.trim() || (!bodyAfterChildren && body?.trim())),
  );

  if (unboxed) {
    return (
      <section
        id={id}
        aria-labelledby={headingId}
        className={cn(SECTION_SCROLL_MT, className)}
      >
        <h2 id={headingId} className="sr-only">
          {headingText}
        </h2>
        {children}
      </section>
    );
  }

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(SECTION_SCROLL_MT, className)}
    >
      <div className={cn(DETAIL_PANEL, SECTION_PANEL_PADDING, "w-full")}>
        <header className={SECTION_HEADER_ROW_CLASS}>
          <div className={SECTION_ICON_WRAP_CLASS} aria-hidden>
            <Icon className="h-5 w-5 text-primary sm:h-6 sm:w-6" />
          </div>
          <div className={SECTION_HEADER_TEXT_CLASS}>
            <h2 id={headingId} className={SECTION_TITLE_CLASS}>
              {headingText}
            </h2>
            {!contentFirst && lead?.trim() ? (
              <p
                className={cn(
                  getSectionLeadClassName(lead),
                  "whitespace-pre-line",
                )}
              >
                {renderFormattedInline(lead)}
              </p>
            ) : null}
          </div>
        </header>
        <div
          className={cn(
            "w-full",
            SECTION_CONTENT_STACK_CLASS,
            hasIntroCopy ? SECTION_CONTENT_DIVIDER_CLASS : "mt-4 sm:mt-4.5",
          )}
        >
          {!contentFirst && !bodyAfterChildren && body?.trim() ? (
            <FormattedTextBlock text={body} />
          ) : null}
          {children}
          {contentFirst && (lead?.trim() || body?.trim()) ? (
            <div className="space-y-3 border-t border-border/35 pt-4 sm:pt-5">
              {lead?.trim() ? (
                <p
                  className={cn(
                    getSectionLeadClassName(lead),
                    "whitespace-pre-line",
                  )}
                >
                  {renderFormattedInline(lead)}
                </p>
              ) : null}
              {body?.trim() ? <FormattedTextBlock text={body} /> : null}
            </div>
          ) : null}
          {!contentFirst && bodyAfterChildren && body?.trim() ? (
            <div className="border-t border-border/35 pt-4 sm:pt-5">
              <FormattedTextBlock text={body} />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ProjectSubheading({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={cn(
        "font-display text-lg font-bold text-foreground md:text-xl",
        className,
      )}
    >
      {children}
    </h3>
  );
}

function ProjectFaqItem({
  question,
  answer,
  isOpen,
  onToggle,
  answerId,
}: {
  question: string;
  answer: ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  answerId: string;
}) {
  const questionId = `${answerId}-q`;

  return (
    <article className="border-b border-[#e0d4c8]">
      <h3 id={questionId} className="m-0">
        <button
          type="button"
          id={answerId}
          aria-expanded={isOpen}
          aria-controls={`${answerId}-panel`}
          onClick={onToggle}
          className="flex w-full items-start justify-between gap-4 py-4 text-left sm:py-5"
        >
          <span className="font-display text-[1.02rem] font-semibold leading-snug text-foreground sm:text-[1.08rem]">
            {question}
          </span>
          <span
            className={cn(
              "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center text-primary transition",
              isOpen && "rotate-180",
            )}
            aria-hidden
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </button>
      </h3>
      <div
        id={`${answerId}-panel`}
        role="region"
        aria-labelledby={questionId}
        hidden={!isOpen}
        className={cn(!isOpen && "hidden")}
      >
        <div className="pb-5 font-body text-[0.95rem] leading-[1.6] text-muted-foreground sm:pb-6">
          {answer}
        </div>
      </div>
    </article>
  );
}

/** Overlay CMS block copy (title/lead/body) onto a legacy-resolved section, when the project has a published block layout. */
function withCmsBlockCopy<T extends { title: string; titleIsCustom: boolean; lead?: string; leadIsCustom: boolean; body?: string }>(
  section: T | null,
  resolved: ResolvedProjectPage | null,
  blockType: string,
): T | null {
  if (!section || !resolved || resolved.mode !== "blocks") return section;
  const override = blockCopy(resolved, blockType);
  if (!override.title && !override.lead && !override.body) return section;
  return {
    ...section,
    title: override.title || section.title,
    titleIsCustom: override.title ? true : section.titleIsCustom,
    lead: override.lead ?? section.lead,
    leadIsCustom: override.lead ? true : section.leadIsCustom,
    body: override.body ?? section.body,
  };
}

export default function ProjectDetail() {
  const { id, slug } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { contact, branding } = useSiteSettings();
  const fallbackProjectId = searchParams.get("pid") || "";
  const routeIdentifier = slug || id || "";
  const projectLookupKey = fallbackProjectId || routeIdentifier;

  const [project, setProject] = useState<Project | null>(null);
  const [allProjects, setAllProjects] = useState<Project[]>(
    staticProjects as Project[],
  );
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const { addToCompare, removeFromCompare, isInCompare, compareList } =
    useCompare();
  const { isShortlisted, toggleShortlist: toggleProjectShortlist } =
    useShortlist();
  const [showBookVisit, setShowBookVisit] = useState(false);
  const [showCustomSearch, setShowCustomSearch] = useState(false);
  const [showBrochureReady, setShowBrochureReady] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showBrochureLoginModal, setShowBrochureLoginModal] = useState(false);
  const [loginModalContext, setLoginModalContext] = useState<
    "save" | "brochure"
  >("brochure");
  const scrollBrochureLoginTriggeredRef = useRef(false);
  const [openFaqs, setOpenFaqs] = useState<Record<string, boolean>>({
    price: true,
  });
  const [tourPan, setTourPan] = useState(50);
  const [isTourDragging, setIsTourDragging] = useState(false);
  const [tourDragStartX, setTourDragStartX] = useState(0);
  const [tourPanStart, setTourPanStart] = useState(50);
  const similarScrollRef = useRef<HTMLDivElement | null>(null);

  const displayName = useMemo(
    () => (project ? getProjectPublicName(project) : ""),
    [project?.name, project?.publicDisplayName],
  );
  const heroTitle = useMemo(
    () => (project ? getProjectHeroTitle(project) : ""),
    [project?.name, project?.publicDisplayName, project?.heroTitle],
  );
  const heroSubtitle = useMemo(
    () => (project ? getProjectHeroSubtitle(project) : ""),
    [project?.sizes, project?.area, project?.location],
  );
  const showHeroSubtitle = useMemo(
    () =>
      project
        ? shouldShowHeroSubtitle(project, heroTitle) && Boolean(heroSubtitle)
        : false,
    [project, heroTitle, heroSubtitle],
  );
  const heroTitleIsLong = heroTitle.length > 52 || heroTitle.includes("|");

  const resolved = useMemo(
    () => (project ? getResolvedProjectPage(project) : null),
    [project],
  );

  const navLinks = useMemo(() => {
    if (!resolved || resolved.mode !== "blocks" || !resolved.nav?.length) return undefined;
    const links = resolved.nav
      .filter((n) => n.enabled !== false && n.targetSectionId)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((n) => ({ id: n.targetSectionId, label: n.label }));
    return links.length ? links : undefined;
  }, [resolved]);

  const offerBarTitle = useMemo(() => {
    if (!resolved || resolved.mode !== "blocks") return undefined;
    return blockCopy(resolved, "offerBar").title;
  }, [resolved]);

  const mapQuery = useMemo(() => {
    if (!project) return "Bengaluru";
    const coords = getProjectStoredLatLng(project);
    if (coords) return `${coords.lat},${coords.lng}`;
    if (project.locationLink) {
      const parsed = parseGoogleMapLocation(project.locationLink);
      if (parsed.location.trim()) return parsed.location.trim();
    }
    const fallback = (project.location || project.area || "Bengaluru").trim();
    return fallback || "Bengaluru";
  }, [project?.latitude, project?.longitude, project?.locationLink, project?.location, project?.area, project?.slug]);

  const mapsHref = useMemo(() => {
    if (!project) return undefined;
    const link = String(project.locationLink || "").trim();
    if (link) return link;
    const coords = getProjectStoredLatLng(project);
    if (coords) {
      return `https://www.google.com/maps/search/?api=1&query=${coords.lat},${coords.lng}`;
    }
    return undefined;
  }, [project?.locationLink, project?.latitude, project?.longitude, project?.slug]);

  const sectionAbout = useMemo(
    () => (project ? withCmsBlockCopy(resolveSectionCopy(project, "about"), resolved, "about") : null),
    [project, resolved],
  );
  const sectionUnit = useMemo(
    () =>
      project
        ? withCmsBlockCopy(resolveSectionCopy(project, "unitConfiguration"), resolved, "floorPlans")
        : null,
    [project, resolved],
  );
  const sectionAmenities = useMemo(
    () =>
      project ? withCmsBlockCopy(resolveSectionCopy(project, "amenities"), resolved, "amenities") : null,
    [project, resolved],
  );
  const sectionLocation = useMemo(
    () =>
      project ? withCmsBlockCopy(resolveSectionCopy(project, "location"), resolved, "location") : null,
    [project, resolved],
  );
  const sectionFaq = useMemo(
    () => (project ? withCmsBlockCopy(resolveSectionCopy(project, "faq"), resolved, "faq") : null),
    [project, resolved],
  );
  const sectionVideos = useMemo(
    () => (project ? withCmsBlockCopy(resolveSectionCopy(project, "videos"), resolved, "video") : null),
    [project, resolved],
  );
  const sectionVirtualTour = useMemo(
    () => (project ? resolveSectionCopy(project, "virtualTour") : null),
    [project],
  );
  const sectionExpert = useMemo(
    () =>
      project
        ? withCmsBlockCopy(resolveSectionCopy(project, "expertOpinion"), resolved, "expertOpinion")
        : null,
    [project, resolved],
  );
  const sectionSimilar = useMemo(
    () =>
      project
        ? withCmsBlockCopy(resolveSectionCopy(project, "similarProjects"), resolved, "similarProjects")
        : null,
    [project, resolved],
  );
  const sectionDeveloper = useMemo(
    () =>
      project ? withCmsBlockCopy(resolveSectionCopy(project, "developer"), resolved, "developer") : null,
    [project, resolved],
  );

  const showHighlights = !resolved || isBlockTypeEnabled(resolved, "highlights");
  const showFloorPlans = !resolved || isBlockTypeEnabled(resolved, "floorPlans");
  const showMasterPlanBlock = !resolved || isBlockTypeEnabled(resolved, "masterPlan");
  const showAboutBlock = !resolved || isBlockTypeEnabled(resolved, "about");
  const showWhyChooseBlock = !resolved || isBlockTypeEnabled(resolved, "whyChoose");
  const showAmenitiesBlock = !resolved || isBlockTypeEnabled(resolved, "amenities");
  const showLocationBlock = !resolved || isBlockTypeEnabled(resolved, "location");
  const showVideoBlock = !resolved || isBlockTypeEnabled(resolved, "video");
  const showDeveloperBlock = !resolved || isBlockTypeEnabled(resolved, "developer");
  const showExpertOpinionBlock = !resolved || isBlockTypeEnabled(resolved, "expertOpinion");
  const showFaqBlock = !resolved || isBlockTypeEnabled(resolved, "faq");
  const showSimilarBlock = !resolved || isBlockTypeEnabled(resolved, "similarProjects");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setFetchError("");

      const lookupKeys = [fallbackProjectId, slug, id, projectLookupKey].filter(
        (k, i, arr): k is string =>
          Boolean(k && typeof k === "string" && arr.indexOf(k) === i),
      );

      try {
        let apiProject: Project | null = null;
        for (const key of lookupKeys) {
          try {
            const projectData = await getProjectById(key);
            if (
              projectData &&
              (projectData._id || projectData.id || projectData.name)
            ) {
              apiProject = projectData;
              break;
            }
          } catch {
            /* try next key */
          }
        }

        if (apiProject) {
          setProject(apiProject);
          const expectedPath = getProjectUrl(apiProject);
          const currentPath = `${window.location.pathname}${window.location.search}`;
          if (
            expectedPath &&
            normalizePathname(expectedPath.split("?")[0]) !==
              normalizePathname(currentPath.split("?")[0])
          ) {
            const hash = window.location.hash || "";
            navigate(`${expectedPath}${hash}`, { replace: true });
          }
        } else {
          setProject(null);
          if (lookupKeys.length) {
            setFetchError("Project not found or not published yet.");
          }
        }
      } catch (error) {
        console.error("Error fetching project:", error);
        setProject(null);
        setFetchError("Could not load project. Please refresh.");
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, [
    routeIdentifier,
    projectLookupKey,
    fallbackProjectId,
    slug,
    id,
    navigate,
  ]);

  useEffect(() => {
    if (!project) return;
    let cancelled = false;
    const loadSimilarPool = async () => {
      try {
        const allData = await getProjects();
        if (cancelled) return;
        if (allData && allData.length > 0) {
          setAllProjects(allData);
        }
      } catch {
        if (!cancelled) setAllProjects(staticProjects as Project[]);
      }
    };
    void loadSimilarPool();
    return () => {
      cancelled = true;
    };
  }, [project?.id, project?._id]);

  const viewContentTrackedRef = useRef<string>("");

  useEffect(() => {
    if (!project) return;
    const projectKey = String(project.id || project._id || project.name || "");
    if (!projectKey || viewContentTrackedRef.current === projectKey) return;
    viewContentTrackedRef.current = projectKey;
    const ctx = projectToMetaContext(project)!;
    setMetaPageContext(ctx);
    setMetaPathInterest({
      ...parsePathInterest(window.location.pathname),
      pageType: "project_detail",
      projectId: ctx.id,
      projectName: ctx.name,
      locality: ctx.area || ctx.location,
      propertyType: ctx.type,
    });
    trackViewContentSuccess(ctx);
    return () => {
      setMetaPageContext(undefined);
    };
  }, [project]);

  useEffect(() => {
    if (!project || loading) return;
    if (isSiteUserLoggedIn()) return;

    const projectKey = String(project.id || project._id || project.slug || "");
    const storageKey = `propz_scroll_brochure_login_${projectKey}`;
    if (sessionStorage.getItem(storageKey) === "1") return;

    scrollBrochureLoginTriggeredRef.current = false;

    const onScroll = () => {
      if (scrollBrochureLoginTriggeredRef.current) return;
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 80) return;
      const ratio = window.scrollY / maxScroll;
      if (ratio >= 0.8) {
        scrollBrochureLoginTriggeredRef.current = true;
        sessionStorage.setItem(storageKey, "1");
        setPendingAuthAction({
          type: "open_brochure",
          projectId: String(project.id),
          projectName: getProjectPublicName(project),
          brochureUrl: toAbsoluteAssetUrl(project.brochureUrl) || "",
          returnUrl: `${location.pathname}${location.search}`,
        });
        setShowBrochureLoginModal(true);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [project, loading, location.pathname, location.search]);

  useEffect(() => {
    if (!project || loading) return;

    const runPending = async () => {
      if (!isSiteUserLoggedIn()) return;
      const pending = getPendingAuthAction();
      if (!pending) return;
      if (String(pending.projectId) !== String(project.id)) return;

      clearPendingAuthAction();

      if (pending.type === "save_project") {
        if (!isShortlisted(project.id)) {
          await toggleProjectShortlist(project.id);
        }
        toast({
          title: "Project Saved Successfully",
          description: `${getProjectPublicName(project)} was added to your shortlist.`,
        });
        return;
      }

      if (pending.type === "open_brochure") {
        const url =
          pending.brochureUrl || toAbsoluteAssetUrl(project.brochureUrl);
        if (!url) {
          toast({
            title: "Brochure unavailable",
            description: "Please WhatsApp us and we will share pricing details.",
            variant: "destructive",
          });
          return;
        }
        window.open(url, "_blank", "noopener,noreferrer");
        void trackBrochureDownload({
          projectId: String(project.id),
          projectName: pending.projectName || getProjectPublicName(project),
          brochureUrl: url,
          source: "Grab Lowest Cost",
          phone: getStoredUser()?.phone,
          deviceType: getDeviceType(),
        });
        window.setTimeout(() => setShowBrochureReady(true), 5000);
      }
    };

    void runPending();

    const onAuth = () => {
      void runPending();
    };
    window.addEventListener(getAuthChangeEventName(), onAuth);
    return () => window.removeEventListener(getAuthChangeEventName(), onAuth);
  }, [project, loading, isShortlisted, toggleProjectShortlist]);

  useEffect(() => {
    if (loading || !project) return;
    const sectionId = resolveProjectSectionId(location.hash.replace(/^#/, ""));
    if (!sectionId) return;
    const timer = window.setTimeout(
      () => scrollToProjectSection(sectionId),
      120,
    );
    return () => window.clearTimeout(timer);
  }, [loading, project, location.hash]);

  useEffect(() => {
    if (!project) return;

    const apiBase = (
      import.meta.env.VITE_API_URL || "https://api.propzrealty.in"
    ).replace(/\/+$/, "");
    const siteBase = getSiteOrigin();
    const rawImage = pickProjectOgImageSource(project);
    const projectPath = getProjectUrl(project);
    const canonicalUrl = project.canonicalUrl?.trim()
      ? project.canonicalUrl.trim()
      : projectPath
        ? buildCanonicalUrl(projectPath)
        : undefined;
    const organizationId = getOrganizationId(siteBase);
    const heroSrc = processImageSrc(project.image);
    const cmsOg = project.ogImage?.trim()
      ? toAbsoluteOgImageUrl(project.ogImage.trim(), { apiBase, siteBase })
      : "";
    const ogImage = cmsOg || toAbsoluteOgImageUrl(rawImage, { apiBase, siteBase });

    if (heroSrc) {
      const preloadId = "project-hero-preload";
      let link = document.head.querySelector(
        `link#${preloadId}`,
      ) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.id = preloadId;
        link.rel = "preload";
        link.as = "image";
        document.head.appendChild(link);
      }
      link.href = heroSrc;
    }

    applySeo({
      title: project.seoTitle || `${displayName} in ${project.location}`,
      description:
        project.seoDescription ||
        project.description ||
        `Explore ${displayName} by ${project.developer || project.builder} in ${project.location}. ${
          project.type ? `${project.type} project` : "Premium project"
        }${project.priceRange ? ` starting from ${project.priceRange}` : ""}. Book a free site visit today.`,
      keywords:
        project.seoKeywords && project.seoKeywords.length > 0
          ? project.seoKeywords
          : [
              project.name,
              project.location || "Bengaluru",
              project.area || "",
              project.type || "apartment",
              "site visit",
              "Propz Realty",
            ].filter(Boolean),
      ogImage,
      canonicalUrl,
      favicon: project.favicon || undefined,
    });

    const projectSchema = {
      "@context": "https://schema.org",
      "@type": "Residence",
      "@id": `${canonicalUrl || `${siteBase}/projects`}#residence`,
      name: displayName || project.name,
      description:
        project.seoDescription ||
        project.description ||
        `Explore ${project.name} in ${project.location || "Bengaluru"} with Propz Realty.`,
      image: ogImage ? [ogImage] : undefined,
      url: canonicalUrl || undefined,
      publisher: { "@id": organizationId },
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
          name: displayName || project.name,
          item: canonicalUrl || `${siteBase}/projects`,
        },
      ],
    };

    applyJsonLd(
      "project-organization",
      buildOrganizationJsonLd(siteBase, {
        contact,
        branding,
        logoUrl: branding.logoUrl,
        siteName: branding.siteName,
      }),
    );
    let schemaOverride: unknown = null;
    if (project.schemaMarkup?.trim()) {
      try {
        schemaOverride = JSON.parse(project.schemaMarkup);
      } catch {
        schemaOverride = null;
      }
    }
    applyJsonLd("project-detail", schemaOverride || projectSchema);
    applyJsonLd("project-breadcrumb", breadcrumbSchema);

    const stripFormattingForSeoText = (value: string) => {
      // Convert **bold** -> bold text, and [label](url) -> label text.
      return String(value || "")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
    };

    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: resolveProjectFaqs(project).map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: stripFormattingForSeoText(faq.answer),
        },
      })),
    };
    applyJsonLd("project-faq", faqSchema);

    // Reset favicon to default when leaving (cleanup on unmount)
    return () => {
      resetFavicon();
      applyJsonLd("project-organization", null);
      applyJsonLd("project-detail", null);
      applyJsonLd("project-breadcrumb", null);
      applyJsonLd("project-faq", null);
      const preload = document.head.querySelector("link#project-hero-preload");
      if (preload?.parentNode) preload.parentNode.removeChild(preload);
    };
  }, [project, location.pathname, displayName, contact, branding]);

  if (loading && !project) {
    const skeletonTitle = slug || id || "Project";
    return (
      <div className={LANDING_PAGE_SHELL}>
        <div
          className="relative aspect-[16/10] max-h-[70vh] w-full animate-pulse bg-muted sm:aspect-[21/9]"
          aria-hidden
        />
        <div className="container py-8">
          <div className="h-8 w-2/3 max-w-xl animate-pulse rounded-lg bg-muted" />
          <div className="mt-3 h-4 w-1/2 max-w-md animate-pulse rounded bg-muted/80" />
          <p className="mt-6 font-body text-sm text-muted-foreground">
            Loading {skeletonTitle.replace(/-/g, " ")}…
          </p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className={LANDING_PAGE_SHELL}>
        <div className="container py-20 text-center">
          <h1 className="font-display text-3xl font-bold text-foreground">
            Project Not Found
          </h1>
          <p className="text-muted-foreground font-body mt-3">
            {fetchError ||
              "The project you're looking for doesn't exist, is not published yet, or could not be loaded from the server."}
          </p>
          <Link
            to="/projects"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors font-body"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const toggleShortlist = () => {
    void toggleProjectShortlist(project.id);
  };

  const returnUrl = `${location.pathname}${location.search}`;

  const openBrochurePdf = (url: string) => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const scheduleBrochureReadyPopup = () => {
    window.setTimeout(() => setShowBrochureReady(true), 5000);
  };

  const handleSaveProject = async () => {
    if (!project) return;
    if (!isSiteUserLoggedIn()) {
      setLoginModalContext("save");
      setPendingAuthAction({
        type: "save_project",
        projectId: String(project.id),
        returnUrl,
      });
      setShowLoginModal(true);
      return;
    }
    const already = isShortlisted(project.id);
    await toggleProjectShortlist(project.id);
    if (!already) {
      toast({
        title: "Project Saved Successfully",
        description: `${displayName} was added to your shortlist.`,
      });
    }
  };

  const openBrochureLoginModal = () => {
    if (!project) return;
    const brochureUrl = toAbsoluteAssetUrl(project.brochureUrl);
    setPendingAuthAction({
      type: "open_brochure",
      projectId: String(project.id),
      projectName: displayName || project.name,
      brochureUrl: brochureUrl || "",
      returnUrl,
    });
    setShowBrochureLoginModal(true);
  };

  const handleDownloadBrochure = (source = "Download Brochure") => {
    if (!project) return;
    const brochureUrl = toAbsoluteAssetUrl(project.brochureUrl);

    if (!isSiteUserLoggedIn()) {
      openBrochureLoginModal();
      return;
    }

    if (!brochureUrl) {
      toast({
        title: "Brochure unavailable",
        description: "Please WhatsApp us and we will share pricing details.",
        variant: "destructive",
      });
      return;
    }

    openBrochurePdf(brochureUrl);
    void trackBrochureDownload({
      projectId: String(project.id),
      projectName: displayName || project.name,
      brochureUrl,
      source,
      phone: getStoredUser()?.phone,
      deviceType: getDeviceType(),
    });
    scheduleBrochureReadyPopup();
  };

  // Use project phone if available, otherwise site contact (primary / WhatsApp)
  const phoneNumber = project.phone || contact.whatsapp || contact.phonePrimary;

  // Combine hero image + gallery for full gallery
  const galleryImages = [
    processImageSrc(project.image),
    ...processGalleryImages(
      project.gallery.filter((url) => url !== project.image),
    ),
  ];

  /** Brochure & cost sheet are not shown on the public page; we attach links in WhatsApp messages only. */
  const brochureAbs = toAbsoluteAssetUrl(project.brochureUrl);
  const costSheetAbs = toAbsoluteAssetUrl(project.costSheetUrl);
  const docLines: string[] = [];
  if (brochureAbs) docLines.push(`Brochure: ${brochureAbs}`);
  if (costSheetAbs) docLines.push(`Cost sheet: ${costSheetAbs}`);
  const docBlock = docLines.length ? `\n\n${docLines.join("\n")}` : "";

  const openProjectWhatsApp = (unitType?: string) => {
    const intro = unitType
      ? `Hi, I'm interested in ${project.name} — ${unitType}.`
      : `Hi, I'm interested in ${project.name}.`;
    const url = getWhatsAppHref(
      phoneNumber,
      `${intro}${docBlock}\n\nPlease share more details.`,
    );
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const projectFaqs = resolveProjectFaqs(project);
  const toggleFaq = (key: string) =>
    setOpenFaqs((prev) => ({ ...prev, [key]: !prev[key] }));

  const projectAmenities = project.amenities || [];

  const scrollToVirtualTour = () => {
    document
      .getElementById("virtual-tour")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const similar = findSimilarProjects(project, allProjects, 3);

  const developerName = getPrimaryDeveloperName(project);
  const developerSummary = developerName
    ? (buildDeveloperSummaries(allProjects).find(
        (s) => s.name === developerName,
      ) ?? {
        slug: slugifyDeveloperName(developerName),
        name: developerName,
        projectCount: 1,
        areas: project.area ? [project.area] : [],
        coverImage: project.image,
      })
    : null;

  const scrollSimilarProjects = (direction: "left" | "right") => {
    const el = similarScrollRef.current;
    if (!el) return;
    const amount = Math.max(220, Math.floor(el.clientWidth * 0.85));
    el.scrollBy({
      left: direction === "right" ? amount : -amount,
      behavior: "smooth",
    });
  };

  const nearbyPlaces = getNearbyPlaces(project.area, project.location, project.nearbyPlaces);
  const showVideos = projectHasVideos(
    project.youtubeUrl,
    project.instagramReelUrl,
  );

  return (
    <div className={LANDING_PAGE_SHELL}>
      <ProjectLandingOfferBar project={project} offerTitle={offerBarTitle} />

      <ProjectLandingNav
        projectName={project.name || displayName}
        phoneNumber={phoneNumber}
        links={navLinks}
        onCall={() => trackCta({ ctaType: "call", project: project.name })}
        onWhatsApp={() => {
          trackCta({ ctaType: "whatsapp", project: project.name });
          openProjectWhatsApp();
        }}
        onBookVisit={() => {
          trackCta({ ctaType: "other", project: project.name });
          setShowCustomSearch(true);
        }}
      />

      <ProjectLandingHero
        project={project}
        displayName={displayName}
        heroTitle={heroTitle}
        heroSubtitle={heroSubtitle}
        showHeroSubtitle={showHeroSubtitle}
        heroTitleIsLong={heroTitleIsLong}
        galleryImages={galleryImages}
        galleryAlts={project.galleryAlts || []}
        priceSheetUrl={costSheetAbs}
        isShortlisted={isShortlisted(project.id)}
        isInCompare={isInCompare(project.id)}
        onToggleShortlist={() => {
          void handleSaveProject();
        }}
        onToggleCompare={() =>
          isInCompare(project.id)
            ? removeFromCompare(project.id)
            : addToCompare(project)
        }
        onBookVisit={() => {
          trackCta({ ctaType: "other", project: project.name });
          setShowCustomSearch(true);
        }}
        onWhatsApp={() => {
          trackCta({ ctaType: "whatsapp", project: project.name });
          openProjectWhatsApp();
        }}
        onDownloadBrochure={() => handleDownloadBrochure("Download Brochure")}
      />

      {showHighlights ? <ProjectLandingStats project={project} /> : null}

      {showFloorPlans || showMasterPlanBlock ? (
      <section
        className={LANDING_SECTION}
        id="unit-configuration"
      >
        <div className={LANDING_INNER}>
          <FloorPlansPricing
            project={project}
            embedded
            layout="cards"
            masterPlan={
              showMasterPlanBlock ? resolved?.masterPlan ?? project.masterPlan : null
            }
            sectionTitle={
              showMasterPlanBlock && isMasterPlanVisible(resolved?.masterPlan ?? project.masterPlan)
                ? sectionUnit?.title ?? "Floor Plans & Master Plan"
                : sectionUnit?.title ?? "Pricing & Unit Plans"
            }
            sectionLead={
              sectionUnit?.lead ||
              "Review configurations and pick the layout that fits your family."
            }
            guestLoginMessage={
              sectionUnit ? getFloorPlanGuestMessage(sectionUnit) : undefined
            }
            phoneNumber={phoneNumber}
            brochureUrl={project.brochureUrl || project.costSheetUrl}
            hasVirtualTour={Boolean(project.virtualTour)}
            isTabActive
            onBookVisit={(unitType) => {
              trackCta({
                ctaType: "other",
                project: unitType
                  ? `${project.name} — ${unitType}`
                  : project.name,
              });
              setShowCustomSearch(true);
            }}
            onWhatsApp={(unitType) => {
              trackCta({
                ctaType: "whatsapp",
                project: unitType
                  ? `${project.name} — ${unitType}`
                  : project.name,
              });
              openProjectWhatsApp(unitType);
            }}
            onCall={() => trackCta({ ctaType: "call", project: project.name })}
            onView3DTour={scrollToVirtualTour}
            onGrabLowestCost={() =>
              handleDownloadBrochure("Grab Lowest Cost")
            }
          />
        </div>
      </section>
      ) : null}

      {showAboutBlock ? (
      <ProjectLandingAbout
        project={project}
        displayName={displayName}
        title={sectionAbout?.title}
        lead={sectionAbout?.lead}
        body={sectionAbout?.body}
        description={project.description}
      />
      ) : null}

      {showWhyChooseBlock ? (
      <ProjectWhyChoose
        project={project}
        title={
          (resolved ? blockCopy(resolved, "whyChoose").title : undefined) ||
          (project.detailSections as { whyChoose?: { title?: string } } | undefined)?.whyChoose?.title
        }
        lead={
          (resolved ? blockCopy(resolved, "whyChoose").lead : undefined) ||
          (project.detailSections as { whyChoose?: { lead?: string } } | undefined)?.whyChoose?.lead
        }
      />
      ) : null}

      {showAmenitiesBlock ? (
      <ProjectAmenitiesTabs
        amenities={projectAmenities}
        title={sectionAmenities?.title ?? "A world of wonder for every age"}
        lead={sectionAmenities?.lead}
        body={sectionAmenities?.body}
        preserveTitleCase={sectionAmenities?.titleIsCustom}
      />
      ) : null}

      {showLocationBlock ? (
      <ProjectLocationTabs
        projectName={displayName}
        mapQuery={mapQuery}
        mapsHref={mapsHref}
        categories={nearbyPlaces}
        title={
          sectionLocation?.title ?? "Everything your family needs, minutes away"
        }
        lead={sectionLocation?.lead}
        body={sectionLocation?.body}
        preserveTitleCase={sectionLocation?.titleIsCustom}
      />
      ) : null}

      {showVideos && showVideoBlock ? (
        <div className={`${LANDING_INNER} ${LANDING_SECTION}`}>
          <ProjectDetailSection
            id="videos"
            title={sectionVideos?.title ?? "Videos and Instagram"}
            icon={Play}
            lead={sectionVideos?.lead}
            body={sectionVideos?.body}
            preserveTitleCase={sectionVideos?.titleIsCustom}
          >
            <ProjectVideoSection
              projectName={displayName}
              youtubeUrl={project.youtubeUrl}
              instagramReelUrl={project.instagramReelUrl}
            />
          </ProjectDetailSection>
        </div>
      ) : null}

      {project.virtualTour ? (
        <div className={`${LANDING_INNER} ${LANDING_SECTION}`}>
          <ProjectDetailSection
            id="virtual-tour"
            title={sectionVirtualTour?.title ?? "360° virtual view"}
            icon={Video}
            lead={sectionVirtualTour?.lead}
            body={sectionVirtualTour?.body}
            preserveTitleCase={sectionVirtualTour?.titleIsCustom}
            className={SECTION_SCROLL_MT}
          >
            <div
              className="relative aspect-video cursor-grab overflow-hidden rounded-xl border bg-black active:cursor-grabbing"
              onMouseDown={(event) => {
                setIsTourDragging(true);
                setTourDragStartX(event.clientX);
                setTourPanStart(tourPan);
              }}
              onMouseMove={(event) => {
                if (!isTourDragging) return;
                const delta = event.clientX - tourDragStartX;
                const next = Math.min(
                  100,
                  Math.max(0, tourPanStart - delta * 0.08),
                );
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
                const next = Math.min(
                  100,
                  Math.max(0, tourPanStart - delta * 0.08),
                );
                setTourPan(next);
              }}
              onTouchEnd={() => setIsTourDragging(false)}
            >
              <img
                src={processImageSrc(project.virtualTour)}
                alt={`${project.name} 360 view`}
                className="pointer-events-none h-full w-[220%] max-w-none select-none object-cover"
                draggable={false}
                style={{ transform: `translateX(${-1.2 * tourPan}%)` }}
              />
            </div>
            <div className="mt-3">
              <button
                type="button"
                onClick={() => setTourPan(50)}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 py-1.5 font-body text-xs font-semibold hover:bg-muted"
              >
                Reset view
              </button>
            </div>
          </ProjectDetailSection>
        </div>
      ) : null}

      {developerName && developerSummary && showDeveloperBlock ? (
        <ProjectDeveloperSection
          developerName={developerSummary.name}
          developerSlug={developerSummary.slug}
          projectCount={developerSummary.projectCount}
          areas={developerSummary.areas}
          coverImage={developerSummary.coverImage}
          title={sectionDeveloper?.title}
          lead={sectionDeveloper?.lead}
          body={sectionDeveloper?.body}
          preserveTitleCase={sectionDeveloper?.titleIsCustom}
          landingLayout
        />
      ) : null}

      {showExpertOpinionBlock ? (
      <ProjectExpertOpinion
        project={project}
        title={sectionExpert?.title}
        lead={sectionExpert?.lead}
        body={sectionExpert?.body}
        preserveTitleCase={sectionExpert?.titleIsCustom}
        landingLayout
      />
      ) : null}

      {showFaqBlock ? (
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className={LANDING_SECTION}
      >
        <div className={LANDING_INNER}>
          <header className="mb-6 max-w-2xl sm:mb-8">
            <h2
              id="faq-heading"
              className="font-display text-[clamp(1.55rem,2.8vw,2.15rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-foreground"
            >
              {sectionFaq?.titleIsCustom && sectionFaq?.title?.trim()
                ? toHeadingTitleCase(
                    stripProjectMarketingTail(sectionFaq.title),
                  )
                : toHeadingTitleCase(`FAQs about ${displayName}`)}
            </h2>
            {sectionFaq?.lead?.trim() ? (
              <p className="mt-2 font-body text-[0.95rem] leading-[1.5] text-muted-foreground">
                {renderFormattedInline(sectionFaq.lead)}
              </p>
            ) : (
              <p className="mt-2 font-body text-[0.95rem] leading-[1.5] text-muted-foreground">
                Common buyer questions about {displayName}.
              </p>
            )}
            {sectionFaq?.body?.trim() ? (
              <div className="mt-3">
                <FormattedTextBlock
                  text={sectionFaq.body}
                  className="!max-w-none !space-y-2"
                  paragraphClassName="font-body text-sm leading-relaxed text-muted-foreground"
                />
              </div>
            ) : null}
            {sectionFaq?.intro?.trim() ? (
              <div className="mt-3">
                <FormattedTextBlock
                  text={sectionFaq.intro}
                  className="!max-w-none !space-y-2"
                  paragraphClassName="font-body text-sm leading-relaxed text-muted-foreground"
                />
              </div>
            ) : (
              <p className="mt-3 font-body text-sm text-muted-foreground">
                Need layouts or pricing? See{" "}
                <ProjectFaqInPageLink sectionId="unit-configuration">
                  floor plans and pricing
                </ProjectFaqInPageLink>
                ,{" "}
                <ProjectFaqInPageLink sectionId="location">
                  location
                </ProjectFaqInPageLink>
                ,{" "}
                <ProjectFaqInPageLink sectionId="amenities">
                  amenities
                </ProjectFaqInPageLink>
                .
              </p>
            )}
          </header>

          <div className="mx-auto max-w-3xl border-t border-[#e0d4c8] lg:mx-0 lg:max-w-none">
            {projectFaqs.map((faq) => (
              <ProjectFaqItem
                key={faq.key}
                answerId={`faq-${faq.key}`}
                question={faq.question}
                answer={
                  <ProjectFaqAnswerContent
                    faq={faq}
                    showDeveloperSection={Boolean(
                      developerName && developerSummary,
                    )}
                  />
                }
                isOpen={!!openFaqs[faq.key]}
                onToggle={() => toggleFaq(faq.key)}
              />
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {similar.length > 0 && showSimilarBlock ? (
        <section
          id="similar-projects"
          className={LANDING_SECTION}
        >
          <div className={LANDING_INNER}>
            <header className="mb-6 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-[clamp(1.45rem,2.6vw,2rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-foreground">
                  {sectionSimilar?.titleIsCustom
                    ? sectionSimilar?.title ??
                      `Similar projects in ${project.location || project.area || "the same area"}`
                    : toHeadingTitleCase(
                        sectionSimilar?.title ??
                          `Similar projects in ${project.location || project.area || "the same area"}`,
                      )}
                </h2>
                {sectionSimilar?.lead?.trim() ? (
                  <p className="mt-1.5 max-w-xl font-body text-sm text-muted-foreground">
                    {renderFormattedInline(sectionSimilar.lead)}
                  </p>
                ) : (
                  <p className="mt-1.5 max-w-xl font-body text-sm text-muted-foreground">
                    Other options buyers compare in this micro-market.
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  aria-label="Scroll similar projects left"
                  onClick={() => scrollSimilarProjects("left")}
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#e0d4c8] bg-card text-foreground"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Scroll similar projects right"
                  onClick={() => scrollSimilarProjects("right")}
                  className="inline-flex h-9 w-9 items-center justify-center border border-[#e0d4c8] bg-card text-foreground"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div
              ref={similarScrollRef}
              className="grid auto-cols-[78%] grid-flow-col gap-3 overflow-x-auto pb-1 snap-x snap-mandatory sm:auto-cols-[45%] lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-3 lg:gap-4 lg:overflow-visible"
            >
              {similar.map((p) => (
                <Link
                  key={p.id}
                  to={getProjectUrl(p)}
                  className="group snap-start overflow-hidden rounded-xl border border-border bg-card transition"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={processImageSrc(p.image)}
                      alt={p.imageAlt || p.name}
                      className="h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-[1.04]"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 bg-primary px-2.5 py-1 font-body text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
                      {p.status}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-foreground">
                      {getProjectPublicName(p)}
                    </h3>
                    <div className="mt-1.5 flex items-center gap-1.5 font-body text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="line-clamp-1">{p.location}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <SiteFooter />

      <ProjectLandingEnquire project={project} />

      {showLoginModal ? (
        <Suspense fallback={null}>
          <LoginModal
            open={showLoginModal}
            onClose={() => setShowLoginModal(false)}
            title={
              loginModalContext === "brochure"
                ? "Login to download brochure"
                : "Login to save project"
            }
            description={
              loginModalContext === "brochure"
                ? "Enter your name and mobile number. We will send a one-time code."
                : "Enter your name and mobile number to save this project."
            }
            onSuccess={() => {
              window.dispatchEvent(new Event(getAuthChangeEventName()));
            }}
          />
        </Suspense>
      ) : null}

      <FloorPlanLeadModal
        open={showBrochureLoginModal}
        onClose={() => setShowBrochureLoginModal(false)}
        project={project}
        onSuccess={() => {
          window.dispatchEvent(new Event(getAuthChangeEventName()));
        }}
      />

      {false && isComparePromoEnabled() ? (
        <ProjectComparePromo
          project={project}
          isInCompare={isInCompare(project.id)}
          compareCount={compareList.length}
          onToggleCompare={() =>
            isInCompare(project.id)
              ? removeFromCompare(project.id)
              : addToCompare(project)
          }
        />
      ) : null}

      {/* Mobile floating footer */}
      <div className="md:hidden">
        <FloatingFooter
          items={[
            {
              id: "save",
              label: isShortlisted(project.id) ? "Saved" : "Save",
              icon: (
                <Heart
                  className={isShortlisted(project.id) ? "fill-current" : undefined}
                />
              ),
              accent: "primary",
              onClick: () => {
                void handleSaveProject();
              },
            },
            {
              id: "brochure",
              label: "Brochure",
              icon: <Download className="h-5 w-5" />,
              accent: "primary",
              onClick: () => handleDownloadBrochure("Download Brochure"),
            },
            {
              id: "search",
              label: "Custom Search",
              icon: <Search className="h-5 w-5" />,
              accent: "primary",
              onClick: () => setShowCustomSearch(true),
            },
          ]}
        />
        <div
          className="h-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
          aria-hidden
        />
      </div>

      {showBookVisit && (
        <BookVisitModal
          projectId={project.id}
          projectName={project.name}
          projectLocation={project.location}
          onClose={() => setShowBookVisit(false)}
        />
      )}

      {showCustomSearch ? (
        <Suspense fallback={null}>
          <CustomSearchModal
            open={showCustomSearch}
            onClose={() => setShowCustomSearch(false)}
            context={{
              leadSource: "Project Floating - Custom Search",
              pageType: "project",
              projectId: String(project.id),
              projectName: displayName || project.name,
              location: project.location || project.area,
              submitLabel: "Find My Property",
              successMessage: "Our Property Expert will contact you shortly.",
            }}
            onSuccess={() => {
              setShowCustomSearch(false);
              toast({
                title: "Request received",
                description: "Our Property Expert will contact you shortly.",
              });
            }}
          />
        </Suspense>
      ) : null}

      {showBrochureReady && brochureAbs ? (
        <Suspense fallback={null}>
          <BrochureReadyModal
            open={showBrochureReady}
            onClose={() => setShowBrochureReady(false)}
            brochureUrl={brochureAbs}
            projectName={displayName}
            onOpenBrochure={() => {
              openBrochurePdf(brochureAbs);
              void trackBrochureDownload({
                projectId: String(project.id),
                projectName: displayName || project.name,
                brochureUrl: brochureAbs,
                source: "Grab Lowest Cost - Download Again",
                phone: getStoredUser()?.phone,
                deviceType: getDeviceType(),
              });
            }}
          />
        </Suspense>
      ) : null}

    </div>
  );
}
