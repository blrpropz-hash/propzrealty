import { areaKeysEquivalent, getProjectEffectiveArea } from "@/lib/mapLocation";
import { resolveBangaloreArea } from "@/lib/luxuryTheme";
import type { BlogPost } from "@/services/blogService";
import type { Project } from "@/services/projectService";

const ACCENTS = [
  "from-primary/80 via-primary/55 to-amber-700/70",
  "from-primary/75 via-rose-900/50 to-primary/40",
  "from-amber-800/70 via-primary/60 to-emerald-900/40",
  "from-primary/70 via-slate-900/45 to-primary/35",
] as const;

export function blogCardAccent(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash = (hash + slug.charCodeAt(i) * (i + 1)) % ACCENTS.length;
  return ACCENTS[hash] ?? ACCENTS[0];
}

export function formatBlogDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function estimateReadMinutes(content?: string, excerpt?: string): number {
  const text = `${excerpt || ""} ${content || ""}`.replace(/[#*[\]()]/g, " ");
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3, Math.round(words / 200));
}

/** Infer locality for a blog post from linked project, URL, or title. */
export function inferBlogLocality(
  post: BlogPost,
  projectsBySlug?: Map<string, Project>,
): string {
  const slug = String(post.projectSlug || "").trim().toLowerCase();
  if (slug && projectsBySlug?.has(slug)) {
    const area = getProjectEffectiveArea(projectsBySlug.get(slug)!);
    if (area) {
      const resolved = resolveBangaloreArea(area);
      if (areaKeysEquivalent(area, resolved.name) || areaKeysEquivalent(area, resolved.slug)) {
        return resolved.name;
      }
      return area;
    }
  }

  const url = String(post.projectUrl || "");
  const pathMatch = url.match(/\/projects\/([^/?#]+)\//i);
  if (pathMatch?.[1]) {
    const segment = pathMatch[1];
    if (
      segment.split("-").length <= 4 ||
      /whitefield|sarjapur|hoskote|devanahalli|hebbal|kanakapura|electronic|north/i.test(segment)
    ) {
      return resolveBangaloreArea(segment).name;
    }
  }

  const haystack = `${post.title} ${post.slug} ${post.seoKeywords || ""}`.toLowerCase();
  if (/\bsarjapur\b/.test(haystack)) return "Sarjapur Road";
  if (/\bwhitefield\b|\bitpl\b|\bkadugodi\b/.test(haystack)) return "Whitefield";
  if (/\bnorth bangalore\b|\bhennur\b|\bthanisandra\b/.test(haystack)) return "North Bangalore";
  if (/\bhoskote\b|\bhosakote\b/.test(haystack)) return "Hoskote";
  if (/\bdevanahalli\b/.test(haystack)) return "Devanahalli";
  if (/\bkanakapura\b|\bkumbalgodu\b/.test(haystack)) return "Kanakapura Road";
  if (/\belectronic city\b|\be-city\b/.test(haystack)) return "Electronic City";

  return "Bengaluru";
}

export function groupBlogPostsByLocality(
  posts: BlogPost[],
  projectsBySlug?: Map<string, Project>,
): { area: string; posts: BlogPost[] }[] {
  const byArea = new Map<string, BlogPost[]>();

  for (const post of posts) {
    const area = inferBlogLocality(post, projectsBySlug) || "Bengaluru";
    const list = byArea.get(area) || [];
    list.push(post);
    byArea.set(area, list);
  }

  return [...byArea.entries()]
    .map(([area, list]) => ({
      area,
      posts: list.sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .filter((group) => group.posts.length > 0)
    .sort((a, b) => {
      if (a.area === "Bengaluru") return 1;
      if (b.area === "Bengaluru") return -1;
      return a.area.localeCompare(b.area);
    });
}

export function localitySlugId(area: string) {
  return area
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
