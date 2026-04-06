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
    ...(p.unitConfigs || []).flatMap((u) => [u.type, u.size, u.price]),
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
export function retrieveProjectsRag(question: string, projects: Project[], topK = 8): RagHit[] {
  const q = question.trim();
  if (!q) return [];

  const maxBudgetLakhs = extractMaxBudgetLakhs(q);
  const bhkTokens = extractBhkTokens(q);
  const lowQ = q.toLowerCase();
  const wantsRera = /\brera\b|registration/i.test(lowQ);

  const terms = tokenizeQuery(q);
  if (terms.length === 0) {
    // Fallback: raw substring search on concatenated docs
    const low = q.toLowerCase();
    return projects
      .filter((p) => buildDocument(p).includes(low.slice(0, Math.min(low.length, 40))))
      .map((project) => {
        let score = 0.5;
        score += budgetFitBonus(project, maxBudgetLakhs);
        if (bhkTokens.length > 0 && projectMentionsBhk(project, bhkTokens)) score += 0.5;
        score += reraBonus(project, wantsRera);
        return { project, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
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
    return { project, score };
  });

  let out = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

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
        return { project, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  return out;
}

/**
 * Generate a short, citation-style answer from retrieval results (template-based, no LLM).
 */
export function synthesizeRagAnswer(question: string, hits: RagHit[]): string {
  const q = question.trim();
  if (!q) {
    return "Ask about area, budget, BHK, or amenities — for example “2 BHK Whitefield under 2 crore”.";
  }

  if (hits.length === 0) {
    return "No projects matched that wording. Try adding an area name (e.g. Whitefield), a budget, or “3 BHK”. You can also use the filters on the Projects page.";
  }

  const maxBudgetLakhs = extractMaxBudgetLakhs(q);
  const bhkTokens = extractBhkTokens(q);
  const wantsRera = /\brera\b|registration/i.test(q.toLowerCase());

  const top = hits[0]!;
  const p = top.project;
  const lines = hits.slice(0, 4).map((h, i) => {
    const x = h.project;
    const loc = x.location || x.area || "Bengaluru";
    const price = x.priceRange || "Price on request";
    const type = x.type ? ` · ${x.type}` : "";
    const st = x.status ? ` · ${x.status}` : "";
    return `${i + 1}. ${x.name} — ${loc}${type}${st} · ${price}`;
  });

  const hints: string[] = [];
  if (maxBudgetLakhs !== undefined) {
    hints.push(`budget up to about ₹${maxBudgetLakhs >= 100 ? `${(maxBudgetLakhs / 100).toFixed(2).replace(/\.00$/, "")} Cr` : `${Math.round(maxBudgetLakhs)} L`}`);
  }
  if (bhkTokens.length > 0) {
    hints.push(`${bhkTokens.join(", ").toUpperCase()} configuration`);
  }
  if (wantsRera) {
    hints.push("RERA-listed projects where available");
  }

  const filterNote = hints.length > 0 ? ` (matched: ${hints.join("; ")})` : "";

  const why =
    hits.length > 1
      ? `Closest matches for your search${filterNote}. Top pick: ${p.name}.`
      : `Best match for your search${filterNote}: ${p.name}.`;

  return `${why}\n\n${lines.join("\n")}\n\nTap a project below to see full details, compare, or add to shortlist. Answers use live listing text — verify possession and pricing on the project page.`;
}

export function buildSearchParamsFromQuestion(question: string): string {
  const terms = tokenizeQuery(question).slice(0, 6);
  if (terms.length === 0) return "";
  return `search=${encodeURIComponent(terms.join(" "))}`;
}
