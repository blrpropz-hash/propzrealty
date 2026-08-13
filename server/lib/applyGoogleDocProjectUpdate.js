/**
 * Shared helper for applying Google Doc write-ups to MongoDB projects.
 */
const Project = require('../models/Project');
const { importGoogleDocWriteup } = require('./parseGoogleDocWriteup');
const { formatMetaTitle } = require('./formatMetaTitle');
const { mergeProjectFaqsForImport } = require('./mergeProjectFaqs');

function fixSpacing(text) {
  return String(text || '')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&rsquo;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&times;/g, '×')
    .replace(/&hellip;/g, '…')
    .replace(/`/g, '')
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/\*{3,}/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/\bof([A-Z])/g, 'of $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/\bin([A-Z])/g, 'in $1')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanBody(text) {
  return fixSpacing(String(text || ''))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^\*+$/.test(line) && line !== '---')
    .join('\n\n');
}

function normalizeImportedFaqs(faqs) {
  return (faqs || []).map((row) => {
    let question = fixSpacing(row.question)
      .replace(/^(?:FAQ\s*)?\d+[.:]\s*/i, '')
      .replace(/^Q\s*\d+[.:]\s*/i, '')
      .replace(/^uestion\s*\d+[.:]\s*/i, '');
    if (question && !question.endsWith('?')) question = question.replace(/\.$/, '') + '?';
    return { question, answer: cleanBody(row.answer) };
  });
}

/**
 * @param {object} config
 * @param {string} config.lookupSlug
 * @param {string} config.newSlug
 * @param {string} config.docUrl
 * @param {string} config.urlArea - area segment for console URL (e.g. whitefield)
 * @param {string} config.bannerHeroTitle
 * @param {string} config.seoTitle
 * @param {string} config.seoDescription
 * @param {string[]} config.seoKeywords
 * @param {object} config.sections - about, unitConfiguration, amenities, location, developer, expertOpinion, faqIntro
 * @param {object[]} [config.addonFaqs]
 * @param {string} [config.developer]
 * @param {string} [config.description]
 */
async function applyGoogleDocProjectUpdate(config) {
  const {
    lookupSlug,
    newSlug,
    docUrl,
    urlArea = 'whitefield',
    bannerHeroTitle,
    seoTitle,
    seoDescription,
    seoKeywords,
    sections,
    addonFaqs = [],
    developer,
    description: descriptionOverride,
  } = config;

  const existing = await Project.findOne({
    $or: [{ slug: lookupSlug }, { slug: newSlug }, { previousSlugs: lookupSlug }],
  });
  if (!existing) {
    throw new Error(`Project not found: ${lookupSlug}`);
  }

  const slugTaken = await Project.findOne({ slug: newSlug, _id: { $ne: existing._id } });
  if (slugTaken) {
    throw new Error(`Slug already used: ${newSlug}`);
  }

  const imported = await importGoogleDocWriteup(docUrl);
  const { docId: _docId, slug: _slug, slugUrl: _slugUrl, faqs: importedFaqs, ...payload } = imported;

  const mergedAddonFaqs = [...normalizeImportedFaqs(importedFaqs), ...addonFaqs];
  const beforeFaqs = Array.isArray(existing.faqs) ? existing.faqs.length : 0;
  const oldSlug = String(existing.slug || lookupSlug).trim();
  const projectForFaqs = { ...existing.toObject() };
  const mergedFaqs = mergeProjectFaqsForImport(projectForFaqs, mergedAddonFaqs);

  const description =
    descriptionOverride ||
    cleanBody(payload.description) ||
    sections.about?.body?.split('\n\n')[0] ||
    '';

  payload.detailSections = {
    ...payload.detailSections,
    about: sections.about,
    unitConfiguration: sections.unitConfiguration,
    amenities: sections.amenities,
    location: sections.location,
    developer: sections.developer,
    faq: { intro: sections.faqIntro || `FAQs — ${existing.name}` },
    expertOpinion: sections.expertOpinion || { title: 'Expert Opinion', body: '' },
  };

  const addPrevious = new Set(
    [...(existing.previousSlugs || []), lookupSlug, oldSlug].filter(Boolean),
  );

  const devName = developer || existing.developer || existing.builder;

  await Project.updateOne(
    { _id: existing._id },
    {
      $set: {
        slug: newSlug,
        seoTitle: formatMetaTitle(seoTitle),
        seoDescription,
        seoKeywords,
        description,
        detailSections: payload.detailSections,
        heroTitle: bannerHeroTitle,
        publicDisplayName: bannerHeroTitle,
        faqs: mergedFaqs,
        developer: devName,
        builder: devName,
      },
      $addToSet: { previousSlugs: { $each: [...addPrevious] } },
    },
  );

  return {
    name: existing.name,
    oldSlug,
    newSlug,
    url: `/projects/${urlArea}/${newSlug}`,
    beforeFaqs,
    afterFaqs: mergedFaqs.length,
    seoKeywords: seoKeywords.length,
  };
}

module.exports = {
  fixSpacing,
  cleanBody,
  normalizeImportedFaqs,
  applyGoogleDocProjectUpdate,
};
