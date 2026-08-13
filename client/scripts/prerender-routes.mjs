import { promises as fs } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd());

async function resolveSiteOrigin() {
  try {
    const envText = await fs.readFile(path.join(ROOT, ".env.production"), "utf8");
    const match = envText.match(/^VITE_SITE_ORIGIN=(.+)$/m);
    if (match?.[1]) return match[1].trim().replace(/\/+$/, "");
  } catch {
    /* optional */
  }
  return (process.env.SITE_URL || process.env.VITE_SITE_ORIGIN || "https://propzrealty.in").replace(
    /\/+$/,
    "",
  );
}
const DIST_DIR = path.join(ROOT, "dist");
const INDEX_HTML_PATH = path.join(DIST_DIR, "index.html");
const SEED_PROJECTS_PATH = path.resolve(ROOT, "../server/scripts/seedProjectsData.json");
const SEO_LISTINGS_PATH = path.join(ROOT, "src/data/seo-listings.json");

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
    route: "/blog",
    title: "Blog | Property Guides & Reviews | Propz Realty",
    description:
      "Guides, reviews, and buyer tips for Bengaluru apartments and villas from Propz Realty.",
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
  {
    route: "/sitemap",
    title: "Sitemap | Browse Homes by Locality | Propz Realty",
    description:
      "Explore Propz Realty sitemap — apartments, villas, and BHK categories across Bengaluru localities.",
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

const META_TITLE_SUFFIX = "| Propz Realty";
const META_TITLE_SUFFIX_RE = /\|\s*Propz\s+Realty\s*$/i;

const formatMetaTitle = (title = "") => {
  const trimmed = String(title).trim();
  if (!trimmed) return META_TITLE_SUFFIX.replace(/^\|\s*/, "").trim();
  if (META_TITLE_SUFFIX_RE.test(trimmed)) return trimmed;
  return `${trimmed} ${META_TITLE_SUFFIX}`;
};

const upsertHeadTag = (html, matcher, tag) => {
  if (matcher.test(html)) return html.replace(matcher, tag);
  return html.replace("</head>", `  ${tag}\n</head>`);
};

const applySeoToHtml = (htmlTemplate, { title, description, canonicalUrl }) => {
  const formattedTitle = formatMetaTitle(title);
  let html = htmlTemplate;
  html = upsertHeadTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(formattedTitle)}</title>`);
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
    `<meta property="og:title" content="${escapeHtml(formattedTitle)}">`,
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
    `<meta name="twitter:title" content="${escapeHtml(formattedTitle)}">`,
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
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']robots["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">`,
  );
  html = upsertHeadTag(
    html,
    /<meta\s+name=["']googlebot["']\s+content=["'][^"']*["']\s*\/?>/i,
    `<meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">`,
  );
  return html;
};

const injectHeadPreload = (html, href) => {
  if (!href) return html;
  const tag = `<link rel="preload" as="image" href="${escapeHtml(href)}" fetchpriority="high" />`;
  if (/<link\s+rel=["']preload["'][^>]*as=["']image["']/i.test(html)) {
    return html.replace(/<link\s+rel=["']preload["'][^>]*as=["']image["'][^>]*\/?>/i, tag);
  }
  return html.replace("</head>", `  ${tag}\n</head>`);
};

/** Static home hero for instant LCP before React hydrates. */
const injectHomeHeroFallback = (html) => {
  const fallback = `<div id="root">
  <section aria-label="Propz Realty home" style="position:relative;min-height:min(72vh,560px);background:#0f172a;overflow:hidden">
    <picture>
      <source media="(min-width:768px)" srcset="/hero/hero-bg-1280.webp" type="image/webp" />
      <source media="(min-width:768px)" srcset="/hero/hero-bg-1280.jpg" />
      <source srcset="/hero/hero-bg-960.webp" type="image/webp" />
      <img src="/hero/hero-bg-960.jpg" alt="Bengaluru skyline" width="1280" height="720" fetchpriority="high" decoding="async" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center" />
    </picture>
    <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,6,23,0.9),rgba(15,23,42,0.72))"></div>
    <div style="position:relative;max-width:72rem;margin:0 auto;padding:3.5rem 1rem 4rem;color:#fff;font-family:system-ui,-apple-system,sans-serif">
      <p style="font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;opacity:0.8">Bengaluru · Verified Listings</p>
      <h1 style="font-size:clamp(2rem,5vw,3.5rem);font-weight:700;margin:1rem 0;line-height:1.08;max-width:18ch">Find the Right Home in Bengaluru</h1>
      <p style="margin:0;max-width:36rem;line-height:1.6;opacity:0.85;font-size:1.05rem">Discover verified apartments, villas, and plots from trusted developers with transparent pricing and guided site visits.</p>
    </div>
  </section>
</div>`;
  return html.replace(/<div id="root">[\s\S]*?<\/div>\s*<\/div>/i, fallback);
};

const toAbsoluteImageUrl = (path, siteOrigin) => {
  const raw = String(path || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("/uploads")) return `https://api.propzrealty.in${raw}`;
  if (raw.startsWith("/")) return `${siteOrigin}${raw}`;
  return `${siteOrigin}/static/projects/${raw}`;
};

/** Visible HTML inside #root so SEO URLs are not a blank shell before (or without) JS. */
const injectSeoListingJsonLd = (html, { h1, description, canonicalUrl }) => {
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${canonicalUrl.split("/").slice(0, 3).join("/")}/` },
      { "@type": "ListItem", position: 2, name: "Projects", item: `${canonicalUrl.split("/").slice(0, 3).join("/")}/projects` },
      { "@type": "ListItem", position: 3, name: h1, item: canonicalUrl },
    ],
  };
  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: h1,
    description,
    url: canonicalUrl,
    isPartOf: { "@type": "WebSite", name: "Propz Realty", url: `${canonicalUrl.split("/").slice(0, 3).join("/")}/` },
  };
  const script = `<script type="application/ld+json">${JSON.stringify([breadcrumb, collection]).replace(/</g, "\\u003c")}</script>`;
  return html.replace("</head>", `  ${script}\n</head>`);
};

const injectRootFallback = (html, { h1, intro, browseHref }) => {
  const fallback = `<div id="root">
  <div class="seo-prerender-fallback" style="max-width:72rem;margin:0 auto;padding:5.5rem 1rem 2rem;font-family:system-ui,-apple-system,sans-serif;color:#0f172a">
    <p style="font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#b45309">Propz Realty · Bengaluru</p>
    <h1 style="font-size:clamp(1.75rem,4vw,2.25rem);font-weight:700;margin:0.5rem 0 1rem;line-height:1.2">${escapeHtml(h1)}</h1>
    <p style="font-size:1.05rem;line-height:1.65;color:#475569;max-width:42rem">${escapeHtml(intro)}</p>
    <p style="margin-top:1.5rem">
      <a href="${escapeHtml(browseHref)}" style="display:inline-block;padding:0.65rem 1.1rem;border-radius:0.75rem;background:#0f172a;color:#fff;font-weight:600;text-decoration:none">View projects</a>
      <a href="/projects" style="display:inline-block;margin-left:0.75rem;padding:0.65rem 1.1rem;border-radius:0.75rem;border:1px solid #cbd5e1;color:#0f172a;font-weight:600;text-decoration:none">All projects</a>
    </p>
  </div>
</div>`;
  return html.replace(/<div id="root"><\/div>/i, fallback);
};

const loadSeoListingRoutes = async () => {
  try {
    const raw = await fs.readFile(SEO_LISTINGS_PATH, "utf8");
    const listings = JSON.parse(raw);
    if (!Array.isArray(listings)) return [];
    return listings
      .map((entry) => {
        const slug = String(entry.slug || "").replace(/^\/+/, "");
        if (!slug) return null;
        return {
          route: `/${slug}`,
          title: String(entry.title || "").trim(),
          description: String(entry.description || "").trim(),
          h1: String(entry.h1 || entry.title || "").trim(),
          intro: String(entry.intro || entry.description || "").trim(),
          prerenderBody: true,
        };
      })
      .filter((item) => item && item.route.length > 1 && item.title && item.description);
  } catch {
    return [];
  }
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
        const image = String(project?.image || project?.gallery?.[0] || "").trim();
        return {
          route,
          title:
            String(project?.seoTitle || "").trim()
            || `${String(project?.name || "Project").trim()}${areaSlug ? ` ${String(project?.area || "").trim()}` : ""} | Propz Realty`,
          description:
            String(project?.seoDescription || "").trim()
            || String(project?.description || "").trim()
            || `Explore ${String(project?.name || "this project").trim()} on Propz Realty.`,
          heroImage: image,
          heroName: String(project?.name || "Project").trim(),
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
  const SITE_ORIGIN = await resolveSiteOrigin();
  const template = await fs.readFile(INDEX_HTML_PATH, "utf8");
  const projectRoutes = await loadProjectSeoRoutes();
  const seoListingRoutes = await loadSeoListingRoutes();
  const allRoutes = [...STATIC_ROUTE_SEO, ...seoListingRoutes, ...projectRoutes];
  const seen = new Set();

  for (const item of allRoutes) {
    const route = String(item.route || "").trim();
    if (!route || seen.has(route)) continue;
    seen.add(route);

    const canonicalUrl = `${SITE_ORIGIN}${route === "/" ? "/" : route}`;
    let html = applySeoToHtml(template, {
      title: item.title,
      description: item.description,
      canonicalUrl,
    });
    if (route === "/") {
      html = injectHomeHeroFallback(html);
    } else if (item.prerenderBody && item.h1) {
      html = injectRootFallback(html, {
        h1: item.h1,
        intro: item.intro || item.description,
        browseHref: route,
      });
      html = injectSeoListingJsonLd(html, {
        h1: item.h1,
        description: item.description,
        canonicalUrl,
      });
    } else if (item.heroImage) {
      const heroUrl = toAbsoluteImageUrl(item.heroImage, SITE_ORIGIN);
      if (heroUrl) html = injectHeadPreload(html, heroUrl);
    }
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
