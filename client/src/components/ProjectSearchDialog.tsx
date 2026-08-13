import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Loader2, MapPin, Search, X } from "lucide-react";
import { getProjects, type Project } from "@/services/projectService";
import { getProjectUrl } from "@/lib/projectUrl";
import { processImageSrc } from "@/lib/imageUtils";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dark text on light nav / light text on hero */
  overHero?: boolean;
};

function scoreMatch(project: Project, query: string): number {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const name = String(project.name || "").toLowerCase();
  const developer = String(project.developer || project.builder || "").toLowerCase();
  const location = String(project.location || "").toLowerCase();
  const area = String(project.area || "").toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);

  if (!tokens.every((t) => [name, developer, location, area].some((f) => f.includes(t)))) {
    return -1;
  }

  let score = 0;
  if (name.startsWith(q)) score += 100;
  else if (name.includes(q)) score += 60;
  if (developer.includes(q)) score += 30;
  if (area.includes(q) || location.includes(q)) score += 20;
  return score;
}

/**
 * Inline nav project search — selecting a result goes straight to the project detail page.
 */
export default function ProjectSearchDialog({ open, onOpenChange, overHero }: Props) {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onOpenChange(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open || projects.length) return;
    let cancelled = false;
    setLoading(true);
    void getProjects()
      .then((data) => {
        if (!cancelled) setProjects(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (!cancelled) setProjects([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, projects.length]);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return projects
      .map((p) => ({ project: p, score: scoreMatch(p, q) }))
      .filter((r) => r.score >= 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          String(a.project.name || "").localeCompare(String(b.project.name || "")),
      )
      .slice(0, 10)
      .map((r) => r.project);
  }, [projects, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const goToProject = (project: Project) => {
    onOpenChange(false);
    navigate(getProjectUrl(project));
  };

  if (!open) return null;

  return (
    <div ref={rootRef} className="relative">
      <form
        className={cn(
          "flex h-9 w-[min(100vw-6rem,18rem)] items-center gap-2 border px-2.5 sm:w-64 md:w-72",
          overHero ? "border-white/30 bg-white/10 text-white" : "border-luxury-border bg-white text-luxury-heading",
        )}
        onSubmit={(e) => {
          e.preventDefault();
          if (results[activeIndex]) goToProject(results[activeIndex]);
        }}
      >
        <Search className={cn("h-4 w-4 shrink-0", overHero ? "text-white/80" : "text-luxury-primary")} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActiveIndex((i) => Math.max(i - 1, 0));
            }
          }}
          placeholder="Search project…"
          className={cn(
            "w-full border-0 bg-transparent text-sm focus:outline-none",
            overHero ? "placeholder:text-white/55" : "placeholder:text-muted-foreground",
          )}
          autoComplete="off"
        />
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60" />
        ) : (
          <button
            type="button"
            aria-label="Close search"
            onClick={() => onOpenChange(false)}
            className="shrink-0 opacity-60 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {query.trim() ? (
        <div className="absolute right-0 top-[calc(100%+6px)] z-[80] w-[min(100vw-2rem,22rem)] overflow-hidden rounded-xl border border-border/70 bg-background shadow-lg">
          {loading && !projects.length ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matching projects</p>
          ) : (
            <ul className="max-h-[70vh] overflow-y-auto py-1">
              {results.map((project, index) => {
                const thumb = processImageSrc(project.image || project.images?.[0] || "") || "";
                const place = project.area || project.location || "";
                const developer = project.developer || project.builder || "";
                return (
                  <li key={String(project.id || project._id || project.slug || project.name)}>
                    <button
                      type="button"
                      onClick={() => goToProject(project)}
                      onMouseEnter={() => setActiveIndex(index)}
                      className={cn(
                        "flex w-full items-center gap-3 px-3 py-2.5 text-left transition",
                        index === activeIndex ? "bg-primary/10" : "hover:bg-muted/50",
                      )}
                    >
                      {thumb ? (
                        <img src={thumb} alt="" className="h-10 w-12 shrink-0 rounded object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded bg-muted">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{project.name}</p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                          {place ? (
                            <>
                              <MapPin className="h-3 w-3 shrink-0" />
                              <span className="truncate">{place}</span>
                            </>
                          ) : null}
                          {place && developer ? <span>·</span> : null}
                          {developer ? <span className="truncate">{developer}</span> : null}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
