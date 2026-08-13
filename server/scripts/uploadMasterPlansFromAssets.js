/**
 * One-off: upload provided master-plan PNGs to R2 and attach to matching projects.
 * Usage: node scripts/uploadMasterPlansFromAssets.js
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Upload = require('../models/Upload');
const { putObjectBuffer, isR2Configured } = require('../config/r2');
const { buildStoredFilename } = require('../config/uploadMime');
const { getPublicApiBaseUrl } = require('../lib/publicApiBaseUrl');

const ASSETS_DIR =
  '/Users/amareshangadi/.cursor/projects/Users-amareshangadi-Desktop-propz-phase2-new-ssr-copy-3/assets';

/** filename prefix (before first UUID-ish segment) → project name match (case-insensitive contains / exact) */
const FILE_TO_PROJECT = [
  { file: 'Riviera-Uno-15537b98-c9bd-4e1f-8c71-b2b1833085ab.png', match: /riviera\s*uno/i },
  { file: 'anahata-ishtika-ed405ef8-5a5b-4d39-b45a-0ce22617db37.png', match: /^anahata$/i },
  { file: 'SBR-Magnus-34111649-b458-48d9-ae3c-48c20cc5f315.png', match: /sbr\s*magnus/i },
  { file: 'Isha-Hilife-a5573c51-9138-4c66-b160-d7b7acbecc19.png', match: /isha\s*hilife/i },
  { file: 'Alembic-Cloud-Forest-f6445a07-2651-413c-8d0c-bd65503bc01c.png', match: /alembic\s*cloud\s*forest/i },
  { file: 'Brigade-Avalon-4abd3b69-04d9-41e2-a6f3-118d87b2800f.png', match: /brigade\s*avalon/i },
  { file: 'SBR-Minara-0798fe52-d1ba-4008-97f4-b7c0773be2ec.png', match: /sbr\s*minara/i },
  { file: 'DSR-Evoq-c3bc6f3c-a589-497d-9508-b9b6dd59d875.png', match: /dsr\s*evoq/i },
  { file: 'Provident-Capella-96adf0c5-9e30-4460-8f77-61bf80af9a6e.png', match: /provident\s*capella/i },
  {
    file: 'Evergreen-at-Prestige-Raintree-Park-e1b7e2e8-d0fc-4575-baca-12f9e23e3624.png',
    match: /evergreen.*raintree|prestige\s*raintree|evergreen at prestige/i,
  },
  { file: 'Sowparnika-euphoria-267723fa-0973-4575-8a82-2d9ed78355f8.png', match: /sowparnika\s*euphoria/i },
  { file: 'Amrutha-Lake-Vista-eeb55fb8-3d7d-419e-ad8a-466909cc3fce.png', match: /amrutha\s*lake\s*vista/i },
  { file: 'Sumadhura-Solace-73b5b8e7-bd18-4341-b087-11f0d2449fa6.png', match: /sumadhura\s*solace/i },
  { file: 'The-Earthscape-0347a406-f68f-4caa-9a8b-bef7ce2ff495.png', match: /earthscape/i },
  {
    file: 'Sowparnika-rhythm-of-rain-06e0f501-f255-49e4-99f5-d6feee95cec4.png',
    match: /rhythm\s*of\s*rain/i,
  },
  { file: 'Sbr-One-Residence-45cad634-bfdf-470e-bb1c-10da7c80fdf2.png', match: /sbr\s*one\s*residence/i },
  { file: 'Sumadhura-Sarang-7e89deb3-1463-470b-9ce3-ecbe9cc3c650.png', match: /sumadhura\s*sarang/i },
  { file: 'sumadhura-edition-870d1e7e-22eb-4d32-8b4c-c3cb6702eca5.png', match: /sumadhura\s*edition/i },
  {
    file: 'sumadhura-capitol-residences-3e6a106e-edfc-44b0-9522-c7db2d2b56ee.png',
    match: /sumadhura\s*capitol/i,
  },
];

const findProject = (projects, match) =>
  projects.find((p) => match.test(String(p.name || ''))) ||
  projects.find((p) => match.test(String(p.slug || '')));

async function uploadOne(filePath, title) {
  const buffer = fs.readFileSync(filePath);
  const originalname = path.basename(filePath);
  const file = {
    originalname,
    mimetype: 'image/png',
    buffer,
    size: buffer.length,
  };
  const fileName = buildStoredFilename(file);
  await putObjectBuffer(fileName, buffer, 'image/png');
  const apiBase = getPublicApiBaseUrl({ headers: {} });
  const fileUrl = `${apiBase}/uploads/${fileName}`;
  const doc = await Upload.create({
    fileName,
    fileUrl,
    type: 'image/png',
    altText: `${title} master plan`,
    title: `${title} — Master Plan`,
    description: 'Site master plan',
    tags: ['master-plan'],
    folder: 'master-plans',
    mediaType: 'image',
    originalName: originalname,
    fileSize: buffer.length,
  });
  return { fileUrl, uploadId: String(doc._id) };
}

(async () => {
  if (!isR2Configured()) {
    console.error('R2 is not configured');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI);
  const projects = await Project.find({}).select('name slug masterPlan').lean();
  const results = [];

  for (const entry of FILE_TO_PROJECT) {
    const full = path.join(ASSETS_DIR, entry.file);
    if (!fs.existsSync(full)) {
      results.push({ file: entry.file, status: 'missing-file' });
      continue;
    }
    const project = findProject(projects, entry.match);
    if (!project) {
      results.push({ file: entry.file, status: 'no-project-match' });
      continue;
    }
    try {
      const { fileUrl } = await uploadOne(full, project.name);
      await Project.findByIdAndUpdate(project._id, {
        $set: {
          masterPlan: {
            enabled: true,
            title: 'Master Plan',
            description: '',
            images: [{ url: fileUrl, alt: `${project.name} master plan`, order: 0 }],
            pdfUrl: '',
          },
        },
      });
      results.push({ file: entry.file, project: project.name, status: 'ok', url: fileUrl });
      console.log('✓', project.name);
    } catch (err) {
      results.push({ file: entry.file, project: project.name, status: 'error', error: err.message });
      console.error('✗', project.name, err.message);
    }
  }

  console.log('\n--- summary ---');
  console.log(JSON.stringify(results, null, 2));
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
