import type { Project } from "@/services/projectService";
import { parsePriceRange } from "@/lib/filterProjects";

/** Lightweight lexical RAG: BM25-style retrieval over project “documents”, then templated answers. No network calls. */

const STOP = new Set([
  "the", "a", "an", "and", "or", "in", "on", "at", "to", "for", "of", "is", "are", "with", "near", "me", "my", "i",
  "looking", "want", "need", "find", "show", "list", "best", "some", "any", "under", "below", "above",
]);

const SYNONYMS: Record<string, string[]> = {
  flat: ["apartment", "apartments"],
  bhk: [],
  villa: ["villas"],
  apartment: ["flat", "flats"],
  plot: ["plots", "land"],
  whitefield: ["white field"],
  sarjapur: ["sarjapur road"],
  hebbal: ["hebbal"],
  yelahanka: ["yelahanka"],
  devanahalli: ["devanahalli", "airport road"],
  electronic: ["electronic city", "e city"],
  kanakapura: ["kanakapura road"],
  hsr: ["hsr layout", "hsr"],
  koramangala: ["koramangala"],
  indiranagar: ["indiranagar"],
  bellandur: ["bellandur", "bellandur lake"],
  marathahalli: ["marathahalli"],
  hoodi: ["hoodi"],
  krpuram: ["kr puram", "k r puram"],
  ready: ["ready to move", "rtm"],
  launch: ["new launch"],
  investment: ["invest", "roi"],
  family: ["kids", "school"],
  east: ["east bangalore"],
  north: ["north bangalore"],
  south: ["south bangalore"],
  bengaluru: ["bangalore", "bengaluru"],
};

function normalizeToken(t: string): string {
  return t
    .toLowerCase()
    .replace(/₹/g, "")
    .replace(/[^a-z0-9.]/g, "");
}

export function tokenizeQuery(q: string): string[] {
  const raw = q
    .toLowerCase()
    .replace(/[₹,]/g, " ")
    .split(/[\s/|,.;:()[\]{}]+/)
    .map(normalizeToken)
    .filter((t) => t.length > 1 && !STOP.has(t));

  const expanded: string[] = [];
  for (const t of raw) {
    expanded.push(t);
    const syns = SYNONYMS[t];
    if (syns) expanded.push(...syns.map(normalizeToken).filter(Boolean));
  }
  return [...new Set(expanded)];
}

function buildDocument(p: Project): string {
  const parts = [
    p.name,
    p.slug || "",
    p.developer || p.builder || "",
    p.location,
    p.area,
    p.type,
    p.status,
    p.priceRange,
    p.pricePerSqft,
    p.sizes,
    p.possession,
    p.rera || "",
    p.description || "",
    p.seoTitle || "",
    p.seoDescription || "",
    ...(p.seoKeywords || []),
    ...(p.amenities || []),
    ...(p.unitConfigs || []).flatMap((u) => [u.type, u.size, u.price, u.superBuiltUp, u.carpetArea]),
    ...(p.faqs || []).flatMap((f) => [f.question, f.answer]),
    ...(p.highlightItems || []).flatMap((h) => [h.label, h.value]),
    ...(p.detailSections
      ? Object.values(p.detailSections).flatMap((s) => [s?.title, s?.lead, s?.intro, s?.body])
      : []),
  ];
  return parts.filter(Boolean).join(" \n ").toLowerCase();
}

/** Max budget in lakhs from phrases like "under 2 cr", "below 1.5 crore", "under 80 lakh". */
export function extractMaxBudgetLakhs(question: string): number | undefined {
  const s = question.toLowerCase().replace(/,/g, " ").replace(/₹/g, " ");
  const underCr = /\b(?:under|below|less than|upto|up to|max|within)\s+(\d+(?:\.\d+)?)\s*(cr|crore)\b/i.exec(s);
  if (underCr) return parseFloat(underCr[1]) * 100;
  const underLakh = /\b(?:under|below|less than|upto|up to|max)\s+(\d+(?:\.\d+)?)\s*(lakh|lakhs|lac|l)\b/i.exec(s);
  if (underLakh) return parseFloat(underLakh[1]);
  return undefined;
}

/** e.g. 2, 2.5, 3 from "2 BHK", "2.5bhk" */
export function extractBhkTokens(question: string): string[] {
  const out = new Set<string>();
  const re = /\b([1-5](?:\.\d)?)\s*bhk\b/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(question)) !== null) {
    out.add(m[1].toLowerCase());
  }
  return [...out];
}

function projectMentionsBhk(project: Project, tokens: string[]): boolean {
  if (tokens.length === 0) return false;
  const hay = `${project.sizes || ""} ${(project.unitConfigs || []).map((u) => u.type).join(" ")}`.toLowerCase();
  return tokens.some((t) => {
    const esc = t.replace(/\./g, "\\.");
    return new RegExp(`\\b${esc}\\s*bhk\\b`, "i").test(hay);
  });
}

function budgetFitBonus(project: Project, maxLakhs: number | undefined): number {
  if (maxLakhs === undefined || !Number.isFinite(maxLakhs)) return 0;
  const [pMin, pMax] = parsePriceRange(project.priceRange);
  if (!Number.isFinite(pMin) || pMin < 0) return 0;
  if (pMin > maxLakhs) return 0;
  const hasUpper = Number.isFinite(pMax);
  if (hasUpper && pMax <= maxLakhs) return 0.55;
  // Band starts within budget (incl. "X Cr onwards" where pMax is Infinity)
  return 0.35;
}

function reraBonus(project: Project, queryWantsRera: boolean): number {
  if (!queryWantsRera) return 0;
  const r = (project.rera || "").trim();
  return r.length > 5 ? 0.45 : 0;
}

/** Penalise listings with no RERA when the user explicitly asks for RERA. */
function reraMissingPenalty(project: Project, queryWantsRera: boolean): number {
  if (!queryWantsRera) return 0;
  const r = (project.rera || "").trim();
  return r.length > 5 ? 0 : 0.85;
}

export type ListingKind = "apartment" | "villa" | "plot" | "other";

/** Normalise API `type` so we can match user intent (apartment vs plot vs villa). */
export function normalizeListingKind(project: Project): ListingKind {
  const t = String(project.type || "")
    .toLowerCase()
    .trim();
  if (!t) return "other";
  // Avoid matching "land" inside "residential" — use whole-word checks only.
  if (/\bplots?\b|\bparcel\b|\bland\s+parcel\b/i.test(t)) return "plot";
  if (/\bvillas?\b/i.test(t)) return "villa";
  if (/\bapartments?\b|\bflats?\b|residential\s+tower/i.test(t)) return "apartment";
  return "other";
}

/**
 * When the user names a property category, only surface matching listings (stricter than BM25 alone).
 */
export function inferListingKindsFromQuery(q: string): Set<ListingKind> | null {
  const low = q.toLowerCase();
  const set = new Set<ListingKind>();
  if (/\bplots?\b|residential\s+plots?|land\s+parcel/i.test(low)) set.add("plot");
  if (/\bapartments?\b|\bflats?\b/i.test(low)) set.add("apartment");
  if (/\bvillas?\b/i.test(low)) set.add("villa");
  if (set.size === 0) return null;
  return set;
}

function projectMatchesListingKinds(project: Project, kinds: Set<ListingKind>): boolean {
  const k = normalizeListingKind(project);
  if (k === "other") return kinds.has("other");
  return kinds.has(k);
}

function termFreq(doc: string, term: string): number {
  if (!term || !doc) return 0;
  let c = 0;
  let i = 0;
  while (i < doc.length) {
    const j = doc.indexOf(term, i);
    if (j === -1) break;
    c++;
    i = j + Math.max(term.length, 1);
  }
  return c;
}

/** Simplified BM25 (k1=1.2, b=0.75) */
function bm25Score(docs: string[], queryTerms: string[], docIndex: number, avgLen: number, df: Map<string, number>, N: number): number {
  const doc = docs[docIndex];
  const len = doc.length + 1;
  const k1 = 1.2;
  const b = 0.75;
  let score = 0;

  for (const term of queryTerms) {
    const n = df.get(term) || 0;
    if (n === 0) continue;
    const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
    const f = termFreq(doc, term);
    if (f === 0) continue;
    const denom = f + k1 * (1 - b + b * (len / avgLen));
    score += (idf * f * (k1 + 1)) / denom;
  }

  // Boost title / name matches
  const name = (docs[docIndex].split("\n")[0] || "").slice(0, 120);
  for (const term of queryTerms) {
    if (term.length > 2 && name.includes(term)) score += 0.35;
  }

  return score;
}

export type RagHit = {
  project: Project;
  score: number;
};

/**
 * Retrieve top-K projects for a natural-language question using lexical BM25 over full listing text.
 */
function applyListingKindFilter(hits: RagHit[], intentKinds: Set<ListingKind> | null): RagHit[] {
  if (!intentKinds || intentKinds.size === 0) return hits;
  return hits.filter((h) => projectMatchesListingKinds(h.project, intentKinds));
}

export function retrieveProjectsRag(question: string, projects: Project[], topK = 8): RagHit[] {
  const q = question.trim();
  if (!q) return [];

  const maxBudgetLakhs = extractMaxBudgetLakhs(q);
  const bhkTokens = extractBhkTokens(q);
  const lowQ = q.toLowerCase();
  const wantsRera = /\brera\b|registration|prma\b|pr\/rera/i.test(lowQ);
  const intentKinds = inferListingKindsFromQuery(q);

  const terms = tokenizeQuery(q);
  if (terms.length === 0) {
    // Fallback: raw substring search on concatenated docs
    const low = q.toLowerCase();
    let fallback = projects
      .filter((p) => buildDocument(p).includes(low.slice(0, Math.min(low.length, 40))))
      .map((project) => {
        let score = 0.5;
        score += budgetFitBonus(project, maxBudgetLakhs);
        if (bhkTokens.length > 0 && projectMentionsBhk(project, bhkTokens)) score += 0.5;
        score += reraBonus(project, wantsRera);
        score -= reraMissingPenalty(project, wantsRera);
        return { project, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK * 2);
    fallback = applyListingKindFilter(fallback, intentKinds).slice(0, topK);
    return fallback;
  }

  const docs = projects.map(buildDocument);
  const N = docs.length;
  const avgLen = docs.reduce((s, d) => s + d.length, 0) / Math.max(N, 1) || 1;

  const df = new Map<string, number>();
  for (const term of terms) {
    let c = 0;
    for (const d of docs) {
      if (termFreq(d, term) > 0) c++;
    }
    df.set(term, c);
  }

  const scored: RagHit[] = projects.map((project, i) => {
    let score = bm25Score(docs, terms, i, avgLen, df, N);
    score += budgetFitBonus(project, maxBudgetLakhs);
    if (bhkTokens.length > 0 && projectMentionsBhk(project, bhkTokens)) {
      score += 0.5;
    }
    score += reraBonus(project, wantsRera);
    score -= reraMissingPenalty(project, wantsRera);
    return { project, score };
  });

  let out = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK * 2);

  out = applyListingKindFilter(out, intentKinds).slice(0, topK);

  if (out.length === 0 && terms.length > 0) {
    const low = question.trim().toLowerCase();
    const needle = low.slice(0, Math.min(80, low.length));
    out = projects
      .filter((p) => buildDocument(p).includes(needle))
      .map((project) => {
        let score = 0.15;
        score += budgetFitBonus(project, maxBudgetLakhs);
        if (bhkTokens.length > 0 && projectMentionsBhk(project, bhkTokens)) score += 0.5;
        score += reraBonus(project, wantsRera);
        score -= reraMissingPenalty(project, wantsRera);
        return { project, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK * 2);
    out = applyListingKindFilter(out, intentKinds).slice(0, topK);
  }

  return out;
}

function formatReraDisplay(project: Project): string {
  const r = String(project.rera || "").trim();
  if (r.length > 3) return r;
  return "";
}

function buildProjectFactLines(project: Project): string[] {
  const kind = normalizeListingKind(project);
  const typeLabel = project.type?.trim() || (kind === "other" ? "Not specified" : kind.charAt(0).toUpperCase() + kind.slice(1));
  const lines: string[] = [];
  lines.push(`Property type: ${typeLabel} — this reply uses only this listing’s fields (no mixing with other projects).`);
  lines.push(`Location: ${project.location || project.area || "—"}`);
  if (project.developer?.trim() || project.builder?.trim()) {
    lines.push(`Developer: ${(project.developer || project.builder || "").trim()}`);
  }
  lines.push(`Price: ${project.priceRange?.trim() || "Not listed on Propz Realty"}`);
  lines.push(`Possession: ${project.possession?.trim() || "—"}`);
  lines.push(`Status: ${project.status?.trim() || "—"}`);
  const rera = formatReraDisplay(project);
  lines.push(
    rera
      ? `RERA (exactly as stored on Propz Realty): ${rera}`
      : "RERA: not on file in Propz Realty — confirm on the Karnataka RERA public portal or with the developer.",
  );
  if (project.sizes?.trim()) lines.push(`Configuration / sizes: ${project.sizes.trim()}`);
  return lines;
}

function detectQuestionFocus(q: string): { rera: boolean; price: boolean; possession: boolean; amenities: boolean } {
  const low = q.toLowerCase();
  return {
    rera: /\brera\b|registration|prma\b|pr\/rera|rera\s*(no|number|id)/i.test(low),
    price: /\bprice|budget|cost|how much|₹|cr\b|crore|lakh|pricing/i.test(low),
    possession: /\bpossess|handover|completion|ready to move|move[\s-]?in|occupancy/i.test(low),
    amenities: /\bameniti|facilities|clubhouse|gym|pool|features\b/i.test(low),
  };
}

function formatAmenitiesPreview(project: Project): string {
  const a = project.amenities || [];
  if (!a.length) return "Amenities: not listed on Propz Realty for this project.";
  const sample = a.slice(0, 12).join(", ");
  return `Amenities (from listing): ${sample}${a.length > 12 ? " …" : ""}`;
}

/**
 * Generate a short, citation-style answer from retrieval results (template-based, no LLM).
 * Answers are grounded in each project’s fields — no invented RERA numbers.
 */
export function synthesizeRagAnswer(question: string, hits: RagHit[]): string {
  const q = question.trim();
  if (!q) {
    return "Ask about area, budget, BHK, property type (apartment / villa / plot), or RERA — for example “2 BHK Whitefield under 2 crore” or “plots with RERA in Sarjapur”.";
  }

  if (hits.length === 0) {
    return "No projects matched that wording. Try naming an area, budget, BHK, or a property type (apartment, villa, or plot). If you asked for only one type, there may be no matching listings — use the Projects page filters to double-check.";
  }

  const maxBudgetLakhs = extractMaxBudgetLakhs(q);
  const bhkTokens = extractBhkTokens(q);
  const low = q.toLowerCase();
  const wantsRera = /\brera\b|registration|prma\b|pr\/rera|rera\s*(no|number|id)/i.test(low);
  const focus = detectQuestionFocus(q);
  const intentKinds = inferListingKindsFromQuery(q);

  const top = hits[0]!;
  const p = top.project;

  /** Single listing in the corpus — answer from that document only (project page assistant). */
  if (hits.length === 1) {
    const reraText = formatReraDisplay(p);
    const kind = normalizeListingKind(p);
    const kindLabel = kind === "plot" ? "Plot" : kind === "villa" ? "Villa" : kind === "apartment" ? "Apartment" : "Listing";
    const onlyRera =
      focus.rera && !focus.price && !focus.possession && !focus.amenities;

    if (onlyRera || (wantsRera && !focus.price && !focus.possession && !focus.amenities)) {
      if (reraText) {
        return `${p.name} — ${kindLabel} (${p.type || "type not specified"})\n\nRERA registration (exactly as stored on Propz Realty, not guessed):\n${reraText}\n\nVerify on the official Karnataka RERA website before you decide.`;
      }
      return `${p.name} — we do not have a RERA registration number on file for this listing in Propz Realty. Check the developer’s documents or the Karnataka RERA portal with the project name.`;
    }

    if (focus.price && !focus.possession && !focus.amenities && !focus.rera) {
      return `${p.name} (${p.type || kindLabel})\n\nPrice on Propz Realty: ${p.priceRange?.trim() || "Not listed — see the project page or ask the developer."}\n\nPricing can change; confirm on the project page.`;
    }

    if (focus.possession && !focus.rera && !focus.price && !focus.amenities) {
      return `${p.name} (${p.type || kindLabel})\n\nPossession / timeline on Propz Realty: ${p.possession?.trim() || "Not listed"}\nStatus: ${p.status?.trim() || "—"}`;
    }

    if (focus.amenities && !focus.rera && !focus.price && !focus.possession) {
      return `${p.name} (${p.type || kindLabel})\n\n${formatAmenitiesPreview(p)}`;
    }

    const factBlock = buildProjectFactLines(p).join("\n");
    const hint =
      maxBudgetLakhs !== undefined
        ? `\n\n(Your message mentioned a budget cap — that applies when browsing all projects; this answer is only for ${p.name}.)`
        : "";
    const bhkNote =
      bhkTokens.length > 0
        ? `\n\nYou asked about ${bhkTokens.join("/").toUpperCase()} BHK — compare with “Configuration / sizes” above and the project page.`
        : "";
    return `Here’s what Propz Realty has on file for ${p.name}:\n\n${factBlock}${bhkNote}${hint}`;
  }

  /** Catalogue search: several projects — show type + exact RERA per row when relevant. */
  const lines = hits.slice(0, 4).map((h, i) => {
    const x = h.project;
    const loc = x.location || x.area || "Bengaluru";
    const price = x.priceRange || "Price on request";
    const kind = normalizeListingKind(x);
    const typeStr = x.type?.trim() || kind;
    const st = x.status ? ` · ${x.status}` : "";
    const rera = formatReraDisplay(x);
    const reraBit = wantsRera || focus.rera ? ` · RERA: ${rera || "not on Propz Realty"}` : "";
    return `${i + 1}. ${x.name} — ${typeStr} · ${loc}${st} · ${price}${reraBit}`;
  });

  const hints: string[] = [];
  if (maxBudgetLakhs !== undefined) {
    hints.push(
      `budget up to about ₹${maxBudgetLakhs >= 100 ? `${(maxBudgetLakhs / 100).toFixed(2).replace(/\.00$/, "")} Cr` : `${Math.round(maxBudgetLakhs)} L`}`,
    );
  }
  if (bhkTokens.length > 0) {
    hints.push(`${bhkTokens.join(", ").toUpperCase()} configuration`);
  }
  if (intentKinds && intentKinds.size > 0) {
    hints.push(`types: ${[...intentKinds].join(", ")}`);
  }
  if (wantsRera) {
    hints.push("RERA numbers are copied from each listing — where missing, we say so");
  }

  const filterNote = hints.length > 0 ? ` (${hints.join("; ")})` : "";

  const why =
    hits.length > 1
      ? `Closest matches for your search${filterNote}. Top result: ${p.name}.`
      : `Best match for your search${filterNote}: ${p.name}.`;

  return `${why}\n\n${lines.join("\n")}\n\nEach line shows the listing’s own property type and RERA text from Propz Realty — we don’t blend apartments with plots. Tap a project below for full detail; confirm legal and price on the project page.`;
}

export function buildSearchParamsFromQuestion(question: string): string {
  const terms = tokenizeQuery(question).slice(0, 6);
  if (terms.length === 0) return "";
  return `search=${encodeURIComponent(terms.join(" "))}`;
}

/** Single-project Q&A — always scoped to one listing (project detail assistant). */
export function answerProjectQuestion(question: string, project: Project): string {
  const hits = retrieveProjectsRag(question, [project], 8);
  const resolved = hits.length > 0 ? hits : [{ project, score: 1 }];
  return synthesizeRagAnswer(question, resolved);
}
