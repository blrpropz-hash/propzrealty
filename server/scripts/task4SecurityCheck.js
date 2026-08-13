#!/usr/bin/env node
/**
 * Task 4 security checks — CMS / settings / CRM / bulk / shortlist validation.
 * Run: cd server && node scripts/task4SecurityCheck.js
 */

const assert = require('assert');

const failures = [];
const checks = [];
const check = (label, fn) => {
  checks.push({ label, fn });
};

const {
  parseBulkIdList,
  parseDeveloperCreateBody,
  parseLeadListQuery,
  parseShortlistBody,
  parseSavedSearchesBody,
  assertNoUnknownKeys,
  parseImportApplyBody,
  parseHeroReorderBody,
  clampBlogPayloadFields,
  clampSeoPayloadFields,
  SETTINGS_ALLOWED_KEYS,
  BLOG_ALLOWED_KEYS,
  SEO_ALLOWED_KEYS,
  BULK_ID_MAX,
} = require('../utils/adminRequestValidation');
const { normalizeContentBlocks, MAX_CONTENT_BLOCKS } = require('../lib/cms/contentBlockSchema');

check('bulk: valid id list', () => {
  const r = parseBulkIdList({ ids: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'] });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.ids.length, 2);
});

check('bulk: oversized array', () => {
  const ids = Array.from({ length: BULK_ID_MAX + 5 }, (_, i) =>
    `507f1f77bcf86cd79943${String(i).padStart(4, '0')}`,
  );
  const r = parseBulkIdList({ ids });
  assert.strictEqual(r.ok, false);
});

check('bulk: invalid ObjectId', () => {
  const r = parseBulkIdList({ ids: ['not-an-id'] });
  assert.strictEqual(r.ok, false);
});

check('bulk: Mongo operator injection', () => {
  const r = parseBulkIdList({ ids: [{ $gt: '' }] });
  assert.strictEqual(r.ok, false);
});

check('bulk: empty export blocked', () => {
  const r = parseBulkIdList({ ids: [] }, { requireNonEmpty: true });
  assert.strictEqual(r.ok, false);
});

check('developer: valid create', () => {
  const r = parseDeveloperCreateBody({
    name: 'Acme Homes',
    username: 'acme_dev',
    password: 'secret12',
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.value.username, 'acme_dev');
});

check('developer: protected field injection', () => {
  const r = parseDeveloperCreateBody({
    name: 'Acme',
    username: 'acme_dev',
    password: 'secret12',
    role: 'admin',
  });
  assert.strictEqual(r.ok, false);
});

check('developer: unknown field', () => {
  const r = parseDeveloperCreateBody({
    name: 'Acme',
    username: 'acme_dev',
    password: 'secret12',
    isGod: true,
  });
  assert.strictEqual(r.ok, false);
});

check('developer: weak password', () => {
  const r = parseDeveloperCreateBody({
    name: 'Acme',
    username: 'acme_dev',
    password: '123',
  });
  assert.strictEqual(r.ok, false);
});

check('crm: invalid pagination capped via parser', () => {
  const r = parseLeadListQuery({ page: '1', limit: '9999' });
  assert.strictEqual(r.ok, true);
  assert.ok(r.value.limit <= 100);
});

check('crm: invalid sort', () => {
  const r = parseLeadListQuery({ sort: '$where' });
  assert.strictEqual(r.ok, false);
});

check('crm: Mongo operator in query', () => {
  const r = parseLeadListQuery({ status: { $ne: null } });
  assert.strictEqual(r.ok, false);
});

check('crm: unknown query field', () => {
  const r = parseLeadListQuery({ evil: 1 });
  assert.strictEqual(r.ok, false);
});

check('shortlist: valid', () => {
  const r = parseShortlistBody({ shortlist: ['507f1f77bcf86cd799439011'] });
  assert.strictEqual(r.ok, true);
});

check('shortlist: invalid ObjectId', () => {
  const r = parseShortlistBody({ shortlist: ['abc'] });
  assert.strictEqual(r.ok, false);
});

check('shortlist: oversized array', () => {
  const shortlist = Array.from({ length: 60 }, (_, i) =>
    `507f1f77bcf86cd79943${String(i).padStart(4, '0')}`,
  );
  const r = parseShortlistBody({ shortlist });
  assert.strictEqual(r.ok, false);
});

check('shortlist: unknown field', () => {
  const r = parseShortlistBody({ shortlist: [], role: 'admin' });
  assert.strictEqual(r.ok, false);
});

check('saved-searches: valid', () => {
  const r = parseSavedSearchesBody({
    savedSearches: [{ name: 'Whitefield', filters: { area: 'Whitefield', priceMin: 50, priceMax: 200 } }],
  });
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.value.savedSearches[0].filters.priceMin, 50);
});

check('saved-searches: Mongo operator', () => {
  const r = parseSavedSearchesBody({
    savedSearches: [{ name: 'x', filters: { $gt: 1 } }],
  });
  assert.strictEqual(r.ok, false);
});

check('settings: unknown field', () => {
  const r = assertNoUnknownKeys({ logoUrl: '/x.png', hack: 1 }, SETTINGS_ALLOWED_KEYS);
  assert.strictEqual(r.ok, false);
});

check('settings: legitimate keys', () => {
  const r = assertNoUnknownKeys({ siteName: 'Propz', logoUrl: 'https://cdn.example.com/l.png' }, SETTINGS_ALLOWED_KEYS);
  assert.strictEqual(r.ok, true);
});

check('blog: unknown field', () => {
  const r = assertNoUnknownKeys({ title: 't', excerpt: 'e', content: 'c', slug: 's', adminOnly: true }, BLOG_ALLOWED_KEYS);
  assert.strictEqual(r.ok, false);
});

check('blog: oversized string clamped', () => {
  const out = clampBlogPayloadFields({
    title: 'A'.repeat(500),
    excerpt: 'e',
    content: 'c',
    seoTitle: 's',
    seoDescription: 'd',
    seoKeywords: '',
    featuredImage: '',
    author: 'a',
    expertTitle: 'e',
    projectUrl: '',
    sortOrder: 0,
    bodyBlocks: [],
  });
  assert.ok(out.title.length <= 200);
});

check('seo: invalid enum-ish URL rejected', () => {
  assert.throws(() =>
    clampSeoPayloadFields({
      title: 't',
      description: 'd',
      h1: 'h',
      intro: 'i',
      canonicalUrl: 'javascript:alert(1)',
      seoKeywords: '',
      sortOrder: 0,
    }),
  );
});

check('seo: legitimate payload', () => {
  const out = clampSeoPayloadFields({
    title: '2 BHK Whitefield',
    description: 'Desc',
    h1: 'H1',
    intro: 'Intro',
    canonicalUrl: 'https://propzrealty.in/2bhk-whitefield',
    seoKeywords: 'a,b',
    sortOrder: 1,
  });
  assert.strictEqual(out.sortOrder, 1);
});

check('import: invalid projectId', () => {
  const r = parseImportApplyBody({ projectId: 'bad', report: { fields: {} } }, { kind: 'project' });
  assert.strictEqual(r.ok, false);
});

check('import: Mongo operator in report', () => {
  const r = parseImportApplyBody(
    {
      projectId: '507f1f77bcf86cd799439011',
      report: { fields: { about: { $gt: 1 } } },
    },
    { kind: 'project' },
  );
  assert.strictEqual(r.ok, false);
});

check('import: fieldAllowlist intersected', () => {
  const r = parseImportApplyBody(
    {
      projectId: '507f1f77bcf86cd799439011',
      report: { fields: { about: { value: { title: 'x' }, confidence: 80 } } },
      fieldAllowlist: ['about', 'password', 'approvalStatus'],
    },
    { kind: 'project' },
  );
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(r.value.fieldAllowlist, ['about']);
});

check('import: malicious googleDocUrl', () => {
  const r = parseImportApplyBody(
    {
      projectId: '507f1f77bcf86cd799439011',
      googleDocUrl: 'javascript:alert(1)',
    },
    { kind: 'project' },
  );
  assert.strictEqual(r.ok, false);
});

check('hero reorder: invalid ids', () => {
  const r = parseHeroReorderBody({ order: ['bad'] });
  assert.strictEqual(r.ok, false);
});

check('hero reorder: oversized', () => {
  const order = Array.from({ length: 20 }, (_, i) => `507f1f77bcf86cd79943${String(i).padStart(4, '0')}`);
  const r = parseHeroReorderBody({ order });
  assert.strictEqual(r.ok, false);
});

check('cms blocks: cap + strip $ props', () => {
  const blocks = Array.from({ length: MAX_CONTENT_BLOCKS + 20 }, (_, i) => ({
    type: 'richText',
    title: `Block ${i}`,
    props: { $where: '1', ok: 'yes' },
  }));
  const out = normalizeContentBlocks(blocks);
  assert.ok(out.length <= MAX_CONTENT_BLOCKS);
  assert.strictEqual(out[0].props.$where, undefined);
  assert.strictEqual(out[0].props.ok, 'yes');
});

check('cms blocks: legitimate operation', () => {
  const out = normalizeContentBlocks([{ type: 'hero', title: 'Welcome', headingLevel: 'h1' }]);
  assert.strictEqual(out.length, 1);
  assert.strictEqual(out[0].type, 'hero');
});

async function main() {
  for (const { label, fn } of checks) {
    try {
      await fn();
      console.log(`PASS  ${label}`);
    } catch (err) {
      failures.push({ label, err });
      console.error(`FAIL  ${label}`);
      console.error(`      ${err && err.stack ? err.stack : err}`);
    }
  }

  console.log('');
  if (failures.length) {
    console.error(`${failures.length} Task 4 check(s) failed`);
    process.exit(1);
  }
  console.log(`All ${checks.length} Task 4 checks passed`);
}

main();
