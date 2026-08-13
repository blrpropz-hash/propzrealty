/**
 * Resolve a project into an ordered list of content blocks for public/admin render.
 * - mode === 'blocks' → use stored blocks
 * - mode === 'legacy' → synthesize from detailSections + current defaults (no visual change)
 */

const { makeId } = require('./contentBlockSchema');
const { normalizePageLayout, normalizeMasterPlan, isMasterPlanVisible } = require('./pageLayout');
const { isCmsBlocksProjectsEnabled } = require('./featureFlags');

const sectionCopy = (detailSections, key) => {
  const s = detailSections && detailSections[key] ? detailSections[key] : {};
  return {
    title: String(s.title || '').trim(),
    lead: String(s.lead || '').trim(),
    intro: String(s.intro || '').trim(),
    body: String(s.body || '').trim(),
  };
};

const displayName = (project) => {
  const name = String(project?.name || '').trim();
  return name || 'Project';
};

/**
 * Synthesize legacy layout blocks from existing project fields.
 * Mirrors current ProjectDetail section order and default copy.
 * @param {object} project
 */
const synthesizeLegacyBlocks = (project) => {
  const name = displayName(project);
  const ds = project.detailSections || {};
  const about = sectionCopy(ds, 'about');
  const units = sectionCopy(ds, 'unitConfiguration');
  const amenities = sectionCopy(ds, 'amenities');
  const location = sectionCopy(ds, 'location');
  const faq = sectionCopy(ds, 'faq');
  const developer = sectionCopy(ds, 'developer');
  const expert = sectionCopy(ds, 'expertOpinion');
  const similar = sectionCopy(ds, 'similarProjects');
  const videos = sectionCopy(ds, 'videos');
  const virtualTour = sectionCopy(ds, 'virtualTour');
  const gallery = sectionCopy(ds, 'gallery');
  const mp = normalizeMasterPlan(project.masterPlan);

  /** @type {object[]} */
  const blocks = [];
  let order = 0;
  const push = (partial) => {
    blocks.push({
      id: makeId(),
      enabled: true,
      order: order++,
      version: 1,
      headingLevel: 'h2',
      bodyFormat: 'markdown',
      props: {},
      ...partial,
    });
  };

  push({
    type: 'hero',
    headingLevel: 'h1',
    title: String(project.heroTitle || project.publicDisplayName || name).trim() || name,
    subtitle: [project.sizes, project.area || project.location].filter(Boolean).join(' · '),
    props: {
      status: project.status || '',
      priceRange: project.priceRange || project.price || '',
    },
  });

  push({
    type: 'offerBar',
    title: `${project.status || 'New'} offer on ${name}`,
    props: {},
  });

  push({
    type: 'navTabs',
    title: 'Page navigation',
    props: {
      items: [
        { id: 'overview', label: 'Overview', targetSectionId: 'hero' },
        { id: 'pricing', label: 'Pricing', targetSectionId: 'floorPlans' },
        { id: 'about', label: 'About', targetSectionId: 'about' },
        { id: 'amenities', label: 'Amenities', targetSectionId: 'amenities' },
        { id: 'location', label: 'Location', targetSectionId: 'location' },
      ],
    },
  });

  push({
    type: 'highlights',
    eyebrow: '',
    title: 'Quick project highlights',
    subtitle: 'Key facts buyers check first',
    headingLevel: 'h2',
    props: { source: 'highlightItems' },
  });

  push({
    type: 'floorPlans',
    eyebrow: '',
    title: units.title || 'Pricing & Unit Plans',
    subtitle: units.lead || 'Review configurations and pick the layout that fits your family.',
    body: units.body || '',
    headingLevel: 'h2',
    props: { guestLoginMessage: units.intro || '' },
  });

  if (isMasterPlanVisible(mp)) {
    push({
      type: 'masterPlan',
      eyebrow: '',
      title: mp.title || 'Master Plan',
      subtitle: '',
      body: mp.description || '',
      headingLevel: 'h2',
      props: { source: 'masterPlan' },
    });
  }

  push({
    type: 'about',
    eyebrow: '',
    title: about.title || `About ${name}`,
    subtitle: about.lead || '',
    body: about.body || project.description || '',
    headingLevel: 'h2',
    props: {},
  });

  push({
    type: 'whyChoose',
    eyebrow: '',
    title: `Why buyers choose ${name}`,
    subtitle: 'Reasons families and investors shortlist this project',
    headingLevel: 'h2',
    props: { source: 'auto' },
  });

  if ((project.gallery || []).length || project.image) {
    push({
      type: 'gallery',
      eyebrow: '',
      title: gallery.title || 'Gallery',
      subtitle: gallery.lead || 'Project visuals',
      headingLevel: 'h2',
      props: { source: 'gallery' },
    });
  }

  push({
    type: 'amenities',
    eyebrow: '',
    title: amenities.title || 'Amenities and lifestyle',
    subtitle: amenities.lead || '',
    body: amenities.body || '',
    headingLevel: 'h2',
    props: { source: 'amenities' },
  });

  push({
    type: 'location',
    eyebrow: '',
    title: location.title || 'Location and Neighbourhood',
    subtitle: location.lead || '',
    body: location.body || '',
    headingLevel: 'h2',
    props: { source: 'location' },
  });

  if (project.youtubeUrl || project.instagramReelUrl) {
    push({
      type: 'video',
      eyebrow: '',
      title: videos.title || 'Project videos',
      subtitle: videos.lead || '',
      headingLevel: 'h2',
      props: { source: 'videos' },
    });
  }

  if (project.virtualTour) {
    push({
      type: 'video',
      id: makeId(),
      eyebrow: '',
      title: virtualTour.title || '360° virtual tour',
      subtitle: virtualTour.lead || '',
      headingLevel: 'h2',
      props: { source: 'virtualTour' },
    });
  }

  if (project.developer || project.builder) {
    push({
      type: 'developer',
      eyebrow: '',
      title: developer.title || `About ${project.developer || project.builder}`,
      body: developer.body || '',
      headingLevel: 'h2',
      props: {},
    });
  }

  push({
    type: 'expertOpinion',
    eyebrow: '',
    title: expert.title || 'Expert opinion',
    body: expert.body || '',
    headingLevel: 'h2',
    props: {},
  });

  push({
    type: 'faq',
    eyebrow: '',
    title: faq.title || `FAQs about ${name}`,
    subtitle: faq.intro || faq.lead || '',
    headingLevel: 'h2',
    props: { source: 'faqs' },
  });

  push({
    type: 'similarProjects',
    eyebrow: '',
    title: similar.title || 'Similar Projects',
    subtitle: similar.lead || '',
    headingLevel: 'h2',
    props: {},
  });

  return blocks;
};

/**
 * @param {object} project — lean or mongoose doc
 */
const resolveProjectPage = (project) => {
  const raw = project && typeof project.toObject === 'function' ? project.toObject() : project || {};
  const layout = normalizePageLayout(raw.pageLayout);
  const masterPlan = normalizeMasterPlan(raw.masterPlan);
  const blocksEnabled = isCmsBlocksProjectsEnabled();
  const blocks =
    blocksEnabled && layout.mode === 'blocks' && layout.blocks.length
      ? layout.blocks.filter((b) => b.enabled !== false)
      : synthesizeLegacyBlocks({ ...raw, masterPlan });

  const nav =
    layout.nav && layout.nav.length
      ? layout.nav.filter((n) => n.enabled !== false)
      : [
          { id: 'overview', label: 'Overview', targetSectionId: 'hero', enabled: true, order: 0 },
          { id: 'pricing', label: 'Pricing', targetSectionId: 'floorPlans', enabled: true, order: 1 },
          { id: 'about', label: 'About', targetSectionId: 'about', enabled: true, order: 2 },
          { id: 'amenities', label: 'Amenities', targetSectionId: 'amenities', enabled: true, order: 3 },
          { id: 'location', label: 'Location', targetSectionId: 'location', enabled: true, order: 4 },
        ];

  return {
    mode: blocksEnabled ? layout.mode : 'legacy',
    blocks,
    nav,
    seo: layout.seo || {},
    masterPlan,
    masterPlanVisible: isMasterPlanVisible(masterPlan),
  };
};

module.exports = {
  synthesizeLegacyBlocks,
  resolveProjectPage,
};
