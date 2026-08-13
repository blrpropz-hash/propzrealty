/**
 * Kill-switch env flags for the block-based CMS. Default ON — set the env var to
 * the literal string 'false' to force legacy rendering without a deploy.
 */

const isEnabled = (envVar) => String(process.env[envVar] ?? 'true').trim().toLowerCase() !== 'false';

const isCmsBlocksProjectsEnabled = () => isEnabled('CMS_BLOCKS_PROJECTS');

const isCmsBlocksPagesEnabled = () => isEnabled('CMS_BLOCKS_PAGES');

module.exports = {
  isCmsBlocksProjectsEnabled,
  isCmsBlocksPagesEnabled,
};
