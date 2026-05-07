#!/usr/bin/env node
/**
 * Backfill "projects" Google Sheet integration from public API projects list.
 *
 * Usage:
 *   cd server
 *   node scripts/backfillProjectsSheetFromApi.js
 *
 * Optional env:
 *   PROJECTS_BACKFILL_API_URL=https://api.propzrealty.in/api/projects
 */
require('../config/loadEnv');

const {
  appendProjectSheet,
  previewIntegrationSheet,
} = require('../utils/googleSheets');

const DEFAULT_API_URL = 'https://api.propzrealty.in/api/projects';

const toText = (v) => String(v || '').trim();

const getApiUrl = () => toText(process.env.PROJECTS_BACKFILL_API_URL) || DEFAULT_API_URL;

const normalizeProjectsPayload = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
};

const getExistingProjectIds = async () => {
  const preview = await previewIntegrationSheet('projects', 2000);
  if (!preview || !preview.ok || !Array.isArray(preview.rows)) return new Set();

  // Col I (0-based 8) = "Record id" as per integration schema.
  const ids = preview.rows
    .map((row) => toText(Array.isArray(row) ? row[8] : ''))
    .filter(Boolean);

  return new Set(ids);
};

async function main() {
  const apiUrl = getApiUrl();
  const response = await fetch(apiUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch projects from API (${response.status})`);
  }

  const payload = await response.json();
  const projects = normalizeProjectsPayload(payload);
  if (!projects.length) {
    console.log('No projects found from API payload.');
    return;
  }

  const existingIds = await getExistingProjectIds();
  let appended = 0;
  let skipped = 0;
  let missingId = 0;

  for (const p of projects) {
    const id = toText(p && p._id);
    if (!id) {
      missingId += 1;
      continue;
    }
    if (existingIds.has(id)) {
      skipped += 1;
      continue;
    }

    await appendProjectSheet(p);
    existingIds.add(id);
    appended += 1;
  }

  console.log(
    `Projects backfill complete. Fetched=${projects.length}, appended=${appended}, skipped_existing=${skipped}, skipped_missing_id=${missingId}`
  );
}

main().catch((err) => {
  console.error('Projects backfill failed:', err && err.message ? err.message : err);
  process.exit(1);
});
