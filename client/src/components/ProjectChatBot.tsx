import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Building2, MapPin, MessageCircle, RotateCcw, Sparkles, X } from "lucide-react";
import { projects as staticProjects, type ProjectStatus, type ProjectType } from "@/data/projects";
import { filterProjects, getAvailableAreas, getAvailableBhkValues } from "@/lib/filterProjects";
import { getProjectUrl } from "@/lib/projectUrl";
import { trackUserActivity } from "@/services/authService";
import { getProjects, type Project } from "@/services/projectService";
import WhatsAppLeadGate from "@/components/WhatsAppLeadGate";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { getWhatsAppHref } from "@/lib/siteSettings";

type SearchMode = "balanced" | "family" | "investment";
type BudgetBand = "" | "under100" | "100to200" | "above200";
type ChatPreset = {
  id: string;
  label: string;
  note: string;
  mode: SearchMode;
  budgetBand: BudgetBand;
  status?: ProjectStatus;
  bhk?: string;
  type?: ProjectType;
  area?: string;
  searchQuery?: string;
};

const propertyTypes: Array<{ value: ProjectType; label: string }> = [
  { value: "apartment", label: "Apartment" },
  { value: "villa", label: "Villa" },
  { value: "plot", label: "Plot" },
];

const statusOptions: ProjectStatus[] = [
  "Ready to Move",
  "Under Construction",
  "New Launch",
  "Upcoming",
];

const quickPresets: ChatPreset[] = [
  {
    id: "move-now",
    label: "Move-in ready",
    note: "Stable shortlist for end users.",
    mode: "family",
    budgetBand: "100to200",
    status: "Ready to Move",
  },
  {
    id: "growth-mode",
    label: "Future growth",
    note: "Broader pipeline with higher upside.",
    mode: "investment",
    budgetBand: "above200",
    status: "New Launch",
  },
  {
    id: "easy-start",
    label: "Start broad",
    note: "Low-friction search to explore options.",
    mode: "balanced",
    budgetBand: "under100",
  },
];

const goalCopy: Record<SearchMode, { title: string; detail: string }> = {
  balanced: {
    title: "Balanced",
    detail: "Keeps options open and ranks practical matches first.",
  },
  family: {
    title: "Family-first",
    detail: "Favors ready inventory, livability, and lower uncertainty.",
  },
  investment: {
    title: "Investment",
    detail: "Pushes launch-stage and growth-led opportunities upward.",
  },
};

function normalizeSearch(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, 80);
}

function getBudgetLabel(budgetBand: BudgetBand) {
  if (budgetBand === "under100") return "Up to 1 Cr";
  if (budgetBand === "100to200") return "1 Cr - 2 Cr";
  if (budgetBand === "above200") return "Above 2 Cr";
  return "Any budget";
}

function scoreProject(project: Project, mode: SearchMode) {
  let score = 0;
  const lowerArea = String(project.area || "").toLowerCase();

  if (mode === "family") {
    if (project.status === "Ready to Move") score += 4;
    if (project.type === "apartment") score += 2;
    if (project.type === "villa") score += 1;
  }

  if (mode === "investment") {
    if (project.status === "New Launch") score += 4;
    if (project.status === "Upcoming") score += 3;
    if (project.type === "plot") score += 2;
    if (lowerArea.includes("north") || lowerArea.includes("sarjapur")) score += 1;
  }

  if (mode === "balanced") {
    if (project.status === "Ready to Move") score += 2;
    if (project.type === "apartment") score += 1;
  }

  return score;
}

function getProjectReason(project: Project, mode: SearchMode) {
  if (mode === "family") {
    if (project.status === "Ready to Move") return "Good family fit because possession risk is low.";
    if (project.type === "apartment") return "Good family fit because upkeep and community living are predictable.";
    return "Good family fit based on your current live filters.";
  }

  if (mode === "investment") {
    if (project.status === "New Launch" || project.status === "Upcoming") {
      return "Good investment fit because earlier inventory can offer better entry points.";
    }
    return "Good investment fit based on location and current market positioning.";
  }

  return "Good all-round fit for the filters you have applied.";
}

export default function ProjectChatBot({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const navigate = useNavigate();
  const { contact } = useSiteSettings();

  const [open, setOpen] = useState(defaultOpen);
  const [projectList, setProjectList] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [area, setArea] = useState("");
  const [type, setType] = useState<ProjectType | "">("");
  const [bhk, setBhk] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "">("");
  const [mode, setMode] = useState<SearchMode>("balanced");
  const [budgetBand, setBudgetBand] = useState<BudgetBand>("");
  const [error, setError] = useState("");
  const [showWhatsAppGate, setShowWhatsAppGate] = useState(false);

  const resolvedPriceRange = useMemo<[number | undefined, number | undefined]>(() => {
    if (budgetBand === "under100") return [undefined, 100];
    if (budgetBand === "100to200") return [100, 200];
    if (budgetBand === "above200") return [200, undefined];
    return [undefined, undefined];
  }, [budgetBand]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const data = await getProjects();
        if (data && data.length > 0) {
          setProjectList(data);
          return;
        }
      } catch {
        // Fall back to bundled project data.
      }

      setProjectList(staticProjects as Project[]);
    };

    void fetchProjects();
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    void trackUserActivity({
      action: "chatbot.session.start",
      entityType: "chatbot",
      metadata: {
        mode,
      },
    });
  }, [open]);

  const matches = useMemo(
    () =>
      filterProjects(
        {
          searchQuery,
          area,
          type,
          bhk,
          status,
          priceMin: resolvedPriceRange[0],
          priceMax: resolvedPriceRange[1],
        },
        projectList,
      ),
    [searchQuery, area, type, bhk, status, resolvedPriceRange, projectList],
  );

  const rankedMatches = useMemo(
    () =>
      [...matches].sort((left, right) => {
        const scoreDelta = scoreProject(right, mode) - scoreProject(left, mode);
        if (scoreDelta !== 0) {
          return scoreDelta;
        }

        return String(left.name || "").localeCompare(String(right.name || ""));
      }),
    [matches, mode],
  );

  const areasForSelection = useMemo(
    () =>
      getAvailableAreas(
        filterProjects(
          {
            searchQuery,
            type,
            bhk,
            status,
            priceMin: resolvedPriceRange[0],
            priceMax: resolvedPriceRange[1],
          },
          projectList,
        ),
      ),
    [searchQuery, type, bhk, status, resolvedPriceRange, projectList],
  );

  const typesForSelection = useMemo(() => {
    const availableProjects = filterProjects(
      {
        searchQuery,
        area,
        bhk,
        status,
        priceMin: resolvedPriceRange[0],
        priceMax: resolvedPriceRange[1],
      },
      projectList,
    );

    return propertyTypes.filter(({ value }) => availableProjects.some((project) => project.type === value));
  }, [searchQuery, area, bhk, status, resolvedPriceRange, projectList]);

  const bhkForSelection = useMemo(
    () =>
      getAvailableBhkValues(
        filterProjects(
          {
            searchQuery,
            area,
            type,
            status,
            priceMin: resolvedPriceRange[0],
            priceMax: resolvedPriceRange[1],
          },
          projectList,
        ),
      ),
    [searchQuery, area, type, status, resolvedPriceRange, projectList],
  );

  const statusForSelection = useMemo(() => {
    const availableProjects = filterProjects(
      {
        searchQuery,
        area,
        type,
        bhk,
        priceMin: resolvedPriceRange[0],
        priceMax: resolvedPriceRange[1],
      },
      projectList,
    );

    return statusOptions.filter((option) => availableProjects.some((project) => project.status === option));
  }, [searchQuery, area, type, bhk, resolvedPriceRange, projectList]);

  useEffect(() => {
    if (area && !areasForSelection.includes(area)) {
      setArea("");
    }
  }, [area, areasForSelection]);

  useEffect(() => {
    if (type && !typesForSelection.some((item) => item.value === type)) {
      setType("");
    }
  }, [type, typesForSelection]);

  useEffect(() => {
    if (bhk && !bhkForSelection.includes(bhk)) {
      setBhk("");
    }
  }, [bhk, bhkForSelection]);

  useEffect(() => {
    if (status && !statusForSelection.includes(status)) {
      setStatus("");
    }
  }, [status, statusForSelection]);

  const previewProjects = rankedMatches.slice(0, 3);
  const locationQuickSuggestions = useMemo(() => getAvailableAreas(projectList).slice(0, 5), [projectList]);

  const selectionSummary = [
    searchQuery ? `Keyword: ${searchQuery}` : "",
    area ? `Area: ${area}` : "",
    type ? `Type: ${type}` : "",
    bhk ? `BHK: ${bhk}` : "",
    status ? `Status: ${status}` : "",
    `Budget: ${getBudgetLabel(budgetBand)}`,
  ].filter(Boolean);

  const assistantReply = useMemo(() => {
    if (rankedMatches.length === 0) {
      return "I do not see any exact matches for this combination yet. Relax one filter and I will widen the shortlist immediately.";
    }

    const leadProject = rankedMatches[0];
    const projectName = leadProject?.name || "this shortlist";

    if (!searchQuery && !area && !type && !bhk && !status && !budgetBand) {
      return "Start with location, budget, or home type. I will keep the shortlist live instead of making you go through a long form.";
    }

    return `${rankedMatches.length} matches found. Right now ${projectName} is surfacing first based on your current filters.`;
  }, [rankedMatches, searchQuery, area, type, bhk, status, budgetBand, mode]);

  function resetChat(keepOpen = false) {
    setSearchQuery("");
    setArea("");
    setType("");
    setBhk("");
    setStatus("");
    setMode("balanced");
    setBudgetBand("");
    setError("");

    if (!keepOpen) {
      setOpen(false);
    }
  }

  function applyPreset(preset: ChatPreset) {
    setSearchQuery(preset.searchQuery || "");
    setArea(preset.area || "");
    setType(preset.type || "");
    setBhk(preset.bhk || "");
    setStatus(preset.status || "");
    setMode(preset.mode);
    setBudgetBand(preset.budgetBand);
    setError("");

    void trackUserActivity({
      action: "chatbot.preset.apply",
      entityType: "chatbot",
      details: `Applied chatbot preset ${preset.label}`,
      metadata: {
        presetName: preset.label,
        mode: preset.mode,
        budgetBand: preset.budgetBand,
      },
    });
  }

  function showProjects() {
    if (rankedMatches.length === 0) {
      setError("No projects match this combination. Relax a filter and try again.");
      return;
    }

    const params = new URLSearchParams();

    if (searchQuery) params.set("search", searchQuery);
    if (area) params.set("area", area);
    if (type) params.set("type", type);
    if (bhk) params.set("bhk", bhk);
    if (status) params.set("status", status);
    if (resolvedPriceRange[0] !== undefined) params.set("priceMin", String(resolvedPriceRange[0]));
    if (resolvedPriceRange[1] !== undefined) params.set("priceMax", String(resolvedPriceRange[1]));

    void trackUserActivity({
      action: "chatbot.search.submit",
      entityType: "chatbot",
      details: `Submitted chatbot search with ${rankedMatches.length} matches`,
      metadata: {
        searchQuery,
        area,
        type,
        bhk,
        status,
        budgetBand,
        mode,
        resultCount: rankedMatches.length,
      },
    });

    navigate(`/projects${params.toString() ? `?${params.toString()}` : ""}`);
    resetChat();
  }

  function openProject(project: Project) {
    const projectId = project.id || project._id || "";

    void trackUserActivity({
      action: "chatbot.project.open",
      entityType: "chatbot",
      entityId: projectId,
      details: "Opened project from chatbot preview",
      metadata: {
        searchQuery,
        area,
        type,
        bhk,
        status,
        budgetBand,
        mode,
      },
    });

    navigate(getProjectUrl(project));
    resetChat();
  }

  function relaxFilters() {
    setError("");

    if (status) {
      setStatus("");
      return;
    }

    if (bhk) {
      setBhk("");
      return;
    }

    if (type) {
      setType("");
      return;
    }

    if (budgetBand) {
      setBudgetBand("");
      return;
    }

    if (area) {
      setArea("");
      return;
    }

    if (searchQuery) {
      setSearchQuery("");
      return;
    }

    setError("The assistant is already showing the full inventory.");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        style={launcherButton}
        aria-label="Open property assistant"
      >
        <MessageCircle size={22} />
      </button>

      {!open && (
        <div style={launcherHintWrap}>
          <div style={launcherHintEyebrow}>New assistant</div>
          <div style={launcherHintText}>Find better matches without going through a long chatbot flow.</div>
        </div>
      )}

      {open && (
        <div style={panelShell}>
          <div style={panelHeader}>
            <div>
              <div style={panelTitle}>Propz Realty Assistant</div>
              <div style={panelSubtitle}>Live recommendations based on your budget and area.</div>
            </div>
            <button type="button" onClick={() => setOpen(false)} style={headerIconButton} aria-label="Close assistant">
              <X size={16} />
            </button>
          </div>

          <div style={panelBody}>
            <div style={heroCard}>
              <div style={assistantBadge}>
                <Sparkles size={14} /> Assistant reply
              </div>
              <div style={assistantReplyText}>{assistantReply}</div>
              <div style={heroStatRow}>
                <div style={heroStatCard}>
                  <div style={heroStatLabel}>Live matches</div>
                  <div style={heroStatValue}>{rankedMatches.length}</div>
                </div>
              </div>
            </div>

            <section style={sectionWrap}>
              <div style={sectionTitle}>Tell me the basics</div>
              <div style={inputLabel}>Keyword or locality</div>
              <div style={searchInputWrap}>
                <MapPin size={16} color="#6E0901" />
                <input
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(normalizeSearch(event.target.value));
                    setError("");
                  }}
                  placeholder="Whitefield, North Bangalore, township, villa..."
                  style={searchInput}
                />
              </div>

              <div style={chipRow}>
                {locationQuickSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    style={chipButton}
                    onClick={() => {
                      setSearchQuery(suggestion);
                      setError("");
                    }}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>

              <div style={filterGroup}>
                <div style={inputLabel}>Specific area</div>
                <div style={chipRow}>
                  <button type="button" style={area === "" ? activeFilterChip : filterChip} onClick={() => setArea("")}>
                    All areas
                  </button>
                  {areasForSelection.slice(0, 8).map((option) => (
                    <button
                      key={option}
                      type="button"
                      style={area === option ? activeFilterChip : filterChip}
                      onClick={() => {
                        setArea(option);
                        setError("");
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div style={filterGroup}>
                <div style={inputLabel}>Budget</div>
                <div style={chipRow}>
                  {([
                    ["", "Any budget"],
                    ["under100", "Up to 1 Cr"],
                    ["100to200", "1 Cr - 2 Cr"],
                    ["above200", "Above 2 Cr"],
                  ] as Array<[BudgetBand, string]>).map(([value, label]) => (
                    <button
                      key={value || "any-budget"}
                      type="button"
                      style={budgetBand === value ? activeFilterChip : filterChip}
                      onClick={() => {
                        setBudgetBand(value);
                        setError("");
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={dualGrid}>
                <div style={filterGroupCompact}>
                  <div style={inputLabel}>Home type</div>
                  <div style={chipRow}>
                    <button type="button" style={type === "" ? activeFilterChip : filterChip} onClick={() => setType("")}>
                      Any type
                    </button>
                    {typesForSelection.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        style={type === option.value ? activeFilterChip : filterChip}
                        onClick={() => {
                          setType(option.value);
                          setError("");
                        }}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={filterGroupCompact}>
                  <div style={inputLabel}>Bedrooms</div>
                  <div style={chipRow}>
                    <button type="button" style={bhk === "" ? activeFilterChip : filterChip} onClick={() => setBhk("")}>
                      Any BHK
                    </button>
                    {bhkForSelection.map((option) => (
                      <button
                        key={option}
                        type="button"
                        style={bhk === option ? activeFilterChip : filterChip}
                        onClick={() => {
                          setBhk(option);
                          setError("");
                        }}
                      >
                        {option} BHK
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={filterGroup}>
                <div style={inputLabel}>Project status</div>
                <div style={chipRow}>
                  <button type="button" style={status === "" ? activeFilterChip : filterChip} onClick={() => setStatus("")}>
                    Any status
                  </button>
                  {statusForSelection.map((option) => (
                    <button
                      key={option}
                      type="button"
                      style={status === option ? activeFilterChip : filterChip}
                      onClick={() => {
                        setStatus(option);
                        setError("");
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section style={sectionWrap}>
              <div style={summaryCard}>
                <div style={summaryHeader}>
                  <div style={summaryHeaderTitle}>Current brief</div>
                  <button type="button" style={resetButton} onClick={() => resetChat(true)}>
                    <RotateCcw size={14} /> Reset
                  </button>
                </div>

                <div style={summaryPills}>
                  {selectionSummary.map((item) => (
                    <span key={item} style={summaryPill}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <section style={sectionWrap}>
              <div style={resultsHeader}>
                <div>
                  <div style={sectionTitle}>Top picks right now</div>
                  <div style={sectionSubtle}>These are ranked live based on your current filters.</div>
                </div>
                <div style={matchBadge}>{rankedMatches.length} matches</div>
              </div>

              {previewProjects.length > 0 ? (
                <div style={resultList}>
                  {previewProjects.map((project) => {
                    const projectId = project.id || project._id;
                    if (!projectId) {
                      return null;
                    }

                    return (
                      <button key={projectId} type="button" style={resultCard} onClick={() => openProject(project)}>
                        <div style={resultCardTop}>
                          <div>
                            <div style={resultName}>{project.name}</div>
                            <div style={resultMeta}>
                              <Building2 size={13} /> {project.area || "Bengaluru"} - {project.type || "Property"} - {project.status || "Available"}
                            </div>
                          </div>
                          <div style={resultPrice}>{project.sizes || project.type || "View details"}</div>
                        </div>
                        <div style={resultReason}>{getProjectReason(project, mode)}</div>
                        <div style={resultAction}>Open project details <ArrowRight size={14} /></div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div style={emptyStateCard}>
                  <div style={emptyStateTitle}>No exact match yet</div>
                  <div style={emptyStateText}>Relax one filter and the list will widen immediately.</div>
                  <button type="button" style={secondaryActionButton} onClick={relaxFilters}>
                    Relax one filter
                  </button>
                </div>
              )}

              {error && <div style={errorText}>{error}</div>}
            </section>

            <div style={footerActions}>
              <button type="button" style={primaryActionButton} onClick={showProjects}>
                Show all {rankedMatches.length} matches
              </button>
              <button
                type="button"
                onClick={() => setShowWhatsAppGate(true)}
                style={whatsAppButton}
              >
                Need a human advisor?
              </button>
            </div>
          </div>
        </div>
      )}

      <WhatsAppLeadGate
        isOpen={showWhatsAppGate}
        onClose={() => setShowWhatsAppGate(false)}
        whatsappUrl={getWhatsAppHref(
          contact.whatsapp,
          "Hi I am looking for a property in Bangalore",
        )}
        projectInterested="WhyPropz Chatbot WhatsApp"
        location={typeof window !== "undefined" ? window.location.pathname : "WhyPropz"}
      />
    </>
  );
}

const launcherButton: CSSProperties = {
  position: "fixed",
  right: "20px",
  bottom: "90px",
  width: "62px",
  height: "62px",
  borderRadius: "999px",
  border: "none",
  background: "#6E0901",
  color: "#fff",
  boxShadow: "0 18px 35px rgba(110, 9, 1, 0.28)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  zIndex: 9999,
};

const launcherHintWrap: CSSProperties = {
  position: "fixed",
  right: "20px",
  bottom: "165px",
  width: "240px",
  background: "linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(253,244,239,0.98) 100%)",
  border: "1px solid rgba(110, 9, 1, 0.12)",
  borderRadius: "18px",
  padding: "12px 14px",
  boxShadow: "0 12px 28px rgba(34, 24, 20, 0.12)",
  zIndex: 9998,
};

const launcherHintEyebrow: CSSProperties = {
  fontSize: "11px",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "#6E0901",
  marginBottom: "4px",
  fontWeight: 700,
};

const launcherHintText: CSSProperties = {
  fontSize: "13px",
  lineHeight: 1.45,
  color: "#362421",
};

const panelShell: CSSProperties = {
  position: "fixed",
  right: "20px",
  bottom: "165px",
  width: "390px",
  maxWidth: "calc(100vw - 24px)",
  maxHeight: "72vh",
  borderRadius: "24px",
  overflow: "hidden",
  background: "linear-gradient(180deg, #fffdfa 0%, #fff5ef 100%)",
  boxShadow: "0 28px 70px rgba(30, 17, 12, 0.28)",
  zIndex: 9999,
  border: "1px solid rgba(110, 9, 1, 0.14)",
};

const panelHeader: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "12px",
  padding: "18px 18px 16px",
  background: "radial-gradient(circle at top left, rgba(110, 9, 1, 0.2), transparent 45%), #6E0901",
  color: "#fff",
};

const panelTitle: CSSProperties = {
  fontSize: "18px",
  fontWeight: 800,
  lineHeight: 1.1,
};

const panelSubtitle: CSSProperties = {
  marginTop: "6px",
  fontSize: "12px",
  lineHeight: 1.5,
  color: "rgba(255,255,255,0.82)",
};

const headerIconButton: CSSProperties = {
  width: "32px",
  height: "32px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.22)",
  background: "rgba(255,255,255,0.08)",
  color: "#fff",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  flexShrink: 0,
};

const panelBody: CSSProperties = {
  padding: "16px",
  maxHeight: "calc(72vh - 84px)",
  overflowY: "auto",
};

const heroCard: CSSProperties = {
  padding: "16px",
  borderRadius: "20px",
  background: "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(252, 239, 231, 0.95) 100%)",
  border: "1px solid rgba(165, 75, 26, 0.12)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7)",
};

const assistantBadge: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  padding: "6px 10px",
  borderRadius: "999px",
  background: "rgba(110, 9, 1, 0.08)",
  color: "#6E0901",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
};

const assistantReplyText: CSSProperties = {
  marginTop: "12px",
  fontSize: "14px",
  lineHeight: 1.55,
  color: "#2f211d",
};

const heroStatRow: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "10px",
  marginTop: "14px",
};

const heroStatCard: CSSProperties = {
  borderRadius: "16px",
  padding: "12px",
  background: "rgba(255,255,255,0.82)",
  border: "1px solid rgba(110, 9, 1, 0.08)",
};

const heroStatLabel: CSSProperties = {
  fontSize: "11px",
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  color: "rgba(110, 9, 1, 0.72)",
  fontWeight: 700,
};

const heroStatValue: CSSProperties = {
  marginTop: "4px",
  fontSize: "28px",
  lineHeight: 1,
  fontWeight: 800,
  color: "#6E0901",
};

const heroStatValueSmall: CSSProperties = {
  marginTop: "6px",
  fontSize: "16px",
  lineHeight: 1.2,
  fontWeight: 700,
  color: "#6E0901",
};

const sectionWrap: CSSProperties = {
  marginTop: "14px",
};

const sectionTitle: CSSProperties = {
  fontSize: "14px",
  fontWeight: 800,
  color: "#241816",
};

const sectionSubtle: CSSProperties = {
  marginTop: "4px",
  fontSize: "12px",
  lineHeight: 1.4,
  color: "#6b5650",
};

const goalGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "8px",
  marginTop: "10px",
};

const goalCard: CSSProperties = {
  borderRadius: "18px",
  padding: "12px",
  textAlign: "left",
  border: "1px solid rgba(110, 9, 1, 0.1)",
  background: "rgba(255,255,255,0.88)",
  color: "#2f211d",
  cursor: "pointer",
};

const activeGoalCard: CSSProperties = {
  ...goalCard,
  background: "#6E0901",
  color: "#fff",
  boxShadow: "0 16px 24px rgba(110, 9, 1, 0.18)",
};

const goalCardTitle: CSSProperties = {
  fontSize: "13px",
  fontWeight: 800,
};

const goalCardText: CSSProperties = {
  marginTop: "6px",
  fontSize: "11px",
  lineHeight: 1.45,
  opacity: 0.88,
};

const presetGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: "8px",
  marginTop: "10px",
};

const presetCard: CSSProperties = {
  borderRadius: "18px",
  padding: "12px",
  textAlign: "left",
  border: "1px solid rgba(165, 75, 26, 0.12)",
  background: "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255, 244, 236, 0.95) 100%)",
  cursor: "pointer",
};

const presetTitle: CSSProperties = {
  fontSize: "13px",
  fontWeight: 800,
  color: "#2f211d",
};

const presetNote: CSSProperties = {
  marginTop: "6px",
  fontSize: "11px",
  lineHeight: 1.45,
  color: "#6b5650",
};

const inputLabel: CSSProperties = {
  marginTop: "12px",
  marginBottom: "6px",
  fontSize: "12px",
  fontWeight: 700,
  color: "rgba(110, 9, 1, 0.85)",
};

const searchInputWrap: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  borderRadius: "16px",
  background: "rgba(255,255,255,0.92)",
  border: "1px solid rgba(110, 9, 1, 0.12)",
  padding: "0 12px",
};

const searchInput: CSSProperties = {
  width: "100%",
  border: "none",
  background: "transparent",
  outline: "none",
  color: "#2f211d",
  fontSize: "14px",
  padding: "12px 0",
};

const chipRow: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  marginTop: "8px",
};

const chipButton: CSSProperties = {
  borderRadius: "999px",
  border: "1px solid rgba(165, 75, 26, 0.14)",
  background: "rgba(255,255,255,0.88)",
  color: "#6E0901",
  padding: "7px 12px",
  fontSize: "12px",
  cursor: "pointer",
};

const filterGroup: CSSProperties = {
  marginTop: "6px",
};

const filterGroupCompact: CSSProperties = {
  minWidth: 0,
};

const dualGrid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: "10px",
  marginTop: "4px",
};

const filterChip: CSSProperties = {
  borderRadius: "999px",
  border: "1px solid rgba(110, 9, 1, 0.12)",
  background: "rgba(255,255,255,0.88)",
  color: "rgba(110, 9, 1, 0.85)",
  padding: "8px 12px",
  fontSize: "12px",
  cursor: "pointer",
};

const activeFilterChip: CSSProperties = {
  ...filterChip,
  background: "#6E0901",
  color: "#fff",
  boxShadow: "0 10px 18px rgba(110, 9, 1, 0.16)",
};

const summaryCard: CSSProperties = {
  borderRadius: "20px",
  padding: "14px",
  background: "rgba(255,255,255,0.9)",
  border: "1px solid rgba(110, 9, 1, 0.1)",
};

const summaryHeader: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "10px",
};

const summaryHeaderTitle: CSSProperties = {
  fontSize: "13px",
  fontWeight: 800,
  color: "#241816",
};

const resetButton: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  border: "none",
  background: "transparent",
  color: "#6E0901",
  fontSize: "12px",
  fontWeight: 700,
  cursor: "pointer",
};

const summaryPills: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "8px",
  marginTop: "12px",
};

const summaryPill: CSSProperties = {
  borderRadius: "999px",
  padding: "7px 11px",
  background: "rgba(110, 9, 1, 0.08)",
  color: "#6E0901",
  fontSize: "12px",
  fontWeight: 700,
};

const resultsHeader: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "12px",
};

const matchBadge: CSSProperties = {
  borderRadius: "999px",
  padding: "6px 10px",
  background: "#6E0901",
  color: "#fff",
  fontSize: "12px",
  fontWeight: 800,
  whiteSpace: "nowrap",
};

const resultList: CSSProperties = {
  display: "grid",
  gap: "10px",
  marginTop: "12px",
};

const resultCard: CSSProperties = {
  width: "100%",
  textAlign: "left",
  borderRadius: "20px",
  border: "1px solid rgba(110, 9, 1, 0.1)",
  background: "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,247,241,0.96) 100%)",
  padding: "14px",
  cursor: "pointer",
};

const resultCardTop: CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "12px",
};

const resultName: CSSProperties = {
  fontSize: "14px",
  fontWeight: 800,
  color: "#241816",
};

const resultMeta: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  marginTop: "6px",
  fontSize: "12px",
  color: "#6b5650",
  lineHeight: 1.4,
  flexWrap: "wrap",
};

const resultPrice: CSSProperties = {
  fontSize: "12px",
  fontWeight: 800,
  color: "#6E0901",
  textAlign: "right",
};

const resultReason: CSSProperties = {
  marginTop: "10px",
  fontSize: "12px",
  lineHeight: 1.5,
  color: "rgba(110, 9, 1, 0.85)",
};

const resultAction: CSSProperties = {
  marginTop: "10px",
  display: "inline-flex",
  alignItems: "center",
  gap: "6px",
  fontSize: "12px",
  fontWeight: 800,
  color: "#6E0901",
};

const emptyStateCard: CSSProperties = {
  borderRadius: "20px",
  padding: "18px",
  marginTop: "12px",
  background: "rgba(255,255,255,0.92)",
  border: "1px dashed rgba(110, 9, 1, 0.24)",
};

const emptyStateTitle: CSSProperties = {
  fontSize: "14px",
  fontWeight: 800,
  color: "#241816",
};

const emptyStateText: CSSProperties = {
  marginTop: "6px",
  fontSize: "12px",
  lineHeight: 1.5,
  color: "#6b5650",
};

const secondaryActionButton: CSSProperties = {
  marginTop: "12px",
  border: "1px solid rgba(110, 9, 1, 0.14)",
  background: "#fff",
  color: "#6E0901",
  borderRadius: "12px",
  padding: "10px 12px",
  fontSize: "12px",
  fontWeight: 800,
  cursor: "pointer",
};

const errorText: CSSProperties = {
  marginTop: "10px",
  fontSize: "12px",
  color: "#6E0901",
  fontWeight: 700,
};

const footerActions: CSSProperties = {
  display: "grid",
  gap: "8px",
  marginTop: "16px",
};

const primaryActionButton: CSSProperties = {
  width: "100%",
  border: "none",
  borderRadius: "16px",
  padding: "13px 14px",
  background: "#6E0901",
  color: "#fff",
  fontSize: "14px",
  fontWeight: 800,
  cursor: "pointer",
  boxShadow: "0 16px 30px rgba(110, 9, 1, 0.24)",
};

const whatsAppButton: CSSProperties = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  textAlign: "center",
  borderRadius: "16px",
  padding: "12px 14px",
  background: "#25D366",
  color: "#fff",
  textDecoration: "none",
  fontSize: "13px",
  fontWeight: 800,
};
