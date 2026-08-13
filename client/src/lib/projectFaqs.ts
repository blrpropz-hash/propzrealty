import type { Project } from "@/services/projectService";

export type ProjectFaqItem = { key: string; question: string; answer: string };

export type ProjectFaqInput = { question: string; answer: string };

function faqKey(index: number, question: string) {
  return `faq-${index}-${question.slice(0, 24).replace(/\W+/g, "-")}`;
}

/** Stable keys for default project FAQs (used for accordion state & in-page links). */
export const DEFAULT_PROJECT_FAQ_KEYS = [
  "price",
  "config",
  "possession",
  "rera",
  "developer",
  "location",
  "site-visit",
  "compare",
] as const;

export type DefaultProjectFaqKey = (typeof DEFAULT_PROJECT_FAQ_KEYS)[number];

/** Guess FAQ topic from question text when admins use custom copy. */
export function inferProjectFaqTopic(question: string): DefaultProjectFaqKey | "amenities" | "gallery" | null {
  const q = question.toLowerCase();
  if (/configur|unit type|bhk|floor plan|layout/.test(q)) return "config";
  if (/where is|located|location|connectivity|map/.test(q)) return "location";
  if (/price|cost|starting|sq\.?\s*ft|per sq/.test(q)) return "price";
  if (/possession|handover|ready to move|completion/.test(q)) return "possession";
  if (/rera/.test(q)) return "rera";
  if (/developer|builder/.test(q)) return "developer";
  if (/site visit|book.*visit|schedule.*visit/.test(q)) return "site-visit";
  if (/compare|shortlist/.test(q)) return "compare";
  if (/amenit|facilit/.test(q)) return "amenities";
  if (/gallery|photo|image|render/.test(q)) return "gallery";
  return null;
}

export function resolveProjectFaqTopic(faq: ProjectFaqItem): DefaultProjectFaqKey | "amenities" | "gallery" | null {
  if ((DEFAULT_PROJECT_FAQ_KEYS as readonly string[]).includes(faq.key)) {
    return faq.key as DefaultProjectFaqKey;
  }
  return inferProjectFaqTopic(faq.question);
}

/** Default FAQs when admin has not added custom copy (SEO-friendly templates). */
export function getDefaultProjectFaqs(project: Project): ProjectFaqItem[] {
  const area = project.area || project.location || "Bengaluru";
  const developer = project.developer || project.builder || "the developer";
  const possession = project.possession || "as per the builder schedule";
  const rera = project.rera || "shared on request during your site visit";
  const configs = project.sizes || "multiple configurations";
  const price = project.priceRange || "market-linked pricing";
  const status = project.status || "available";

  const rows: Array<{ key: DefaultProjectFaqKey; question: string; answer: string }> = [
    {
      key: "price",
      question: `What is the starting price of ${project.name}?`,
      answer: `${project.name} starts from ${price}. Unit-wise pricing depends on configuration, floor, and facing — share your preference on WhatsApp or during a site visit for exact quotes.`,
    },
    {
      key: "config",
      question: `Which unit configurations are available at ${project.name}?`,
      answer: `This project offers ${configs}. See the floor plans section for layouts and sizes.`,
    },
    {
      key: "possession",
      question: `When is possession expected for ${project.name}?`,
      answer: `Indicative possession is ${possession}. Status is "${status}" — confirm the handover timeline with Propz during your site visit.`,
    },
    {
      key: "rera",
      question: `Is ${project.name} RERA registered?`,
      answer: `RERA reference: ${rera}. Propz Realty helps you verify registration and key compliance documents before you book.`,
    },
    {
      key: "developer",
      question: `Who is the developer of ${project.name}?`,
      answer: `${project.name} is developed by ${developer}. Propz connects you with authorised sales channels for transparent pricing and site visits.`,
    },
    {
      key: "location",
      question: `Where is ${project.name} located?`,
      answer: `${project.name} is in ${project.location || area}. See the location section for a map and nearby highlights.`,
    },
    {
      key: "site-visit",
      question: `How do I arrange a site visit for ${project.name}?`,
      answer: `Connect with a Propz Realty Property Advisor via Talk to Advisor or WhatsApp. After understanding your requirements, we curate a personal match and coordinate guided visits only for shortlisted homes.`,
    },
    {
      key: "compare",
      question: `Can Propz help me evaluate ${project.name} against other options in ${area}?`,
      answer: `Yes. Share your budget, commute, and lifestyle needs with an advisor. You receive a personalized recommendation page — not a public self-serve compare tool.`,
    },
  ];

  return rows;
}

export function normalizeFaqInputs(faqs: ProjectFaqInput[] | undefined): ProjectFaqInput[] {
  if (!Array.isArray(faqs)) return [];
  return faqs
    .map((f) => ({
      question: String(f?.question || "").trim(),
      answer: String(f?.answer || "").trim(),
    }))
    .filter((f) => f.question && f.answer)
    .slice(0, 20);
}

/**
 * Google Doc import: keep existing FAQs, add any missing standard 8, then doc add-ons (deduped).
 */
export function mergeProjectFaqsForImport(
  project: Pick<
    Project,
    | "name"
    | "area"
    | "location"
    | "developer"
    | "builder"
    | "possession"
    | "rera"
    | "sizes"
    | "priceRange"
    | "pricePerSqft"
    | "status"
    | "faqs"
  >,
  importedFaqs: ProjectFaqInput[] | undefined,
): ProjectFaqInput[] {
  const seen = new Set<string>();
  const merged: ProjectFaqInput[] = [];

  const pushUnique = (row: ProjectFaqInput | undefined | null) => {
    const question = String(row?.question || "").trim();
    const answer = String(row?.answer || "").trim();
    if (!question || !answer || answer === "****") return;
    const key = question.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push({ question, answer });
  };

  for (const row of normalizeFaqInputs(project.faqs)) pushUnique(row);

  for (const row of getDefaultProjectFaqs(project as Project)) {
    pushUnique({ question: row.question, answer: row.answer });
  }

  for (const row of importedFaqs || []) pushUnique(row);

  return merged.slice(0, 20);
}

/** Admin FAQs override defaults when at least one valid Q&A exists. */
export function resolveProjectFaqs(project: Project): ProjectFaqItem[] {
  const custom = normalizeFaqInputs(project.faqs);
  if (custom.length > 0) {
    return custom.map((row, i) => ({
      key: faqKey(i, row.question),
      question: row.question,
      answer: row.answer,
    }));
  }
  return getDefaultProjectFaqs(project);
}

export const DEFAULT_HOME_FAQS: ProjectFaqInput[] = [
  {
    question: "How does Propz help me choose between projects?",
    answer:
      "Talk to a Property Advisor about your budget, commute, schools, and lifestyle. You receive a secure, personalized recommendation page curated for your family.",
  },
  {
    question: "Do you support ready-to-move and new-launch projects?",
    answer:
      "Yes, both. Our advisors help you explore ready inventory and early-stage launches across Bengaluru's premium corridors.",
  },
  {
    question: "How do site visits work?",
    answer:
      "After your personal match, Propz coordinates guided site visits only for shortlisted properties — with expert assistance at every step.",
  },
  {
    question: "Is Propz Realty a developer or a broker?",
    answer:
      "Propz is a buyer-side advisory. We help you shortlist verified projects from established developers and guide you through visits and decisions — we are not the builder.",
  },
  {
    question: "Which areas of Bengaluru do you cover?",
    answer:
      "We focus on premium corridors such as Whitefield, Sarjapur Road, North Bangalore, Hebbal, Devanahalli, and other high-demand micro-markets.",
  },
  {
    question: "Are project details and prices verified?",
    answer:
      "We publish inventory with RERA context, configurations, and pricing as shared by developers or official sources, and we flag what to reconfirm on site.",
  },
  {
    question: "Can I get help with home loans and documentation?",
    answer:
      "Yes. Our advisors can connect you with preferred lending partners and walk you through typical paperwork for booking and registration.",
  },
  {
    question: "Do I need to create an account to explore projects?",
    answer:
      "You can browse freely. Sign-in syncs your saved properties and unlocks floor-plan reveals on some projects.",
  },
  {
    question: "How is a Propz shortlist different from browsing portals?",
    answer:
      "We curate by budget, commute, possession timeline, and lifestyle fit — fewer noise listings, more decision-ready options with guided next steps.",
  },
  {
    question: "How do I talk to a Propz advisor?",
    answer:
      "Use Meet Expert, Custom Property Search, or WhatsApp from the floating bar. Share your budget and preferred areas and we’ll respond with a curated match.",
  },
];
