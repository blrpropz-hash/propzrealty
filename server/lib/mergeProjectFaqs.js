/**
 * Google Doc import FAQs: keep existing rows, add any missing standard 8, then doc add-ons.
 */

function buildDefaultProjectFaqs(project) {
  const area = project.area || project.location || 'Bengaluru';
  const developer = project.developer || project.builder || 'the developer';
  const possession = project.possession || 'as per the builder schedule';
  const rera = project.rera || 'shared on request during your site visit';
  const configs = project.sizes || 'multiple configurations';
  const price = project.priceRange || 'market-linked pricing';
  const status = project.status || 'available';
  const name = project.name || 'this project';

  return [
    {
      question: `What is the starting price of ${name}?`,
      answer: `${name} is listed from ${price}${project.pricePerSqft ? ` (${project.pricePerSqft})` : ''}. Final unit pricing depends on configuration, floor, facing, and current builder offers.`,
    },
    {
      question: `Which unit configurations are available at ${name}?`,
      answer: `This project offers ${configs}. See the unit configuration section for sizes, indicative pricing, and floor plan access.`,
    },
    {
      question: `When is possession expected for ${name}?`,
      answer: `Indicative possession is ${possession}. Status is "${status}" — confirm the handover timeline with Propz during your site visit.`,
    },
    {
      question: `Is ${name} RERA registered?`,
      answer: `RERA reference: ${rera}. Propz Realty helps you verify registration and key compliance documents before you book.`,
    },
    {
      question: `Who is the developer of ${name}?`,
      answer: `${name} is developed by ${developer}. Propz works directly with verified builders for transparent pricing and site visits.`,
    },
    {
      question: `Where is ${name} located?`,
      answer: `${name} is in ${project.location || area}. Check the location section for connectivity, landmarks, and neighbourhood highlights.`,
    },
    {
      question: `How do I book a site visit for ${name}?`,
      answer: `Use the Book Site Visit button on this page or call Propz Realty. We coordinate guided visits with the builder sales team.`,
    },
    {
      question: `Can I compare ${name} with other projects in ${area}?`,
      answer: `Yes. Shortlist this project, add similar options, and use Compare on Propz to review price, configuration, and possession.`,
    },
  ];
}

function normalizeFaqRow(row) {
  const question = String(row?.question || '').trim();
  const answer = String(row?.answer || '').trim();
  if (!question || !answer || answer === '****') return null;
  return { question, answer };
}

function mergeProjectFaqsForImport(project, importedFaqs) {
  const seen = new Set();
  const merged = [];

  const pushUnique = (row) => {
    const normalized = normalizeFaqRow(row);
    if (!normalized) return;
    const key = normalized.question.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    merged.push(normalized);
  };

  for (const row of project.faqs || []) pushUnique(row);

  for (const row of buildDefaultProjectFaqs(project)) pushUnique(row);

  for (const row of importedFaqs || []) pushUnique(row);

  return merged.slice(0, 20);
}

module.exports = {
  buildDefaultProjectFaqs,
  mergeProjectFaqsForImport,
};
