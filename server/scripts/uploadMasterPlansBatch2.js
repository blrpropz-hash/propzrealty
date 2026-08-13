/**
 * Upload batch-2 master-plan PNGs to R2 and attach to matching projects.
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

const FILE_TO_PROJECT = [
  { file: 'Nambiar_District_25-5ac6db0e-de6d-48e5-90a4-b58137fe78f6.png', match: /nambiar\s*district\s*25/i },
  { file: 'Modern_Spaaces_Neon-b9dbe1ee-d6cc-48bb-900b-7c21e26e9b67.png', match: /modern\s*spaaces\s*neon|^neon$/i },
  { file: 'Godrej_Regent_Park-b22c7d1e-08e0-4338-a344-dc18e267307c.png', match: /godrej\s*regent\s*park/i },
  { file: 'Abhee_Aaria-1019558c-a7e2-4d60-9ee5-a4fdb4cb02fc.png', match: /abhee\s*aaria/i },
  { file: 'Birla_Evara-f892703d-1c3e-4511-9098-27264624746a.png', match: /birla\s*evara/i },
  { file: 'serene_heights-08852d93-fb45-472d-9ae8-505d5f4276dc.png', match: /serene\s*heights/i },
  { file: 'NBE_Soul_of_the_seasons-1a259c0d-2bd5-456c-822f-7831f886b3df.png', match: /soul\s*of\s*the\s*seasons/i },
  { file: 'Engrace_Vista-03103ddf-aabe-4fe0-b8ea-2581482f3323.png', match: /engrace\s*vista/i },
  { file: 'Green_Storeys-41eab69e-cccc-4284-9685-022a23ba2e4a.png', match: /green\s*storeys/i },
  { file: 'Jrc_Palladio-7c52b7bb-2849-4388-bb37-d320343a1f6b.png', match: /jrc\s*palladio|palladio/i },
  { file: 'Soulace-dc9e492d-ea06-4307-be33-caa019422741.png', match: /soulace/i },
  { file: 'Onxy-f00bd311-8646-46cd-aa4a-b5f2d8fa1c76.png', match: /onyx/i },
  { file: 'Daintree_Phase_3-5e578fa2-d1df-4678-ab60-5481de7e14d0.png', match: /daintree/i },
  { file: 'abhee_celestial_city-27815f6d-9320-49b6-be41-1c56ce253de6.png', match: /abhee\s*celestial|celestial\s*city/i },
  { file: 'Mana_Dale-1c2ef5cb-99dd-4fb8-b68e-9ece10929d27.png', match: /mana\s*dale/i },
  { file: 'Jrc_wild_woods-0cbc80ac-0430-46c0-97dd-4482b9ed401e.png', match: /wild\s*woods/i },
  { file: 'jrc_kanso-683e1266-0fec-4f78-94a7-af123d24728e.png', match: /jrc\s*kanso|^kanso$/i },
  { file: 'ATCO_La_Vivant-103411f0-ce21-4be1-8958-aa62051de533.png', match: /atco\s*la\s*vivant(?!\s*villament)/i },
];

const findProject = (projects, match) => {
  const byName = projects.find((p) => match.test(String(p.name || '')));
  if (byName) return byName;
  return projects.find((p) => match.test(String(p.slug || '')));
};

async function uploadOne(filePath, title) {
  const buffer = fs.readFileSync(filePath);
  const originalname = path.basename(filePath);
  const file = { originalname, mimetype: 'image/png', buffer, size: buffer.length };
  const fileName = buildStoredFilename(file);
  await putObjectBuffer(fileName, buffer, 'image/png');
  const apiBase = getPublicApiBaseUrl({ headers: {} });
  const fileUrl = `${apiBase}/uploads/${fileName}`;
  await Upload.create({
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
  return fileUrl;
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
      console.log('✗ no match', entry.file);
      continue;
    }
    try {
      const fileUrl = await uploadOne(full, project.name);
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
      results.push({ project: project.name, status: 'ok', url: fileUrl });
      console.log('✓', project.name);
    } catch (err) {
      results.push({ project: project.name, status: 'error', error: err.message });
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
