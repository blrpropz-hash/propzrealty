#!/usr/bin/env node
/**
 * CMS smoke/regression check — loads every enterprise CMS module and asserts the
 * critical exports exist and behave sanely. No DB connection required.
 * Run: cd server && node scripts/cmsRegressionCheck.js
 */

const assert = require('assert');

const failures = [];
const checks = [];

/** Register a check; body may be sync or async. Checks run sequentially in main(). */
const check = (label, fn) => {
  checks.push({ label, fn });
};

check('contentBlockSchema exports', () => {
  const { normalizeContentBlocks, countH1Blocks, makeId, BLOCK_TYPES } = require('../lib/cms/contentBlockSchema');
  assert.strictEqual(typeof normalizeContentBlocks, 'function');
  assert.strictEqual(typeof countH1Blocks, 'function');
  assert.strictEqual(typeof makeId, 'function');
  assert.ok(BLOCK_TYPES instanceof Set && BLOCK_TYPES.has('hero'));
  const blocks = normalizeContentBlocks([{ type: 'hero', headingLevel: 'h1' }]);
  assert.strictEqual(blocks.length, 1);
  assert.strictEqual(countH1Blocks(blocks), 1);
});

check('pageLayout.normalizePageLayout', () => {
  const { normalizePageLayout, normalizeMasterPlan, isMasterPlanVisible } = require('../lib/cms/pageLayout');
  const layout = normalizePageLayout({ mode: 'blocks', blocks: [{ type: 'about', title: 'About' }] });
  assert.strictEqual(layout.mode, 'blocks');
  assert.strictEqual(layout.blocks.length, 1);
  const legacy = normalizePageLayout(undefined);
  assert.strictEqual(legacy.mode, 'legacy');
  assert.strictEqual(typeof normalizeMasterPlan, 'function');
  assert.strictEqual(typeof isMasterPlanVisible, 'function');
});

check('resolveProjectPage.synthesizeLegacyBlocks', () => {
  const { synthesizeLegacyBlocks, resolveProjectPage } = require('../lib/cms/resolveProjectPage');
  assert.strictEqual(typeof synthesizeLegacyBlocks, 'function');
  const blocks = synthesizeLegacyBlocks({ name: 'Test Project', detailSections: {} });
  assert.ok(Array.isArray(blocks) && blocks.length > 0);
  const resolved = resolveProjectPage({ name: 'Test Project' });
  assert.strictEqual(resolved.mode, 'legacy');
  assert.ok(Array.isArray(resolved.blocks) && resolved.blocks.length > 0);
});

check('featureFlags default to enabled', () => {
  const { isCmsBlocksProjectsEnabled, isCmsBlocksPagesEnabled } = require('../lib/cms/featureFlags');
  delete process.env.CMS_BLOCKS_PROJECTS;
  delete process.env.CMS_BLOCKS_PAGES;
  assert.strictEqual(isCmsBlocksProjectsEnabled(), true);
  assert.strictEqual(isCmsBlocksPagesEnabled(), true);
  process.env.CMS_BLOCKS_PROJECTS = 'false';
  assert.strictEqual(isCmsBlocksProjectsEnabled(), false);
  delete process.env.CMS_BLOCKS_PROJECTS;
});

check('importSynonyms maps project + blog headings', () => {
  const { matchProjectField, matchBlogField, PROJECT_FIELD_SYNONYMS, BLOG_FIELD_SYNONYMS } = require('../lib/cms/importSynonyms');
  assert.ok(PROJECT_FIELD_SYNONYMS && Object.keys(PROJECT_FIELD_SYNONYMS).length > 5);
  assert.ok(BLOG_FIELD_SYNONYMS && Object.keys(BLOG_FIELD_SYNONYMS).length > 0);
  assert.strictEqual(matchProjectField('Why Choose This Project'), 'whyChoose');
  assert.strictEqual(matchProjectField('Amenities & Lifestyle'), 'amenities');
  assert.strictEqual(matchProjectField('Location & Neighbourhood'), 'location');
  assert.strictEqual(matchProjectField('Frequently Asked Questions'), 'faq');
  assert.strictEqual(matchBlogField('Excerpt'), 'excerpt');
});

check('structureExtract parses headings/paragraphs/lists/tables', () => {
  const { extractStructure, groupBySections } = require('../lib/cms/import/structureExtract');
  const html = '<h2>Amenities</h2><p>Great amenities.</p><ul><li>Pool</li><li>Gym</li></ul><table><tr><td>A</td><td>B</td></tr></table>';
  const nodes = extractStructure(html);
  assert.ok(nodes.some((n) => n.type === 'heading' && n.text === 'Amenities'));
  assert.ok(nodes.some((n) => n.type === 'paragraph'));
  assert.ok(nodes.some((n) => n.type === 'list' && n.items.length === 2));
  assert.ok(nodes.some((n) => n.type === 'table' && n.rows.length === 1));
  const sections = groupBySections(nodes);
  assert.ok(sections.length >= 1 && sections[0].heading === 'Amenities');
});

check('heuristicMap classifies project sections with confidence', () => {
  const { extractStructure } = require('../lib/cms/import/structureExtract');
  const { heuristicMapProject, heuristicMapBlog } = require('../lib/cms/import/heuristicMap');
  const html = '<h2>Amenities & Lifestyle</h2><p>Clubhouse, pool, and gym for residents.</p>';
  const nodes = extractStructure(html);
  const { fields } = heuristicMapProject(nodes);
  assert.ok(fields.amenities);
  assert.ok(fields.amenities.confidence > 0 && fields.amenities.confidence <= 100);
  const blogResult = heuristicMapBlog(nodes);
  assert.ok(blogResult.fields.content);
});

check('claudeAssist exports and no-ops without ANTHROPIC_API_KEY', async () => {
  const { applyClaudeAssist, CONFIDENCE_THRESHOLD } = require('../lib/cms/import/claudeAssist');
  assert.strictEqual(typeof CONFIDENCE_THRESHOLD, 'number');
  const savedKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const fields = { about: { value: { title: 'About', body: 'Text' }, confidence: 40, source: 'heuristic' } };
  const result = await applyClaudeAssist(fields, []);
  assert.strictEqual(result.aiAssisted, false);
  assert.deepStrictEqual(result.fields, fields);
  if (savedKey) process.env.ANTHROPIC_API_KEY = savedKey;
});

check('projectImportPipeline + applyProjectImport run end-to-end on HTML', async () => {
  const { runProjectImportPipeline } = require('../lib/cms/import/projectImportPipeline');
  const { applyProjectImport } = require('../lib/cms/import/applyProjectImport');
  delete process.env.ANTHROPIC_API_KEY;
  const html = '<h2>About</h2><p>A landmark project in the heart of the city.</p><h2>Amenities</h2><p>Pool, gym, clubhouse.</p>';
  const report = await runProjectImportPipeline({ html });
  assert.ok(report.fields.about);
  assert.ok(report.fields.amenities);
  assert.strictEqual(typeof report.overallConfidence, 'number');
  const { detailSections, changedFields } = applyProjectImport({ detailSections: {} }, report, {});
  assert.ok(changedFields.includes('about'));
  assert.ok(detailSections.about.body.length > 0);
});

check('blogImportPipeline + applyBlogImport run end-to-end on HTML', async () => {
  const { runBlogImportPipeline, applyBlogImport } = require('../lib/cms/import/blogImportPipeline');
  delete process.env.ANTHROPIC_API_KEY;
  const html = '<h1>5 Tips For Buying A Home</h1><p>Buying a home is a big decision.</p>';
  const report = await runBlogImportPipeline({ html });
  assert.ok(report.fields.title || report.fields.content);
  const { post, changedFields } = applyBlogImport({}, report, { overwrite: true });
  assert.ok(changedFields.length > 0);
  assert.ok(post.title || post.content);
});

check('revisions helpers exist', () => {
  const { saveRevision, listRevisions } = require('../lib/cms/revisions');
  assert.strictEqual(typeof saveRevision, 'function');
  assert.strictEqual(typeof listRevisions, 'function');
});

check('models load without throwing', () => {
  // Loading (not connecting) is enough to catch schema typos/circular refs.
  require('../models/ImportJob');
  require('../models/PageRevision');
  require('../models/CmsPage');
  require('../models/BlogPost');
  require('../models/SiteSettings');
});

check('homepageSections normalizes layoutMode + blocks', () => {
  const { normalizeLayoutMode, normalizeHomepageBlocks, serializeHomepagePublic } = require('../lib/homepageSections');
  assert.strictEqual(normalizeLayoutMode('blocks'), 'blocks');
  assert.strictEqual(normalizeLayoutMode(undefined), 'catalog');
  const blocks = normalizeHomepageBlocks([{ type: 'hero', title: 'Hi' }]);
  assert.strictEqual(blocks.length, 1);
  const pub = serializeHomepagePublic({ layoutMode: 'blocks', blocks: [{ type: 'hero' }] });
  assert.strictEqual(pub.layoutMode, 'blocks');
});

async function main() {
  for (const { label, fn } of checks) {
    try {
      // eslint-disable-next-line no-await-in-loop
      await fn();
      console.log(`✓ ${label}`);
    } catch (err) {
      failures.push({ label, message: err?.message || String(err) });
      console.error(`✗ ${label}: ${err?.message || err}`);
    }
  }

  if (failures.length) {
    console.error(`\n${failures.length} CMS regression check(s) failed.`);
    process.exit(1);
  }
  console.log('\nAll CMS regression checks passed.');
  process.exit(0);
}

main();
