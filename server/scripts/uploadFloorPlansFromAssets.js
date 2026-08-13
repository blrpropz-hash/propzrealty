/**
 * Upload floor-plan PNGs from Cursor assets → R2, attach to matching unitConfigs.
 *
 * Usage:
 *   node scripts/uploadFloorPlansFromAssets.js --dry-run
 *   node scripts/uploadFloorPlansFromAssets.js
 *
 * Blur on the site is CSS when floorPlanUrl is empty — setting URLs removes it.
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
const { buildLegacySizeField } = require('./unitConfigHelpers');

const ASSETS_DIR =
  '/Users/amareshangadi/.cursor/projects/Users-amareshangadi-Desktop-propz-phase2-new-ssr-copy-3/assets';

const DRY_RUN = process.argv.includes('--dry-run');
const UUID_TAIL =
  /-[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Filename stem (spaces) → exact Mongo project name */
const STEM_TO_PROJECT = {
  'abhee aaria': 'Abhee Aaria',
  'abhee celestial city': 'Abhee Celestial City',
  'amrutha lake vista': 'Amrutha Lake Vista',
  'assetz meru meadow': 'Assetz Meru & Meadow',
  'assetz paradise': 'Assetz Paradise',
  'assetz trees tandem': 'Assetz Trees & Tandem',
  'miru miyo': 'Assetz Miru & Miyo',
  'atco la vivant villa s': 'ATCO La Vivant',
  'atco la vivant villas': 'ATCO La Vivant',
  'atco la vivant villaments': 'ATCO La Vivant Villaments',
  'birla evara': 'Birla Evara',
  'brigade avalon': 'Brigade Avalon',
  'brigade belvedere': 'Brigade Belvedere',
  'dsr evoq': 'DSR EVOQ',
  'engrace vista': 'Engrace Vista by Modern Spaaces',
  'godrej barca msr city': 'Barca at Godrej MSR City',
  'godrej parkshire': 'Godrej Parkshire',
  'godrej regent park': 'Godrej Regent Park',
  'godrej woods': 'Godrej Woods',
  'green storeys': 'Green Storeys by Modern Spaaces',
  'isha hilife': 'Isha HiLife',
  'ishtika anahata': 'Anahata',
  'anahata': 'Anahata',
  'mana dale': 'Mana Dale',
  'modern spaces neon': 'Modern Spaaces Neon',
  'modern spaces onyx': 'Onyx by Modern Spaaces',
  'provident capella': 'Provident Capella',
  'riviera uno': 'Riviera Uno',
  'sbr global queensville': 'SBR Global Queensville',
  'sbr magnus': 'SBR Magnus',
  'sbr minara': 'SBR Minara',
  'sbr one residence': 'SBR One Residence',
  'serene heights': 'Serene Heights',
  'solcrest': 'Solcrest by Bricks & Milestones',
  'soulace': 'Soulace by Modern Spaaces',
  'sowparnika euphoria': 'Sowparnika Euphoria In The East',
  'sowparnika rhythm of rain': 'Sowparnika Rhythm of Rain',
  'sowparnika whispering': 'Sowparnika Whispering Petals',
  'sowparnika whispering petals': 'Sowparnika Whispering Petals',
  'sumadhura capitol residences': 'Sumadhura Capitol Residences',
  'sumadhura edition': 'Sumadhura Edition',
  'sumadhura sarang': 'Sumadhura Sarang',
  'sumadhura solace': 'Sumadhura Solace',
  'the earthscape': 'The Earthscape',
};

/** Hardcoded sqft when filename has no/wrong area (from plan labels / marketing tables). */
const FILE_SQFT_OVERRIDES = {
  'Provident-Capella-1-BHK-63ffb5e6-d642-40fb-b732-e9564d5ea1bc.png': 570,
  'Provident-Capella-2-BHK-355c0207-9173-4c71-b765-5aa57cc96073.png': 880,
  'Provident-Capella-2-5-BHK-f1ba0a13-7688-4167-acc2-23148ba9a3c3.png': 1110,
  // Filename dropped the decimal: 1887.88 → 18878
  'Godrej-Woods-2-BHK-18878-sqft-6d019352-68d3-46d6-ad04-cde4759dd160.png': 1888,
  // Filename typos vs plan label / Super BUA on the image
  'DSR-Evoq-2-BHK-1277-sq-ft-9e71dd1b-c05e-490c-9f07-3cb5991caf3c.png': 1227,
  'Green-Storeys-3-BHK-1746-sqft-c62d41dc-0221-4ea9-9a7c-f530176852dc.png': 1764,
  'Solcrest-2-BHK-1132-sqft-a96d7bcd-e020-48ec-ba23-8f1e72ea7353.png': 1332,
  'sowparnika-rhythm-of-rain-3-BHK-582-sqft-242312d2-0114-47cb-b820-0b7f7df31d7b.png': 1582,
  // Filename 1538; plan Super BUA is 1,583
  'Modern-spaces-Neon-3-BHK-1538-sqft-294c3eed-f10d-4e2e-a04a-e68aed05632f.png': 1583,
  // Plan SBUA 2210 ≈ DB 2201 (same unit)
  'Sumadhura-Edition-3-BHK-2210-sqft-cb101fe0-4c7c-4528-a689-c6522884e3e4.png': 2201,
};

/** Force type when filename BHK disagrees with the plan label. */
const FILE_TYPE_OVERRIDES = {
  'Godrej-Woods-2-BHK-18878-sqft-6d019352-68d3-46d6-ad04-cde4759dd160.png': {
    typeLabel: '3 BHK',
    bhkKey: '3',
  },
  'Godrej-Woods-2-BHK-2192-sqft-ed8dee8d-6a58-4e7d-9651-9bdc20801201.png': {
    typeLabel: '3 BHK',
    bhkKey: '3',
  },
};

function stripUuid(stem) {
  return stem.replace(UUID_TAIL, '');
}

/**
 * Join thousand-hyphen groups: 1-320 → 1320, 2-116 → 2116, 3-259 → 3259.
 * Keep 2-5 / 3-5 for BHK parsing separately.
 */
function parseSqftToken(raw) {
  const s = String(raw || '').replace(/,/g, '');
  if (!s) return null;
  if (/^\d+$/.test(s)) {
    let n = Number(s);
    // Typo like 18878 for 1887.8
    if (n >= 10000 && n < 100000) {
      const tenths = Math.round(n / 10);
      if (tenths >= 200 && tenths < 10000) n = tenths;
    }
    return n >= 200 && n < 20000 ? n : null;
  }
  const parts = s.split('-').filter(Boolean);
  if (parts.every((p) => /^\d+$/.test(p))) {
    const joined = parts.join('');
    let n = Number(joined);
    if (n >= 10000 && n < 100000) {
      const tenths = Math.round(n / 10);
      if (tenths >= 200 && tenths < 10000) n = tenths;
    }
    if (n >= 200 && n < 20000) return n;
  }
  return null;
}

function parseFloorPlanFilename(filename) {
  const base = path.basename(filename);
  if (!/\.png$/i.test(base)) return null;
  const noExt = base.replace(/\.png$/i, '');
  const stem = stripUuid(noExt);
  // Skip pure master-plan dumps (uuid-only after project name, no BHK/sqft)
  const hasBhk = /\d(?:[.-]\d)?[-_]?BHK/i.test(stem);
  const hasSqft = /\d[-_]?(?:sq[-_]?ft|qft|sft)\b/i.test(stem) || /(?:sq[-_]?ft|qft|sft)/i.test(stem);
  const trailingNum = stem.match(/-(\d{3,5})$/);
  const overrideSqft = FILE_SQFT_OVERRIDES[base] || null;

  if (!hasBhk && !hasSqft && !overrideSqft && !trailingNum) return null;
  // Master plans like Godrej_Woods-uuid.png
  if (!hasBhk && !hasSqft && !overrideSqft) return null;

  let typeLabel = '';
  let bhkKey = '';
  const bhkMatch = stem.match(/(\d)(?:[.-](\d))?[-_]?BHK(?:[-_]?(\d)[-_]?T)?/i);
  if (bhkMatch) {
    const whole = bhkMatch[2] ? `${bhkMatch[1]}.${bhkMatch[2]}` : bhkMatch[1];
    bhkKey = whole;
    typeLabel = `${whole} BHK`;
    if (bhkMatch[3]) typeLabel += ` + ${bhkMatch[3]}T`;
  }

  let sqft = overrideSqft;
  if (sqft == null) {
    const sqftMatch =
      stem.match(/(\d+(?:-\d+)*)[-_]?(?:sq[-_]?ft|qft|sft)\b/i) ||
      stem.match(/(?:Area[-_]?)(\d+(?:-\d+)*)[-_]?(?:sq[-_]?ft|qft|sft)?\b/i);
    if (sqftMatch) sqft = parseSqftToken(sqftMatch[1]);
  }
  if (sqft == null && trailingNum && hasBhk) {
    sqft = parseSqftToken(trailingNum[1]);
  }

  const typeOverride = FILE_TYPE_OVERRIDES[base];
  if (typeOverride) {
    typeLabel = typeOverride.typeLabel;
    bhkKey = typeOverride.bhkKey;
  }

  // Project stem: remove BHK / toilet / sqft / Area tokens
  let projectStem = stem
    .replace(/_/g, '-')
    .replace(/(\d)(?:[.-](\d))?[-_]?BHK(?:[-_]?(\d)[-_]?T)?/gi, ' ')
    .replace(/(\d+(?:-\d+)*)[-_]?(?:sq[-_]?ft|qft|sft)\b/gi, ' ')
    .replace(/\bArea\b/gi, ' ')
    .replace(/-+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  return {
    filename: base,
    projectStem,
    typeLabel,
    bhkKey,
    sqft,
  };
}

function resolveProject(projectsByName, projectStem) {
  const exact = STEM_TO_PROJECT[projectStem];
  if (exact && projectsByName.has(exact.toLowerCase())) {
    return projectsByName.get(exact.toLowerCase());
  }
  // Prefix / contains fallback
  for (const [stemKey, name] of Object.entries(STEM_TO_PROJECT)) {
    if (projectStem.startsWith(stemKey) || stemKey.startsWith(projectStem)) {
      const p = projectsByName.get(name.toLowerCase());
      if (p) return p;
    }
  }
  // Fuzzy: all tokens of stem appear in project name
  const tokens = projectStem.split(' ').filter((t) => t.length > 1);
  if (!tokens.length) return null;
  let best = null;
  let bestScore = 0;
  for (const p of projectsByName.values()) {
    const n = String(p.name || '').toLowerCase();
    const hits = tokens.filter((t) => n.includes(t)).length;
    if (hits === tokens.length && hits > bestScore) {
      best = p;
      bestScore = hits;
    }
  }
  return best;
}

function extractAreaNums(unit) {
  const text = [unit.superBuiltUp, unit.size, unit.carpetArea].filter(Boolean).join(' ');
  const nums = String(text)
    .replace(/,/g, '')
    .match(/\d{3,5}/g);
  return (nums || []).map(Number).filter((n) => n >= 200 && n < 50000);
}

function typeLooseMatch(unitType, bhkKey, typeLabel) {
  const u = String(unitType || '').toLowerCase().replace(/\s+/g, ' ');
  if (!u) return false;
  if (bhkKey) {
    // Exact BHK token — avoid "2" matching "2.5"
    const key = String(bhkKey).replace('.', '\\.');
    const re = new RegExp(`(?:^|[^0-9.])${key}\\s*bhk\\b`, 'i');
    if (re.test(u)) return true;
  }
  if (typeLabel) {
    const needle = typeLabel.toLowerCase().replace(/\s*\+\s*/, ' + ');
    if (u.includes(needle)) return true;
  }
  return false;
}

function findUnitIndex(units, parsed) {
  const list = Array.isArray(units) ? units : [];
  if (!list.length) return { index: -1, reason: 'no-units' };

  if (parsed.sqft != null) {
    const scored = list
      .map((unit, index) => {
        const nums = extractAreaNums(unit);
        let score = 0;
        if (nums.includes(parsed.sqft)) score = 100;
        else if (nums.length >= 2) {
          const lo = Math.min(nums[0], nums[1]);
          const hi = Math.max(nums[0], nums[1]);
          if (parsed.sqft >= lo && parsed.sqft <= hi) score = 85;
        }
        if (!score) {
          let bestDelta = Infinity;
          for (const n of nums) {
            const d = Math.abs(n - parsed.sqft);
            if (d < bestDelta) bestDelta = d;
          }
          // Keep near-match tight so e.g. 1538 does not steal a 1553 unit slot
          if (bestDelta <= 5) score = 80;
        }
        if (score && typeLooseMatch(unit.type, parsed.bhkKey, parsed.typeLabel)) score += 10;
        return { index, score, unit };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    if (scored.length) {
      // Prefer unused slots when same score (handled by caller via claimed set)
      return { index: scored[0].index, reason: `sqft:${scored[0].score}`, candidates: scored };
    }
  }

  // Type-only fallback only when filename has no sqft (never overwrite wrong-size units)
  if (parsed.bhkKey && parsed.sqft == null) {
    const typed = list
      .map((unit, index) => ({ unit, index }))
      .filter(({ unit }) => typeLooseMatch(unit.type, parsed.bhkKey, parsed.typeLabel));
    if (typed.length === 1) {
      return { index: typed[0].index, reason: 'type-unique' };
    }
    if (typed.length > 1) {
      return { index: -1, reason: 'type-ambiguous', candidates: typed };
    }
  }

  return { index: -1, reason: parsed.sqft == null ? 'no-sqft' : 'no-sqft-match' };
}

function formatTypeFromParsed(parsed) {
  return parsed.typeLabel || (parsed.bhkKey ? `${parsed.bhkKey} BHK` : 'Unit');
}

async function uploadOne(filePath, title, sqft) {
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
    altText: `${title} floor plan${sqft ? ` ${sqft} sqft` : ''}`,
    title: `${title} — Floor Plan${sqft ? ` (${sqft} sqft)` : ''}`,
    description: 'Unit floor plan',
    tags: ['floor-plan'],
    folder: 'floor-plans',
    mediaType: 'image',
    originalName: originalname,
    fileSize: buffer.length,
  });
  return { fileUrl, uploadId: String(doc._id) };
}

(async () => {
  if (!DRY_RUN && !isR2Configured()) {
    console.error('R2 is not configured');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  const projects = await Project.find({}).select('name slug unitConfigs').lean();
  const projectsByName = new Map(projects.map((p) => [String(p.name).toLowerCase(), p]));

  const files = fs
    .readdirSync(ASSETS_DIR)
    .filter((f) => /\.png$/i.test(f))
    .sort();

  const parsedFiles = [];
  for (const f of files) {
    const parsed = parseFloorPlanFilename(f);
    if (parsed) parsedFiles.push(parsed);
  }

  console.log(`Floor-plan candidates: ${parsedFiles.length} / ${files.length} pngs`);

  /** @type {Map<string, { project: any, updates: Map<number, string>, adds: any[] }>} */
  const byProject = new Map();
  const results = [];

  for (const parsed of parsedFiles) {
    const project = resolveProject(projectsByName, parsed.projectStem);
    if (!project) {
      results.push({ ...parsed, status: 'no-project' });
      continue;
    }

    const key = String(project._id);
    if (!byProject.has(key)) {
      byProject.set(key, {
        project,
        claimed: new Set(),
        assignments: [], // { parsed, unitIndex | 'add', filePath }
      });
    }
    const bucket = byProject.get(key);
    const units = project.unitConfigs || [];
    let { index, reason, candidates } = findUnitIndex(units, parsed);

    // If best candidate already claimed, try next
    if (index >= 0 && candidates && candidates.length) {
      const free = candidates.find((c) => !bucket.claimed.has(c.index));
      if (free) {
        index = free.index;
        reason = `sqft:${free.score}`;
      } else if (bucket.claimed.has(index)) {
        index = -1;
        reason = 'all-candidates-claimed';
      }
    } else if (index >= 0 && bucket.claimed.has(index)) {
      index = -1;
      reason = 'unit-already-claimed';
    }

    const filePath = path.join(ASSETS_DIR, parsed.filename);

    if (index < 0) {
      // Skip duplicate files (e.g. Whispering vs Whispering-Petals) for same sqft
      const dup =
        parsed.sqft != null &&
        bucket.assignments.some((a) => a.parsed.sqft === parsed.sqft);
      if (dup) {
        results.push({
          file: parsed.filename,
          project: project.name,
          status: 'skip-duplicate',
          sqft: parsed.sqft,
          type: parsed.typeLabel,
          reason: 'same-sqft-already-assigned',
        });
        continue;
      }
      // Add new unit row when we have type + sqft
      if (parsed.sqft != null && (parsed.typeLabel || parsed.bhkKey)) {
        bucket.assignments.push({
          parsed,
          unitIndex: 'add',
          filePath,
          reason: `add-new (${reason})`,
        });
        results.push({
          file: parsed.filename,
          project: project.name,
          status: 'will-add',
          sqft: parsed.sqft,
          type: formatTypeFromParsed(parsed),
          reason,
        });
      } else {
        results.push({
          file: parsed.filename,
          project: project.name,
          status: 'no-unit-match',
          sqft: parsed.sqft,
          type: parsed.typeLabel,
          reason,
        });
      }
      continue;
    }

    bucket.claimed.add(index);
    bucket.assignments.push({ parsed, unitIndex: index, filePath, reason });
    results.push({
      file: parsed.filename,
      project: project.name,
      status: 'will-update',
      unitIndex: index,
      unitType: units[index]?.type,
      unitSize: units[index]?.superBuiltUp || units[index]?.size,
      sqft: parsed.sqft,
      type: parsed.typeLabel,
      reason,
    });
  }

  const summary = {
    willUpdate: results.filter((r) => r.status === 'will-update').length,
    willAdd: results.filter((r) => r.status === 'will-add').length,
    noProject: results.filter((r) => r.status === 'no-project').length,
    noUnit: results.filter((r) => r.status === 'no-unit-match').length,
  };
  console.log('\n--- match summary ---');
  console.log(summary);
  if (summary.noProject || summary.noUnit) {
    console.log('\n--- unmatched ---');
    console.log(
      JSON.stringify(
        results.filter((r) => r.status === 'no-project' || r.status === 'no-unit-match'),
        null,
        2,
      ),
    );
  }

  if (DRY_RUN) {
    console.log('\n--- sample matches ---');
    console.log(JSON.stringify(results.filter((r) => r.status === 'will-update').slice(0, 25), null, 2));
    console.log(JSON.stringify(results.filter((r) => r.status === 'will-add').slice(0, 25), null, 2));
    await mongoose.disconnect();
    return;
  }

  let ok = 0;
  let fail = 0;
  for (const bucket of byProject.values()) {
    const { project, assignments } = bucket;
    if (!assignments.length) continue;

    const units = (project.unitConfigs || []).map((u) => ({ ...u }));
    const applied = [];

    for (const a of assignments) {
      try {
        const { fileUrl } = await uploadOne(a.filePath, project.name, a.parsed.sqft);
        if (a.unitIndex === 'add') {
          const type = formatTypeFromParsed(a.parsed);
          const superBuiltUp = String(a.parsed.sqft);
          units.push({
            type,
            superBuiltUp,
            carpetArea: '',
            price: 'Price on request',
            size: buildLegacySizeField(superBuiltUp, ''),
            floorPlanUrl: fileUrl,
          });
          applied.push({ file: a.parsed.filename, action: 'add', type, sqft: a.parsed.sqft, url: fileUrl });
        } else {
          units[a.unitIndex] = {
            ...units[a.unitIndex],
            floorPlanUrl: fileUrl,
          };
          // Keep type/superBuiltUp from DB; optionally sync superBuiltUp if empty
          if (!String(units[a.unitIndex].superBuiltUp || '').trim() && a.parsed.sqft) {
            units[a.unitIndex].superBuiltUp = String(a.parsed.sqft);
            units[a.unitIndex].size = buildLegacySizeField(
              units[a.unitIndex].superBuiltUp,
              units[a.unitIndex].carpetArea,
            );
          }
          applied.push({
            file: a.parsed.filename,
            action: 'update',
            index: a.unitIndex,
            type: units[a.unitIndex].type,
            url: fileUrl,
          });
        }
        ok += 1;
        console.log('✓', project.name, a.parsed.filename);
      } catch (err) {
        fail += 1;
        console.error('✗', project.name, a.parsed.filename, err.message);
      }
    }

    // Persist without normalizeUnitConfigs filter (keeps existing rows)
    await Project.findByIdAndUpdate(project._id, { $set: { unitConfigs: units } });
    console.log(`  saved ${project.name} (${applied.length} floor plans)`);
  }

  console.log('\n--- done ---');
  console.log({ ok, fail });
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
