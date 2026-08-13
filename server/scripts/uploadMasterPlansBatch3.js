/**
 * Batch 3: upload master-plan images to R2 and attach to matching projects.
 * Usage: node scripts/uploadMasterPlansBatch3.js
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
  { file: 'Barca_At_Godrej_Msr_City-28498af0-346a-42db-b27c-f36ad0adf5a8.png', match: /barca.*godrej|godrej\s*msr/i },
  { file: 'Godrej_Woods-7e44ecf3-38b0-4549-b166-b287b48de652.png', match: /godrej\s*woods/i },
  { file: 'Cumins_Sanctum-c0caaef7-1524-4253-a30a-89714bd48b61.png', match: /cumins\s*sanctum/i },
  { file: 'Ncc_Urban_Retreat-a214230b-bc09-4996-9845-e7274d0c7bee.png', match: /ncc\s*urban\s*retreat/i },
  { file: 'Solcrest-30abbf3a-fae4-47e5-ac5a-a147b3459892.png', match: /solcrest/i },
  { file: 'Bren_Avaana-7c53a53c-caea-4721-a54b-d4be89251582.png', match: /bren\s*avaana/i },
  { file: 'Sowparnika_Whispering_Petals-b1a76bca-a2b5-43e1-a9c5-ab8d1a40b099.png', match: /whispering\s*petals/i },
  { file: 'Bren_Ananta-7dbfec77-ba1d-40f1-a35f-1de51b379a0b.png', match: /bren\s*ananta/i },
  { file: 'Bren_Park_City-7c6d9d49-25d4-4f8a-9831-13e5a013b43b.png', match: /bren\s*park\s*city/i },
  { file: 'SBR_Queen_s_Ville-29e8416b-36a8-4a38-a67b-9ddcc4ea9db2.png', match: /sbr\s*queen.*ville/i },
  { file: 'Godrej_Parkshire-8d8ada02-1da8-417b-bb57-bd4918be5135.png', match: /godrej\s*parkshire/i },
  { file: 'Merusri_Serenova_Plots-420faa69-5a08-48b9-b607-b79ef61818c2.png', match: /merusri\s*serenova/i },
  { file: 'Merusri_Antelopes-e7d00d25-d4a6-40e0-901b-4dcd0eefe24c.png', match: /merusri\s*antelopes/i },
  { file: 'tata_varnam-f7d763f7-dc07-4179-a6d3-74dc3eb07b3d.png', match: /tata\s*varnam/i },
  { file: 'Birla_Trimaya-2cc2c5c4-838d-428f-9112-9a011111b1ee.png', match: /birla\s*trimaya/i },
  { file: 'Merusri_Sunscape_Villas-ec9f17e1-a680-437f-86c1-7e65332bb0d6.png', match: /merusri\s*sunscape/i },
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

async function main() {
  if (!isR2Configured()) {
    console.error('R2 not configured. Check .env');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const projects = await Project.find({}, 'name slug masterPlan').lean();
  console.log(`Found ${projects.length} projects in DB`);

  let uploaded = 0;
  let skipped = 0;

  for (const { file, match } of FILE_TO_PROJECT) {
    const filePath = path.join(ASSETS_DIR, file);
    if (!fs.existsSync(filePath)) {
      console.warn(`  SKIP (file missing): ${file}`);
      skipped++;
      continue;
    }
    const project = findProject(projects, match);
    if (!project) {
      console.warn(`  SKIP (no project match): ${file}`);
      skipped++;
      continue;
    }
    if (project.masterPlan?.images?.length) {
      console.log(`  SKIP (already has master plan): ${project.name}`);
      skipped++;
      continue;
    }
    try {
      const { fileUrl } = await uploadOne(filePath, project.name);
      await Project.updateOne(
        { _id: project._id },
        {
          $set: {
            'masterPlan.enabled': true,
            'masterPlan.title': `${project.name} — Master Plan`,
            'masterPlan.description': 'Site master plan',
            'masterPlan.images': [{ url: fileUrl, alt: `${project.name} master plan`, order: 0 }],
            'masterPlan.pdfUrl': '',
          },
        },
      );
      console.log(`  ✓ ${project.name}`);
      uploaded++;
    } catch (err) {
      console.error(`  ERROR (${project.name}):`, err.message);
    }
  }

  console.log(`\nDone: ${uploaded} uploaded, ${skipped} skipped`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
