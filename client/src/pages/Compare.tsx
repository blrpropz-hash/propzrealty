import { useCompare } from "@/contexts/CompareContext";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, GitCompareArrows, IndianRupee, Sparkles, ShieldCheck, KeyRound, Target, ChevronDown } from "lucide-react";
import { AppPageShell } from "@/components/layout/AppPageShell";
import { SiteFooter } from "@/components/layout/SiteFooter";
import CompareLoginGate from "@/components/CompareLoginGate";
import { computeRisk, estimatePriceInLakh } from "@/lib/projectInsights";
import { getProjectUrl } from "@/lib/projectUrl";
import { cn } from "@/lib/utils";
import { processImageSrc } from "@/lib/imageUtils";
import { applySeo } from "@/lib/seo";
import type { Project } from "@/services/projectService";
import BookVisitModal from "@/components/BookVisitModal";
import { Button } from "@/components/ui/button";
import { getAuthChangeEventName, isSiteUserLoggedIn } from "@/services/authService";

const compareFields = [
  { key: "developer", label: "Developer" },
  { key: "location", label: "Location" },
  { key: "type", label: "Property Type" },
  { key: "status", label: "Status" },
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
  return cn("grid gap-1.5", count === 2 ? "grid-cols-2" : "grid-cols-3");
}

function GuidedCompareInsights({
  budgetWinner,
  budgetReason,
  lifestyleWinner,
  lifestyleReason,
  timelineWinner,
  timelineReason,
  possessionWinner,
  possessionReason,
  recommendationLine,
  collapsible = false,
}: {
  budgetWinner: Project | null;
  budgetReason: string;
  lifestyleWinner: Project | null;
  lifestyleReason: string;
  timelineWinner: Project | null;
  timelineReason: string;
  possessionWinner: Project | null;
  possessionReason: string;
  recommendationLine: string;
  collapsible?: boolean;
}) {
  const body = (
    <>
      <div className="grid gap-2 md:grid-cols-2">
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
    </>
  );

  if (collapsible) {
    return (
      <details className="group rounded-2xl border border-border/50 bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Expert insights & recommendations
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-3 border-t border-border/40 px-4 pb-4 pt-3">{body}</div>
      </details>
    );
  }

  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">Guided Compare Story</p>
      <div className="mt-3">{body}</div>
    </div>
  );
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
  const [isLoggedIn, setIsLoggedIn] = useState(() => isSiteUserLoggedIn());

  const compareLocked = n >= 2 && !isLoggedIn;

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
    budgetWinner
      ? `${budgetWinner.name} is the most budget-friendly option in this set based on available listing data.`
      : "Has the leanest cost profile in this compare set based on available listing data.";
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
      robots: "noindex, nofollow",
      keywords: ["compare projects Bengaluru", "property comparison", "project possession comparison"],
    });
  }, []);

  useEffect(() => {
    const syncAuth = () => setIsLoggedIn(isSiteUserLoggedIn());
    syncAuth();
    window.addEventListener("storage", syncAuth);
    window.addEventListener(getAuthChangeEventName(), syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener(getAuthChangeEventName(), syncAuth);
    };
  }, []);

  return (
    <AppPageShell variant="plain">
      <div className="container min-w-0 max-w-full py-5 pb-24 md:py-8 md:pb-10">
        <div className="mb-5 flex items-start justify-between gap-3 md:mb-10 md:items-end">
          <div className="min-w-0">
            <p className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-primary md:block">Tools</p>
            <h1 className="heading-page text-2xl font-bold md:mt-2 md:text-4xl">Compare Projects</h1>
            <p className="mt-1 hidden font-body text-muted-foreground md:block">
              Side-by-side comparison of selected projects
            </p>
            {n >= 2 ? (
              <p className="mt-1 text-xs text-muted-foreground md:hidden">
                {n} projects · swipe fields below to review details
              </p>
            ) : null}
          </div>
          {compareList.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="focus-ring shrink-0 rounded-xl px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground md:px-4 md:text-sm font-body"
            >
              Clear All
            </button>
          )}
        </div>

        {compareList.length < 2 ? (
          <div className="surface-flat mx-auto max-w-md py-16 text-center">
            <GitCompareArrows className="mx-auto mb-4 h-16 w-16 text-primary/25" />
            <p className="font-display text-xl text-muted-foreground">Select at least 2 projects to compare</p>
            <Link
              to="/projects"
              className="focus-ring mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 font-body"
            >
              Browse Projects →
            </Link>
          </div>
        ) : compareLocked ? (
          <div className="surface-flat mx-auto max-w-lg py-16 text-center">
            <GitCompareArrows className="mx-auto mb-4 h-14 w-14 text-primary/30" />
            <p className="font-display text-xl font-semibold text-foreground">
              {n} projects ready to compare
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground font-body">
              Sign in with OTP to unlock price, possession, amenities, and guided recommendations side by side.
            </p>
            <Link
              to="/login?redirect=%2Fcompare"
              className="focus-ring mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 font-body"
            >
              Sign in to view comparison
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {compareList.length >= 2 && (
              <div className="hidden md:block">
                <GuidedCompareInsights
                  budgetWinner={budgetWinner}
                  budgetReason={budgetReason}
                  lifestyleWinner={lifestyleWinner}
                  lifestyleReason={lifestyleReason}
                  timelineWinner={timelineWinner}
                  timelineReason={timelineReason}
                  possessionWinner={possessionWinner}
                  possessionReason={possessionReason}
                  recommendationLine={recommendationLine}
                />
              </div>
            )}

            {/* Mobile: compact compare layout */}
            <div className="space-y-3 md:hidden">
              <div className="sticky top-14 z-20 -mx-4 border-y border-border/45 bg-background/95 px-4 py-2.5 backdrop-blur-md">
                <div className="scrollbar-hide flex gap-2 overflow-x-auto">
                  {compareList.map((p) => {
                    const cover = projectCoverUrl(p);
                    return (
                      <div
                        key={p.id}
                        className="relative flex w-[8.25rem] shrink-0 flex-col rounded-xl border border-border/55 bg-card p-2 shadow-sm"
                      >
                        <button
                          type="button"
                          onClick={() => removeFromCompare(p.id)}
                          className="absolute right-1 top-1 z-10 rounded-full bg-background/90 p-1 shadow-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                          aria-label={`Remove ${p.name} from compare`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                        {cover ? (
                          <img
                            src={cover}
                            alt={p.imageAlt || p.name}
                            className="mb-1.5 aspect-[5/4] w-full rounded-lg object-cover"
                          />
                        ) : (
                          <div
                            className="mb-1.5 flex aspect-[5/4] w-full items-center justify-center rounded-lg bg-muted/70 text-[9px] text-muted-foreground"
                            aria-hidden
                          >
                            No photo
                          </div>
                        )}
                        <Link
                          to={getProjectUrl(p)}
                          className="line-clamp-2 min-h-[2rem] text-center text-[10px] font-bold leading-tight text-foreground font-display"
                        >
                          {p.name}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                {compareFields.map(({ key, label }) => (
                  <div key={key} className="rounded-xl border border-border/55 bg-card px-3 py-2.5">
                    <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">{label}</p>
                    <div className={compareGridClass(n)}>
                      {compareList.map((p) => (
                        <div
                          key={p.id}
                          className="min-h-[2.25rem] rounded-lg bg-muted/35 px-1.5 py-1.5 text-center text-[10px] font-medium leading-snug text-foreground break-words"
                        >
                          {formatCell(p, key)}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="rounded-xl border border-border/55 bg-card px-3 py-2.5">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-primary">Amenities</p>
                  <div className={compareGridClass(n)}>
                    {compareList.map((p) => (
                      <div key={p.id} className="min-h-[2.25rem] rounded-lg bg-muted/35 p-1.5">
                        <div className="flex flex-wrap justify-center gap-1">
                          {(p.amenities || []).length ? (
                            (p.amenities || []).slice(0, 4).map((a) => (
                              <span
                                key={a}
                                className="rounded-full bg-muted px-1.5 py-0.5 text-[8px] text-foreground"
                              >
                                {a}
                              </span>
                            ))
                          ) : (
                            <span className="text-[10px] text-muted-foreground">—</span>
                          )}
                          {(p.amenities || []).length > 4 ? (
                            <span className="text-[8px] text-muted-foreground">+{(p.amenities || []).length - 4}</span>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className={cn("grid gap-2", n === 2 ? "grid-cols-2" : "grid-cols-3")}>
                {compareList.map((p) => (
                  <div key={p.id} className="rounded-xl border border-border/55 bg-card p-2.5">
                    <p className="mb-2 line-clamp-2 min-h-[2rem] text-center text-[10px] font-semibold leading-tight text-foreground">
                      {p.name}
                    </p>
                    <div className="space-y-1.5">
                      <Button
                        type="button"
                        className="h-9 w-full rounded-lg bg-primary px-2 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90 font-body"
                        onClick={() => setBookVisitProject(p)}
                      >
                        Book visit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 w-full rounded-lg px-2 text-[11px] font-semibold font-body"
                        onClick={() => void toggleShortlist(p.id)}
                      >
                        {isShortlisted(p.id) ? "Saved" : "Shortlist"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {compareList.length >= 2 ? (
                <GuidedCompareInsights
                  budgetWinner={budgetWinner}
                  budgetReason={budgetReason}
                  lifestyleWinner={lifestyleWinner}
                  lifestyleReason={lifestyleReason}
                  timelineWinner={timelineWinner}
                  timelineReason={timelineReason}
                  possessionWinner={possessionWinner}
                  possessionReason={possessionReason}
                  recommendationLine={recommendationLine}
                  collapsible
                />
              ) : null}
            </div>

            {/* md+: responsive comparison grid (no horizontal scroll) */}
            <div className="hidden md:block">
              <div className={cn("grid gap-4", n === 2 ? "grid-cols-2" : "grid-cols-3")}>
                {compareList.map((p) => {
                  const cover = projectCoverUrl(p);
                  return (
                    <div key={p.id} className="surface-flat relative rounded-2xl p-4">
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
                          className="mb-3 h-40 w-full rounded-xl object-cover object-center"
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
                          <div key={key} className="rounded-lg border border-border/50 bg-muted/30 px-3 py-2">
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
                            <p className="mt-1 text-sm text-foreground break-words">{formatCell(p, key)}</p>
                          </div>
                        ))}
                        <div className="rounded-lg border border-border/50 bg-muted/30 px-3 py-2">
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
      <CompareLoginGate open={compareLocked} loginRedirect="/compare" />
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
