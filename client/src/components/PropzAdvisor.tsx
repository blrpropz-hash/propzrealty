import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, Loader2, Lock, LogIn, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { getProjects, type Project } from "@/services/projectService";
import { projects as staticProjects } from "@/data/projects";
import {
  buildSearchParamsFromQuestion,
  retrieveProjectsRag,
  synthesizeRagAnswer,
  type RagHit,
} from "@/lib/propertyRag";
import { apiClient } from "@/lib/apiClient";
import {
  clearAuthSession,
  getAuthChangeEventName,
  isSiteUserLoggedIn,
  trackUserActivity,
} from "@/services/authService";
import { cn } from "@/lib/utils";
import { getProjectUrl } from "@/lib/projectUrl";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

type Msg = { id: string; role: "user" | "assistant"; text: string; hits?: RagHit[] };
type AdvisorMode = "project" | "global";

const LOGGED_IN_WELCOME_GLOBAL =
  "You’re signed in — ask about Bengaluru listings in plain language. Say apartment, villa, or plot so we don’t mix categories. RERA numbers are copied from each listing (never guessed). Try: “3 BHK under ₹2 Cr in Whitefield”, “plots with RERA near Sarjapur”.";

function slugifyKey(value?: string | null) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** First path segment after `/projects/` (decoded). Empty if not a project detail path. */
function pathSegmentFromProjectDetailPath(pathname: string): string {
  const m = /^\/projects\/([^/]+)\/?$/.exec(pathname);
  return m?.[1] ? decodeURIComponent(m[1]) : "";
}

function findProjectInList(projects: Project[], pathSegment: string, pidFromQuery: string | null): Project | null {
  if (!projects.length) return null;
  const pid = (pidFromQuery || "").trim();
  const seg = (pathSegment || "").trim();

  if (pid) {
    const byPid = projects.find((p) => {
      const id = String(p.id || p._id || "");
      return id === pid;
    });
    if (byPid) return byPid;
  }

  if (seg) {
    const bySlugExact = projects.find((p) => p.slug && String(p.slug).toLowerCase() === seg.toLowerCase());
    if (bySlugExact) return bySlugExact;
    const bySlugKey = projects.find((p) => slugifyKey(p.slug) === slugifyKey(seg));
    if (bySlugKey) return bySlugKey;
    const byNameKey = projects.find((p) => slugifyKey(p.name) === slugifyKey(seg));
    if (byNameKey) return byNameKey;
    const byId = projects.find((p) => String(p.id || p._id || "") === seg);
    if (byId) return byId;
  }

  return null;
}

function getWelcomeMessage(project: Project | null): string {
  if (!project?.name) return LOGGED_IN_WELCOME_GLOBAL;
  return `You’re on ${project.name} — ask only about this listing. Replies use the project data on file (AI when the server is configured; otherwise a short factual summary). If something isn’t in the data, you’ll see “Information not available in the listing data.”`;
}

export default function PropzAdvisor() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [searchParams] = useSearchParams();

  const pathSegment = useMemo(() => pathSegmentFromProjectDetailPath(location.pathname), [location.pathname]);
  const pidFromQuery = searchParams.get("pid");
  const paramIdFromRoute = (pathSegment || params.id || "").trim();

  const [open, setOpen] = useState(false);
  /** `null` = verifying with API; only `true` after GET /auth/me succeeds (not just localStorage). */
  const [sessionOk, setSessionOk] = useState<boolean | null>(null);
  const loggedIn = sessionOk === true;
  const loginHref = `/login?redirect=${encodeURIComponent(`${location.pathname}${location.search || ""}`)}`;
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: "welcome",
      role: "assistant",
      text: LOGGED_IN_WELCOME_GLOBAL,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);
  const focusVerifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentProject = useMemo(
    () => findProjectInList(projects, paramIdFromRoute, pidFromQuery),
    [projects, paramIdFromRoute, pidFromQuery],
  );

  const advisorMode: AdvisorMode = currentProject ? "project" : "global";

  const verifySession = useCallback(async () => {
    if (!isSiteUserLoggedIn()) {
      setSessionOk(false);
      return;
    }
    try {
      const res = await apiClient.get<{ user?: { _id?: string } }>("/auth/me");
      setSessionOk(Boolean(res.data?.user?._id));
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 401) {
        clearAuthSession();
      }
      setSessionOk(false);
    }
  }, []);

  useEffect(() => {
    void verifySession();
    const scheduleVerify = () => {
      void verifySession();
    };
    const onFocus = () => {
      if (focusVerifyTimerRef.current) clearTimeout(focusVerifyTimerRef.current);
      focusVerifyTimerRef.current = setTimeout(() => {
        focusVerifyTimerRef.current = null;
        void verifySession();
      }, 400);
    };
    window.addEventListener(getAuthChangeEventName(), scheduleVerify);
    window.addEventListener("storage", scheduleVerify);
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener(getAuthChangeEventName(), scheduleVerify);
      window.removeEventListener("storage", scheduleVerify);
      window.removeEventListener("focus", onFocus);
      if (focusVerifyTimerRef.current) clearTimeout(focusVerifyTimerRef.current);
    };
  }, [verifySession]);

  useEffect(() => {
    if (sessionOk === false) {
      setOpen(false);
    }
  }, [sessionOk]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getProjects();
        if (!cancelled && data && data.length > 0) setProjects(data);
        else if (!cancelled) setProjects(staticProjects as Project[]);
      } catch {
        if (!cancelled) setProjects(staticProjects as Project[]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Reset thread when route or resolved project context changes (avoid mixing global / project chats). */
  useEffect(() => {
    if (sessionOk !== true) return;
    setMessages([{ id: "welcome", role: "assistant", text: getWelcomeMessage(currentProject) }]);
  }, [location.pathname, location.search, sessionOk, currentProject?.id]);

  useEffect(() => {
    if (open && loggedIn) {
      const projectId = String(currentProject?.id || currentProject?._id || "");
      void trackUserActivity({
        action: "advisor.open",
        entityType: "rag_advisor",
        metadata: {
          inventory: projects.length,
          projectId,
          mode: advisorMode,
        },
      });
    }
  }, [open, loggedIn, projects.length, advisorMode, currentProject?.id, currentProject?._id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const corpusReady = advisorMode === "project" ? Boolean(currentProject) : projects.length > 0;

  const runQuery = useCallback(
    async (q: string) => {
      if (!loggedIn) return;
      const trimmed = q.trim();
      if (!trimmed || !corpusReady) return;

      const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", text: trimmed };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setBusy(true);

      const projectId = String(currentProject?.id || currentProject?._id || "");

      try {
        if (advisorMode === "project" && currentProject) {
          const historyForApi = [...messages, userMsg]
            .filter((m) => m.id !== "welcome")
            .filter((m) => m.role === "user" || m.role === "assistant")
            .map((m) => ({ role: m.role, content: m.text }));

          let assistantText: string;
          try {
            const { data } = await apiClient.post<{ text: string }>("/advisor/project-chat", {
              project: currentProject,
              messages: historyForApi,
            });
            assistantText = (data.text || "").trim();
            if (!assistantText) throw new Error("empty");
          } catch {
            const hits = retrieveProjectsRag(trimmed, [currentProject], 8);
            assistantText = synthesizeRagAnswer(trimmed, hits);
          }

          setMessages((prev) => [
            ...prev,
            { id: `a-${Date.now()}`, role: "assistant", text: assistantText },
          ]);

          void trackUserActivity({
            action: "advisor.query",
            entityType: "rag_advisor",
            details: trimmed.slice(0, 120),
            metadata: {
              query: trimmed.slice(0, 500),
              projectId,
              mode: "project" as const,
            },
          });
        } else {
          await new Promise((r) => setTimeout(r, 0));
          const hits = retrieveProjectsRag(trimmed, projects, 8);
          const text = synthesizeRagAnswer(trimmed, hits);
          setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", text, hits }]);

          void trackUserActivity({
            action: "advisor.query",
            entityType: "rag_advisor",
            details: trimmed.slice(0, 120),
            metadata: {
              query: trimmed.slice(0, 500),
              projectId: projectId || "",
              mode: "global" as const,
              hitCount: hits.length,
              topId: hits[0]?.project.id,
            },
          });
        }
      } finally {
        setBusy(false);
      }
    },
    [advisorMode, corpusReady, currentProject, loggedIn, messages, projects],
  );

  const goToListings = useCallback(
    (q: string) => {
      const qs = buildSearchParamsFromQuestion(q);
      navigate(qs ? `/projects?${qs}` : "/projects");
      setOpen(false);
    },
    [navigate],
  );

  const suggested = useMemo(() => {
    if (currentProject) {
      return [
        "What is the price range?",
        "When is possession?",
        "What is the RERA registration status?",
        "What amenities are offered?",
      ];
    }
    return [
      "Ready 3 BHK under ₹2 Cr in East Bangalore",
      "New launch villas with clubhouse",
      "Plots with RERA near Sarjapur",
    ];
  }, [currentProject]);

  const dialogTitle = useMemo(() => {
    if (!loggedIn) return currentProject ? `Ask about ${currentProject.name} (locked)` : "Search projects (locked)";
    return currentProject ? `Ask about ${currentProject.name}` : "Search projects";
  }, [loggedIn, currentProject]);

  const dialogSubtitle = useMemo(() => {
    if (!loggedIn) {
      return currentProject
        ? `Log in to ask questions about ${currentProject.name} using listing data.`
        : "Log in to unlock project assistant search.";
    }
    return currentProject
      ? "AI answers from this listing’s data only (server-powered). No other projects. No links or off-site suggestions in replies."
      : "Natural-language search over live listings — budget, BHK, area, RERA, and more.";
  }, [loggedIn, currentProject]);

  const inputPlaceholder = currentProject
    ? "Ask about this project’s price, possession, RERA, amenities…"
    : "Ask about location, budget, BHK, possession…";

  const launcherAria = loggedIn
    ? currentProject
      ? `Open assistant for ${currentProject.name}`
      : "Open Propz Realty search assistant"
    : "Open Propz Realty assistant (locked)";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] right-4 z-[45] flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-[0_8px_32px_-4px_hsl(var(--primary)/0.45)] transition-all duration-300 hover:scale-105 hover:shadow-lg active:scale-95 md:bottom-8 md:right-8 md:h-16 md:w-16"
        aria-label={launcherAria}
      >
        <MessageCircle className="h-7 w-7 md:h-8 md:w-8" strokeWidth={1.75} />
        {!loggedIn ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-background bg-muted text-[10px] text-foreground shadow-sm">
            <Lock className="h-2.5 w-2.5" aria-hidden />
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-end p-0 md:items-center md:p-6">
          <button
            type="button"
            className="absolute inset-0 bg-[hsl(222_22%_8%/0.55)] backdrop-blur-[2px]"
            aria-label="Close"
            onClick={() => setOpen(false)}
          />
          <div
            className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-white/15 bg-[hsl(222_18%_10%/0.92)] shadow-2xl backdrop-blur-2xl md:max-h-[85vh] md:rounded-3xl"
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.28em] text-primary-foreground/70">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Propz Realty
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-white md:text-2xl">{dialogTitle}</h2>
                <p className="mt-1 text-xs leading-relaxed text-white/55">{dialogSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {loggedIn ? (
              <ScrollArea className="min-h-[240px] flex-1 px-4 py-3 md:min-h-[320px]">
                <div className="space-y-4 pr-2">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        "rounded-2xl px-4 py-3 text-sm leading-relaxed",
                        m.role === "user"
                          ? "ml-8 border border-white/10 bg-white/10 text-white"
                          : "mr-4 border border-white/5 bg-white/[0.04] text-white/90",
                      )}
                    >
                      <p className="whitespace-pre-wrap font-body">{m.text}</p>
                      {m.hits && m.hits.length > 0 && advisorMode === "global" ? (
                        <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                          {m.hits.slice(0, 4).map((h) => (
                            <button
                              key={h.project.id}
                              type="button"
                              onClick={() => {
                                navigate(getProjectUrl(h.project));
                                setOpen(false);
                              }}
                              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-xs text-white/90 transition-colors hover:bg-white/10"
                            >
                              <span className="line-clamp-1 font-medium">{h.project.name}</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ))}
                  {busy ? (
                    <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {advisorMode === "project" ? "Thinking…" : "Looking up listings…"}
                    </div>
                  ) : null}
                  <div ref={endRef} />
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-1 flex-col justify-center gap-5 px-5 py-8 md:py-10">
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20">
                    <Lock className="h-6 w-6 text-primary" strokeWidth={1.75} />
                  </div>
                  <p className="font-display text-lg font-semibold text-white">Please log in to continue</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    Sign in to use the Propz Realty assistant for smart project matches by budget, area, and BHK.
                  </p>
                  <Button asChild className="mt-5 w-full rounded-xl" size="lg">
                    <Link to={loginHref} onClick={() => setOpen(false)}>
                      <LogIn className="mr-2 h-4 w-4" />
                      Log in
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            {loggedIn ? (
              <div className="border-t border-white/10 bg-black/20 px-4 py-3">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/40">Try asking</p>
                <div className="mb-3 flex flex-wrap gap-2">
                  {suggested.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void runQuery(s)}
                      className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] text-white/80 transition-colors hover:bg-white/10"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void runQuery(input);
                      }
                    }}
                    placeholder={inputPlaceholder}
                    className="min-h-11 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-primary/50"
                    disabled={busy || !corpusReady}
                  />
                  <Button
                    type="button"
                    size="icon"
                    className="h-11 w-11 shrink-0 rounded-xl"
                    disabled={busy || !input.trim() || !corpusReady}
                    onClick={() => void runQuery(input)}
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="rounded-full bg-white/10 text-xs text-white hover:bg-white/20"
                    onClick={() => {
                      const lastUser = [...messages].reverse().find((m) => m.role === "user");
                      goToListings(lastUser?.text || input);
                    }}
                  >
                    Open results in Projects
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full text-xs text-white/60 hover:bg-white/10 hover:text-white"
                    onClick={() =>
                      setMessages([{ id: "welcome", role: "assistant", text: getWelcomeMessage(currentProject) }])
                    }
                  >
                    Clear thread
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
