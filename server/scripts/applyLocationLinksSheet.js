/**
 * Apply Google Sheet: location map links + SBA/CA unit areas to MongoDB projects.
 * Sheet: https://docs.google.com/spreadsheets/d/13-OKSceJyt2qtv567xaQ1hU2kQNy875BON6RAbB1ZSY
 *
 * Usage (from server/):
 *   node scripts/applyLocationLinksSheet.js
 *   node scripts/applyLocationLinksSheet.js --dry-run
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');
const { projects: researchedUnits } = require('../data/projectUnitConfigs');
const { buildLegacySizeField, normalizeUnitRow } = require('./unitConfigHelpers');

const SHEET_ID = '13-OKSceJyt2qtv567xaQ1hU2kQNy875BON6RAbB1ZSY';
const dryRun = process.argv.includes('--dry-run');

/** Sheet label → project slug (when auto-match is unreliable). */
const SLUG_ALIASES = {
  'sbr one': 'sbr-one-residence',
  'almebic could forest': 'alembic-cloud-forest',
  'amurtha lake visita': '3bhk-flats-for-sale-amrutha-lakevista-by-amrutha-shelters-whitefield-bangalore',
  'birla trimaya devanahalli': 'birla-trimaya',
  'bren park city': 'bren-parkcity',
  'brigade avalon': 'brigade-avalon',
  'cumins sanctum': 'cumins-sanctum',
  'dsr evoq': 'dsr-evoq',
  'engrace vista by modern spaaces': 'engrace-vista',
  'godrej msr city': 'godrej-msr-city',
  'godrej woods': 'godrej-woods',
  'green storeys by modernspace': 'green-storeys',
  'isha high life': 'isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru',
  'ishitka anahata': 'anahata',
  'merusri antelopes': '4bhk-luxury-villas-merusri-antelopes-devanahalli-bangalore',
  'merusri sunscape': 'merusri-sunscape',
  'modernscpae neon': 'modern-spaaces-neon',
  'nambiar district 25': 'nambiar-district-25-by-nambiar-builders-bangalore',
  'nbr soul of the seasons': 'nbr-soul-of-the-seasons',
  'soul of the seasons by nbr group': 'nbr-soul-of-the-seasons',
  'ncc urban retreat': 'ncc-urban-retreat',
  'onyx by modern spaaces': 'onyx-by-modern-spaaces',
  'prestige evergreen': 'evergreen-at-prestige-raintree-park',
  'provident capella': 'provident-capella',
  'sbr magnus': 'sbr-magnus',
  'sbr minara': 'sbr-minara',
  'sbr queens villa': 'sbr-global-queensville',
  'serene heights experience centre by mode': 'serene-heights',
  'serene heights experience centre': 'serene-heights',
  'solcrest by bricks & milestones': 'bricks-and-milestones-solcrest-off-hennur-road-north-bangalore',
  'sowparnika euphoria in the east': 'sowparnika-euphoria-in-the-east',
  'sowparnika rythm of rain': 'sowparnika-rhythm-of-rain',
  'sowparnika whispering petals': 'sowparnika-whispering-petals',
  'sumadhura capitol': 'sumadhura-capitol-residences',
  'sumadhura solaces': 'sumadhura-solace',
  'the earthscape by bricks and milestones': 'the-earthscape',
  'godrej parkshire': 'godrej-parkshire',
  'tata varnam': 'tata-varnam',
};

function normalizeNameKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeBhkType(raw) {
  const t = String(raw || '').trim().toLowerCase();
  if (!t || !/bhk|villa|duplex|pet house|dulpex/i.test(t)) return '';
  const m = t.match(/(\d+(?:\.\d+)?)\s*bhk/i);
  if (m) {
    const n = m[1];
    if (/duplex/i.test(t)) return `${n} BHK Duplex`;
    if (/pet house/i.test(t)) return `${n} BHK Pet House`;
    if (/villa/i.test(t)) return `${n} BHK Villa`;
    if (/dulpex/i.test(t)) return `${n} BHK Duplex`;
    return `${n} BHK`;
  }
  if (/villa/i.test(t)) return t.replace(/\s+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return t.replace(/\b\w/g, (c) => c.toUpperCase());
}

function isBhkTypeCell(text) {
  return Boolean(normalizeBhkType(text));
}

function parseSizePairs(text) {
  const pairs = [];
  const chunk = String(text || '')
    .replace(/\r/g, '\n')
    .replace(/sqtf/gi, 'sqft')
    .replace(/carpetarea/gi, 'carpet area')
    .replace(/(\d)\.(\d{3})\s/g, '$1$2 '); // 1950 sqft.1365 → 19501365 fix: use dot between sqft numbers carefully

  const re =
    /(\d{3,4})\s*sq\.?\s*ft\.?\s*[/\s.]+\s*(\d{3,4})\s*(?:sq\.?\s*ft\.?)?\s*(?:carpet\s*(?:area)?)?/gi;

  let m = re.exec(chunk);
  while (m) {
    pairs.push({ superBuiltUp: m[1], carpetArea: m[2] });
    m = re.exec(chunk);
  }

  if (!pairs.length) {
    const loose = /(\d{3,4})\s*sq\.?\s*ft\.?\s*[/\s]+\s*(\d{3,4})/gi;
    let lm = loose.exec(chunk);
    while (lm) {
      pairs.push({ superBuiltUp: lm[1], carpetArea: lm[2] });
      lm = loose.exec(chunk);
    }
  }

  return pairs;
}

function parseRowUnits(row) {
  const units = [];
  let lastType = '';

  for (let col = 3; col < row.length; col += 1) {
    const cell = String(row[col] || '').trim();
    if (!cell) continue;

    const type = normalizeBhkType(cell);
    if (type) {
      lastType = type;
      const next = String(row[col + 1] || '').trim();
      if (next && !isBhkTypeCell(next)) {
        const pairs = parseSizePairs(next);
        for (const pair of pairs) {
          units.push({ type: lastType, ...pair });
        }
        col += 1;
      }
      continue;
    }

    if (/sq/i.test(cell) && lastType) {
      const pairs = parseSizePairs(cell);
      for (const pair of pairs) {
        units.push({ type: lastType, ...pair });
      }
    }
  }

  return units;
}

function toNum(value) {
  const n = parseInt(String(value || '').replace(/,/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function findPrice(sources, type, superBuiltUp, carpetArea) {
  const sba = toNum(superBuiltUp);
  const ca = toNum(carpetArea);
  const typeKey = normalizeNameKey(type);

  const pool = (Array.isArray(sources) ? sources : []).filter((u) => u?.price);
  let best = null;
  let bestScore = Infinity;

  for (const u of pool) {
    const uType = normalizeNameKey(u.type);
    if (!uType.includes(typeKey.split(' ')[0]) && !typeKey.includes(uType.split(' ')[0])) continue;
    const score =
      Math.abs(toNum(u.superBuiltUp) - sba) +
      (ca && toNum(u.carpetArea) ? Math.abs(toNum(u.carpetArea) - ca) * 0.5 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  }

  if (best && bestScore <= 80) return best.price;
  const typeOnly = pool.find((u) => normalizeNameKey(u.type) === typeKey);
  return typeOnly?.price || best?.price || '';
}

function mergeSheetUnits(sheetUnits, existingUnits, slug) {
  const researched = researchedUnits[slug] || [];
  const sources = [...(existingUnits || []), ...researched];

  return sheetUnits.map((unit) => {
    const price = findPrice(sources, unit.type, unit.superBuiltUp, unit.carpetArea);
    return normalizeUnitRow({
      type: unit.type,
      superBuiltUp: unit.superBuiltUp,
      carpetArea: unit.carpetArea,
      price,
      size: buildLegacySizeField(unit.superBuiltUp, unit.carpetArea),
    });
  });
}

async function fetchSheetCsv() {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Sheet fetch failed: HTTP ${res.status}`);
  return res.text();
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ',') {
      row.push(field);
      field = '';
      continue;
    }
    if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((c) => String(c).trim())) rows.push(row);
      row = [];
      continue;
    }
    field += ch;
  }
  if (field || row.length) {
    row.push(field);
    if (row.some((c) => String(c).trim())) rows.push(row);
  }
  return rows;
}

function resolveSlug(sheetName, projects) {
  const key = normalizeNameKey(sheetName);
  if (SLUG_ALIASES[key]) return SLUG_ALIASES[key];

  for (const p of projects) {
    if (normalizeNameKey(p.name) === key) return p.slug;
  }

  const sheetTokens = new Set(key.split(' ').filter((t) => t.length > 2));
  let best = null;
  let bestScore = 0;
  for (const p of projects) {
    const nameKey = normalizeNameKey(p.name);
    const slugKey = normalizeNameKey(p.slug.replace(/-/g, ' '));
    let score = 0;
    for (const t of sheetTokens) {
      if (nameKey.includes(t) || slugKey.includes(t)) score += 1;
    }
    if (nameKey.includes(key) || key.includes(nameKey)) score += 3;
    if (score > bestScore) {
      bestScore = score;
      best = p.slug;
    }
  }
  return bestScore >= 2 ? best : null;
}

async function main() {
  await connectDB();
  const csv = await fetchSheetCsv();
  const rows = parseCsv(csv);
  const projects = await Project.find({}).select('_id slug name locationLink unitConfigs').lean();

  let updated = 0;
  let skipped = 0;
  const unmatched = [];

  for (const row of rows) {
    const sheetName = String(row[0] || '').trim();
    if (!sheetName) continue;

    const slug = resolveSlug(sheetName, projects);
    if (!slug) {
      unmatched.push(sheetName);
      continue;
    }

    const project = projects.find((p) => p.slug === slug);
    if (!project) {
      unmatched.push(sheetName);
      continue;
    }

    const locationLink = String(row[1] || '').trim();
    const sheetUnits = parseRowUnits(row);
    const update = {};

    if (locationLink.startsWith('http')) {
      update.locationLink = locationLink;
    }

    if (sheetUnits.length) {
      update.unitConfigs = mergeSheetUnits(sheetUnits, project.unitConfigs, slug);
    }

    if (!Object.keys(update).length) {
      skipped += 1;
      continue;
    }

    if (dryRun) {
      console.log(
        `[dry-run] ${slug} (${project.name}) link=${Boolean(update.locationLink)} units=${update.unitConfigs?.length || 0}`,
      );
      updated += 1;
      continue;
    }

    await Project.updateOne({ _id: project._id }, { $set: update });
    console.log(
      `[applied] ${slug} — map: ${update.locationLink ? 'yes' : 'keep'}, units: ${update.unitConfigs?.length || 'unchanged'}`,
    );
    updated += 1;
  }

  console.log('');
  console.log(`Done: ${updated} project(s) ${dryRun ? 'would be ' : ''}updated, ${skipped} skipped.`);
  if (unmatched.length) {
    console.log(`Unmatched sheet rows (${unmatched.length}): ${unmatched.join(', ')}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
