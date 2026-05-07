import { promises as fs } from "node:fs";
import path from "node:path";

const SITE_ORIGIN = "https://propzrealty.in";
const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, "dist");
const INDEX_HTML_PATH = path.join(DIST_DIR, "index.html");
const SEED_PROJECTS_PATH = path.resolve(ROOT, "../server/scripts/seedProjectsData.json");

const STATIC_ROUTE_SEO = [
  {
    route: "/",
    title: "Propz Realty | Buy Direct from Developers in Bengaluru",
    description:
      "Skip the middleman with Propz Realty, Bengaluru's direct developer-to-buyer platform. Discover verified premium properties straight from the source.",
  },
  {
    route: "/projects",
    title: "Projects in Bengaluru | Propz Realty Platform",
    description:
      "Browse apartments, villas, and plots across Bengaluru with detailed pricing, configurations, and possession timelines.",
  },
  {
    route: "/developers",
    title: "Builders & developers | Propz Realty",
    description: "Browse verified builders and explore their listed projects on Propz Realty.",
  },
  {
    route: "/about",
    title: "About Propz Realty | Developer-direct real estate in Bengaluru",
    description:
      "Discover premium apartments, villas, and plots from top developers across Bengaluru. Browse projects, request brochures, and book site visits.",
  },
  {
    route: "/why-propz",
    title: "Why Propz Realty | Zero brokerage, direct from developers",
    description:
      "Learn why homebuyers choose Propz Realty for direct developer listings, transparent pricing, and guided site visits in Bengaluru.",
  },
  {
    route: "/compare",
    title: "Compare Properties in Bengaluru | Propz Realty",
    description:
      "Compare projects side-by-side by price, area, status, and key amenities to shortlist the right property faster.",
  },
  {
    route: "/disclaimer",
    title: "Disclaimer | Propz Realty",
    description:
      "Read the Propz Realty disclaimer about listing information, pricing updates, third-party content, and user responsibilities.",
  },
  {
    route: "/privacy-policy",
    title: "Privacy Policy | Propz Realty",
    description:
      "Understand how Propz Realty collects, uses, and protects your data while you browse projects and submit property enquiries.",
  },
];

const slugify = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const upsertHeadTag = (html, matcher, tag) => {
  if (matcher.test(html)) return html.replace(matcher, tag);
  return html.replace("</head>", `  ${tag}\n</head>`);
};

const applySeoToHtml = (htmlTemplate, { title, description, canonicalUrl }) => {
  let html = htmlTemplate;
  html = upsertHeadTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}">`,
  );
  html = upsertHeadTag(
    html,
    /<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']twitter:url["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}">`,
  );
  return html;
};

const loadProjectSeoRoutes = async () => {
  try {
    const raw = await fs.readFile(SEED_PROJECTS_PATH, "utf8");
    const projects = JSON.parse(raw);
    if (!Array.isArray(projects)) return [];

    return projects
      .map((project) => {
        const slug = slugify(project?.slug || project?.name);
        if (!slug) return null;
        const areaSlug = slugify(project?.area);
        const route = areaSlug ? `/projects/${areaSlug}/${slug}` : `/projects/${slug}`;
        return {
          route,
          title:
            String(project?.seoTitle || "").trim()
            || `${String(project?.name || "Project").trim()}${areaSlug ? ` ${String(project?.area || "").trim()}` : ""} | Propz Realty`,
          description:
            String(project?.seoDescription || "").trim()
            || String(project?.description || "").trim()
            || `Explore ${String(project?.name || "this project").trim()} on Propz Realty.`,
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
};

const routeToOutputFile = (route) => {
  if (route === "/") return INDEX_HTML_PATH;
  const trimmed = route.replace(/^\/+|\/+$/g, "");
  return path.join(DIST_DIR, trimmed, "index.html");
};

const main = async () => {
  const template = await fs.readFile(INDEX_HTML_PATH, "utf8");
  const projectRoutes = await loadProjectSeoRoutes();
  const allRoutes = [...STATIC_ROUTE_SEO, ...projectRoutes];
  const seen = new Set();

  for (const item of allRoutes) {
    const route = String(item.route || "").trim();
    if (!route || seen.has(route)) continue;
    seen.add(route);

    const canonicalUrl = `${SITE_ORIGIN}${route === "/" ? "/" : route}`;
    const html = applySeoToHtml(template, {
      title: item.title,
      description: item.description,
      canonicalUrl,
    });
    const outputFile = routeToOutputFile(route);
    await fs.mkdir(path.dirname(outputFile), { recursive: true });
    await fs.writeFile(outputFile, html, "utf8");
  }

  console.log(`[prerender-routes] Generated ${seen.size} route HTML files.`);
};

main().catch((error) => {
  console.error("[prerender-routes] Failed:", error);
  process.exit(1);
});
