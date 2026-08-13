/**
 * Apply an ImportReport onto a project's detailSections with a fill-empty-only
 * policy by default — never clobber existing admin-authored content unless the
 * caller explicitly opts into { overwrite: true }.
 */

const FIELD_TO_DETAIL_SECTION = {
  about: 'about',
  amenities: 'amenities',
  location: 'location',
  faq: 'faq',
  floorPlans: 'unitConfiguration',
  developer: 'developer',
  expertOpinion: 'expertOpinion',
  gallery: 'gallery',
  video: 'videos',
  whyChoose: 'whyChoose',
};

const isEmptySection = (section) => {
  if (!section || typeof section !== 'object') return true;
  return (
    !String(section.title || '').trim() &&
    !String(section.body || '').trim() &&
    !String(section.lead || '').trim()
  );
};

const isEmptyString = (value) => !String(value || '').trim();

/**
 * @param {{ detailSections?: object, masterPlan?: object, heroTitle?: string, description?: string }} project
 * @param {{ fields: Record<string, {value: object, confidence: number, source: string}> }} report
 * @param {{ overwrite?: boolean, fieldAllowlist?: string[] }} [options]
 * @returns {{ detailSections: object, masterPlan?: object, heroTitle?: string, description?: string, changedFields: string[] }}
 */
const applyProjectImport = (project, report, options = {}) => {
  const { overwrite = false, fieldAllowlist } = options;
  const allow = Array.isArray(fieldAllowlist) && fieldAllowlist.length ? new Set(fieldAllowlist) : null;

  const detailSections = { ...(project?.detailSections || {}) };
  const changedFields = [];
  let masterPlan = project?.masterPlan ? { ...project.masterPlan } : undefined;
  let heroTitle = project?.heroTitle;
  let description = project?.description;

  for (const [fieldId, entry] of Object.entries(report?.fields || {})) {
    if (allow && !allow.has(fieldId)) continue;
    const value = entry?.value || {};

    if (fieldId === 'masterPlan') {
      const existing = masterPlan || { enabled: false, title: '', description: '', images: [], pdfUrl: '' };
      const empty =
        !existing.enabled &&
        isEmptyString(existing.title) &&
        isEmptyString(existing.description) &&
        !(existing.images || []).length;
      if (!overwrite && !empty) continue;
      masterPlan = {
        ...existing,
        enabled: true,
        title: value.title || existing.title || 'Master Plan',
        description: value.body || existing.description || '',
      };
      changedFields.push('masterPlan');
      continue;
    }

    if (fieldId === 'seo' || fieldId === 'heroTitle') {
      if (value.title && (overwrite || isEmptyString(heroTitle))) {
        heroTitle = value.title;
        changedFields.push('heroTitle');
      }
      if (value.body && (overwrite || isEmptyString(description))) {
        description = value.body;
        changedFields.push('description');
      }
      continue;
    }

    const sectionKey = FIELD_TO_DETAIL_SECTION[fieldId];
    if (!sectionKey) continue;

    const existing = detailSections[sectionKey];
    if (!overwrite && !isEmptySection(existing)) continue;

    const next = { ...(existing || {}) };
    if (value.title) next.title = value.title;
    if (value.body) next.body = value.body;
    if (value.lead) next.lead = value.lead;
    detailSections[sectionKey] = next;
    changedFields.push(sectionKey);
  }

  return {
    detailSections,
    ...(masterPlan ? { masterPlan } : {}),
    ...(heroTitle !== undefined ? { heroTitle } : {}),
    ...(description !== undefined ? { description } : {}),
    changedFields: [...new Set(changedFields)],
  };
};

module.exports = {
  FIELD_TO_DETAIL_SECTION,
  applyProjectImport,
};
