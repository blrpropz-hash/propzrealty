import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, GitCompareArrows, IndianRupee, Sparkles, ShieldCheck, KeyRound, Target } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { computeRisk, estimatePriceInLakh } from "@/lib/projectInsights";
import { getProjectUrl } from "@/lib/projectUrl";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";
import { applySeo } from "@/lib/seo";
import type { Project } from "@/services/projectService";
import BookVisitModal from "@/components/BookVisitModal";
import { Button } from "@/components/ui/button";

const compareFields = [
  { key: "developer", label: "Developer" },
  { key: "location", label: "Location" },
  { key: "type", label: "Property Type" },
  { key: "status", label: "Status" },
  { key: "priceRange", label: "Price Range" },
  { key: "pricePerSqft", label: "Price/sqft" },
  { key: "sizes", label: "Configuration" },
  { key: "units", label: "Total Units" },
  { key: "possession", label: "Possession" },
  { key: "rera", label: "RERA No." },
] as const;

type CompareFieldKey = (typeof compareFields)[number]["key"];

function formatCell(p: Project, key: CompareFieldKey) {
  const v = p[key];
  if (v === undefined || v === null || String(v).trim() === "") return "—";
  return String(v);
}

function projectCoverUrl(p: Project) {
  const u = processImageSrc(p.image);
  return u && String(u).trim() ? u : null;
}

function compareGridClass(count: number) {
  return cn("grid gap-2", count === 2 ? "grid-cols-2" : "grid-cols-3");
}

function getPossessionRank(project: Project): number {
  const status = (project.status || "").toLowerCase();
  const possession = (project.possession || "").toLowerCase();
  if (status.includes("ready") || possession.includes("ready")) return 0;

  const yearMatch = `${project.possession || ""} ${project.status || ""}`.match(/\b(20\d{2})\b/);
  if (yearMatch) return Number(yearMatch[1]);

  return 9999;
}

export default function Compare() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { isShortlisted, toggleShortlist } = useShortlist();
  const n = compareList.length;
  const [bookVisitProject, setBookVisitProject] = useState<Project | null>(null);

  const budgetWinner = compareList.reduce<Project | null>((best, current) => {
    if (!best) return current;
    const currentPrice = estimatePriceInLakh(current);
    const bestPrice = estimatePriceInLakh(best);
    if (currentPrice <= 0) return best;
    if (bestPrice <= 0 || currentPrice < bestPrice) return current;
    return best;
  }, null);

  const lifestyleWinner = compareList.reduce<Project | null>((best, current) => {
    if (!best) return current;
    const currentScore = (current.amenities || []).length * 2 + (current.unitConfigs || []).length;
    const bestScore = (best.amenities || []).length * 2 + (best.unitConfigs || []).length;
    return currentScore > bestScore ? current : best;
  }, null);

  const timelineWinner = compareList.reduce<Project | null>((best, current) => {
    if (!best) return current;
    return computeRisk(current).score < computeRisk(best).score ? current : best;
  }, null);

  const possessionWinner = compareList.reduce<Project | null>((best, current) => {
    if (!best) return current;
    return getPossessionRank(current) < getPossessionRank(best) ? current : best;
  }, null);

  const budgetReason =
    budgetWinner && estimatePriceInLakh(budgetWinner) > 0
      ? `Starts around ${budgetWinner.priceRange}, leaving more room for interiors, registration, and EMI comfort.`
      : "Has the leanest cost profile in this compare set based on available pricing data.";
  const lifestyleReason = lifestyleWinner
    ? `Offers ${(lifestyleWinner.amenities || []).length} listed amenities and a broader everyday-living mix for family use.`
    : "Shows the strongest daily-living feature depth in this compare set.";
  const timelineReason = timelineWinner
    ? `${timelineWinner.status || "Current status"} with risk score ${computeRisk(timelineWinner).score}/100 gives better execution confidence.`
    : "Has lower execution risk and clearer delivery confidence.";
  const possessionReason =
    possessionWinner && getPossessionRank(possessionWinner) === 0
      ? "Already in or near occupancy-ready stage, which reduces waiting uncertainty."
      : `${possessionWinner?.possession || "Earlier timeline"} is earlier than the other options in this set.`;

  const recommendationLine =
    budgetWinner && timelineWinner && budgetWinner.id === timelineWinner.id
      ? `${budgetWinner.name} is the most balanced pick if you want value plus lower timeline risk.`
      : `${timelineWinner?.name || compareList[0]?.name} suits buyers who want delivery confidence, while ${budgetWinner?.name || compareList[0]?.name} suits buyers focused on budget efficiency.`;

  useEffect(() => {
    applySeo({
      title: "Compare Bengaluru Projects | Propz Realty",
      description: "Compare property price, status, possession timelines, and amenities side-by-side to make a faster buying decision.",
      canonicalUrl: "https://propzrealty.in/compare",
      keywords: ["compare projects Bengaluru", "property comparison", "project possession comparison"],
    });
  }, []);

  return (
    <AppPageShell>
      <div className="container min-w-0 max-w-full py-8 pb-28 md:pb-10">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Tools</p>
            <h1 className="heading-page mt-2 text-3xl font-bold md:text-4xl">Compare Projects</h1>
            <p className="mt-1 font-body text-muted-foreground">
              <span className="md:hidden">Each block shows the same detail for every project in columns — no sideways scrolling.</span>
              <span className="hidden md:inline">Side-by-side comparison of selected projects</span>
            </p>
          </div>
          {compareList.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="focus-ring rounded-xl px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground font-body"
            >
              Clear All
            </button>
          )}
        </div>

        {compareList.length < 2 ? (
          <div className="glass-panel mx-auto max-w-md py-16 text-center animate-scale-in">
            <GitCompareArrows className="mx-auto mb-4 h-16 w-16 text-primary/25" />
            <p className="font-display text-xl text-muted-foreground">Select at least 2 projects to compare</p>
            <Link
              to="/projects"
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 font-body"
            >
              Browse Projects →
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {compareList.length >= 2 && (
              <div className="rounded-2xl border border-border/50 bg-card p-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Guided Compare Story</p>
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <IndianRupee className="h-4 w-4 text-primary" />
                      Budget Advantage
                    </p>
                    <p className="mt-1 text-sm text-foreground/85">
                      <span className="font-semibold">{budgetWinner?.name}</span>: {budgetReason}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Sparkles className="h-4 w-4 text-primary" />
                      Lifestyle Winner
                    </p>
                    <p className="mt-1 text-sm text-foreground/85">
                      <span className="font-semibold">{lifestyleWinner?.name}</span>: {lifestyleReason}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Timeline Confidence
                    </p>
                    <p className="mt-1 text-sm text-foreground/85">
                      <span className="font-semibold">{timelineWinner?.name}</span>: {timelineReason}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <KeyRound className="h-4 w-4 text-primary" />
                      Possession Advantage
                    </p>
                    <p className="mt-1 text-sm text-foreground/85">
                      <span className="font-semibold">{possessionWinner?.name}</span>: {possessionReason}
                    </p>
                  </div>
                </div>
                <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Target className="h-4 w-4 text-primary" />
                    What Should You Pick?
                  </p>
                  <p className="mt-1 text-sm text-foreground/90">{recommendationLine}</p>
                </div>
              </div>
            )}

            {/* Mobile & small tablet: stacked field blocks with N columns so all projects stay visible */}
            <div className="space-y-4 md:hidden">
              <div className={cn("grid gap-2", n === 2 ? "grid-cols-2" : "grid-cols-3")}>
                {compareList.map((p) => {
                  const cover = projectCoverUrl(p);
                  return (
                    <div
                      key={p.id}
                      className="glass-subtle relative flex flex-col overflow-hidden rounded-xl p-2 shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p.id)}
                        className="absolute right-1 top-1 z-10 rounded-full bg-background/90 p-1.5 shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                        aria-label={`Remove ${p.name} from compare`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      {cover ? (
                        <img
                          src={cover}
                          alt={p.imageAlt || p.name}
                          className="mb-2 aspect-[4/3] w-full rounded-lg object-cover"
                        />
                      ) : (
                        <div
                          className="mb-2 flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted/70 text-[10px] text-muted-foreground"
                          aria-hidden
                        >
                          No photo
                        </div>
                      )}
                      <Link
                        to={getProjectUrl(p)}
                        className="line-clamp-2 min-h-[2.5rem] text-center text-[11px] font-bold leading-tight text-foreground transition-colors hover:text-primary font-display sm:text-xs"
                      >
                        {p.name}
                      </Link>
                      <div className="mt-2 flex flex-wrap justify-center gap-1">
                        <Button
                          type="button"
                          className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-card hover:shadow-card-hover font-body"
                          onClick={() => setBookVisitProject(p)}
                        >
                          Book Site Visit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full py-3.5 rounded-xl border font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2 text-foreground hover:bg-muted"
                          onClick={() => void toggleShortlist(p.id)}
                        >
                          {isShortlisted(p.id) ? "Shortlisted" : "Shortlist"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                {compareFields.map(({ key, label }) => (
                  <div
                    key={key}
                    className="rounded-xl border border-border/60 bg-card/90 p-3 shadow-sm backdrop-blur-sm"
                  >
                    <p className="mb-2 border-b border-border/40 pb-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                      {label}
                    </p>
                    <div className={compareGridClass(n)}>
                      {compareList.map((p) => (
                        <div
                          key={p.id}
                          className="min-h-[2.75rem] rounded-lg bg-muted/40 px-1.5 py-2 text-center text-[11px] font-medium leading-snug text-foreground break-words sm:px-2 sm:text-xs"
                        >
                          {formatCell(p, key)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="rounded-xl border border-border/60 bg-card/90 p-3 shadow-sm backdrop-blur-sm">
                  <p className="mb-2 border-b border-border/40 pb-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                    Amenities
                  </p>
                  <div className={compareGridClass(n)}>
                    {compareList.map((p) => (
                      <div key={p.id} className="min-h-[2.75rem] rounded-lg bg-muted/40 p-1.5 sm:p-2">
                        <div className="flex flex-wrap justify-center gap-1">
                          {(p.amenities || []).length ? (
                            (p.amenities || []).map((a) => (
                              <span
                                key={a}
                                className="rounded-full bg-background/80 px-1.5 py-0.5 text-[9px] text-foreground shadow-sm sm:text-[10px]"
                              >
                                {a}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* md+: responsive comparison grid (no horizontal scroll) */}
            <div className="hidden md:block">
              <div className={cn("grid gap-4", n === 2 ? "grid-cols-2" : "grid-cols-3")}>
                {compareList.map((p) => {
                  const cover = projectCoverUrl(p);
                  return (
                    <div key={p.id} className="glass-panel relative rounded-2xl p-4 shadow-glass">
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p.id)}
                        className="absolute right-3 top-3 rounded-full bg-muted/90 p-1.5 shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                        aria-label={`Remove ${p.name} from compare`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      {cover ? (
                        <img
                          src={cover}
                          alt={p.imageAlt || p.name}
                          className="mb-3 h-40 w-full rounded-xl object-cover shadow-sm"
                        />
                      ) : (
                        <div className="mb-3 flex h-40 w-full items-center justify-center rounded-xl bg-muted/70 text-sm text-muted-foreground" aria-hidden>
                          No photo
                        </div>
                      )}
                      <Link
                        to={getProjectUrl(p)}
                        className="font-display text-lg font-bold text-foreground transition-colors hover:text-primary"
                      >
                        {p.name}
                      </Link>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all shadow-card hover:shadow-card-hover font-body"
                          onClick={() => setBookVisitProject(p)}
                        >
                          Book Site Visit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full py-3.5 rounded-xl border font-semibold text-sm transition-colors font-body flex items-center justify-center gap-2 text-foreground hover:bg-muted"
                          onClick={() => void toggleShortlist(p.id)}
                        >
                          {isShortlisted(p.id) ? "Shortlisted" : "Shortlist"}
                        </Button>
                      </div>
                      <div className="mt-4 space-y-2">
                        {compareFields.map(({ key, label }) => (
                          <div key={key} className="rounded-lg border border-border/50 bg-card/70 px-3 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                            <p className="mt-1 text-sm text-foreground break-words">{formatCell(p, key)}</p>
                          </div>
                        ))}
                        <div className="rounded-lg border border-border/50 bg-card/70 px-3 py-2">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Amenities</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {(p.amenities || []).length ? (
                              (p.amenities || []).map((a) => (
                                <span key={a} className="rounded-full bg-muted/80 px-2 py-1 text-xs text-foreground">
                                  {a}
                                </span>
                              ))
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
      {bookVisitProject ? (
        <BookVisitModal
          projectName={bookVisitProject.name}
          projectId={bookVisitProject.id || bookVisitProject._id}
          projectLocation={bookVisitProject.location || bookVisitProject.area || ""}
          onClose={() => setBookVisitProject(null)}
        />
      ) : null}
      <SiteFooter />
    </AppPageShell>
  );
}
