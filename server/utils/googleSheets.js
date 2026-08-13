const { google } = require('googleapis');

/**
 * Resolve private key — strips surrounding quotes and converts escaped \n to real newlines.
 * Falls back to FIREBASE_PRIVATE_KEY when GOOGLE_SHEETS_PRIVATE_KEY is not set.
 * Also auto-restores missing -----END PRIVATE KEY----- footer (Hostinger hPanel truncation).
 */
const resolvePrivateKey = () => {
  const raw = process.env.GOOGLE_SHEETS_PRIVATE_KEY || process.env.FIREBASE_PRIVATE_KEY || '';
  if (!raw) return '';
  let key = String(raw).trim().replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
  if (key.includes('BEGIN PRIVATE KEY') && !key.includes('END PRIVATE KEY')) {
    key = key.trimEnd() + '\n-----END PRIVATE KEY-----\n';
  }
  return key;
};

/**
 * Build a JWT auth client.
 * Uses GOOGLE_SHEETS_CLIENT_EMAIL / GOOGLE_SHEETS_PRIVATE_KEY when set,
 * otherwise falls back to FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY
 * (same Google Cloud project — works as long as Sheets API is enabled and
 * the spreadsheets are shared with the service account email).
 */
const getJwtAuth = () => {
  const email = String(
    process.env.GOOGLE_SHEETS_CLIENT_EMAIL || process.env.FIREBASE_CLIENT_EMAIL || ''
  ).trim();
  const key = resolvePrivateKey();
  if (!email || !key) return null;
  return new google.auth.JWT({
    email,
    key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
};

const IST = 'Asia/Kolkata';

/** Full date+time string in Indian Standard Time (explicit IST label). */
const formatTimestampIST = (date = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  const s = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
  return `${s} IST`;
};

/**
 * Append one row to a spreadsheet. Fails silently to logs only — never throws to callers.
 * @param {string} spreadsheetId
 * @param {string} tabName
 * @param {string[]} values
 * @param {{ valueInputOption?: 'USER_ENTERED' | 'RAW' }} [options]
 */
const appendRow = async (spreadsheetId, tabName, values, options = {}) => {
  const auth = getJwtAuth();
  if (!auth || !spreadsheetId) return;

  const valueInputOption = options.valueInputOption || 'USER_ENTERED';
  const sheets = google.sheets({ version: 'v4', auth });
  const safeTab = String(tabName || 'Sheet1').replace(/'/g, "''");
  const range = `'${safeTab}'!A1`;

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption,
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  });
};

/** HH:mm (24h) → readable 12h for sheet/UI (e.g. 14:30 → 2:30 PM) */
const formatTime12h = (hhmm) => {
  const s = String(hhmm || '').trim();
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s);
  if (!m) return s;
  let h = parseInt(m[1], 10);
  const min = m[2];
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${min} ${ap}`;
};

/** Resolve sheet tab title from numeric sheetId (same as URL gid=…). */
const getSheetTitleBySheetId = async (spreadsheetId, sheetId) => {
  const auth = getJwtAuth();
  if (!auth || !spreadsheetId || sheetId == null || sheetId === '') return null;
  const sid = Number(sheetId);
  if (Number.isNaN(sid)) return null;

  const sheets = google.sheets({ version: 'v4', auth });
  const res = await sheets.spreadsheets.get({ spreadsheetId });
  const found = (res.data.sheets || []).find(
    (s) => s.properties && s.properties.sheetId === sid
  );
  return found && found.properties ? found.properties.title : null;
};

/** Resolve first available sheet title as a safe fallback when gid/tab is not configured. */
const getFirstSheetTitle = async (spreadsheetId) => {
  const auth = getJwtAuth();
  if (!auth || !spreadsheetId) return null;
  const sheets = google.sheets({ version: 'v4', auth });
  const res = await sheets.spreadsheets.get({ spreadsheetId });
  const first = (res.data.sheets || []).find((s) => s && s.properties && s.properties.title);
  return first && first.properties ? first.properties.title : null;
};

let cachedProjectsTab = { spreadsheetId: '', gid: '', title: '' };

const resolveProjectsTabName = async (spreadsheetId) => {
  const explicit = String(process.env.GOOGLE_SHEETS_PROJECTS_TAB || '').trim();
  if (explicit) return explicit;

  const gid = String(process.env.GOOGLE_SHEETS_PROJECTS_SHEET_ID || '671472247').trim();
  if (
    cachedProjectsTab.spreadsheetId === spreadsheetId &&
    cachedProjectsTab.gid === gid &&
    cachedProjectsTab.title
  ) {
    return cachedProjectsTab.title;
  }

  const title = await getSheetTitleBySheetId(spreadsheetId, gid);
  const firstSheetTitle = title ? null : await getFirstSheetTitle(spreadsheetId);
  const resolved = title || firstSheetTitle || 'Sheet1';
  cachedProjectsTab = { spreadsheetId, gid, title: resolved };
  return resolved;
};

const logSheetsError = (label, err) => {
  const msg = err && err.message ? err.message : String(err);
  console.error(`[Google Sheets] ${label}:`, msg);
};

/**
 * Site visit bookings — Columns: Name, Phone, Date, Time, Project, Timestamp (IST)
 * (RAW so Sheets does not rewrite times/dates; Time is 12h for readability.)
 */
const appendSiteVisitSheet = async (payload) => {
  const id = String(process.env.GOOGLE_SHEETS_SITE_VISITS_SPREADSHEET_ID || '').trim();
  const tab = process.env.GOOGLE_SHEETS_SITE_VISITS_TAB || 'Sheet1';
  if (!getJwtAuth() || !id) return;

  const row = [
    payload.name || '',
    String(payload.phone || ''),
    payload.date || '',
    formatTime12h(payload.time),
    payload.projectName || '',
    formatTimestampIST(),
  ];

  try {
    await appendRow(id, tab, row, { valueInputOption: 'RAW' });
  } catch (err) {
    logSheetsError('site visit row', err);
  }
};

/**
 * Why Propz spreadsheet ("propz why us") — three tabs in one workbook:
 *   Why Propz CTAs → general WhyPropz CTAs
 *   Brochure downloads → brochure / Grab Lowest Cost
 *   Custom Search → Custom Search form
 * Columns: Timestamp, Name, Phone, Email, Project interested, Location, Source, Budget, Note, Record id
 */
const classifyWhyPropzSheetKind = (payload = {}) => {
  if (payload.sheetKind === 'brochure' || payload.sheetKind === 'custom_search' || payload.sheetKind === 'whypropz') {
    return payload.sheetKind;
  }
  const hay = `${payload.projectInterested || ''} ${payload.leadSource || ''} ${payload.source || ''} ${payload.note || ''}`.toLowerCase();
  if (hay.includes('brochure') || hay.includes('grab lowest')) return 'brochure';
  if (hay.includes('custom search')) return 'custom_search';
  return 'whypropz';
};

const resolveWhyPropzTabName = (sheetKind) => {
  if (sheetKind === 'brochure') {
    return (
      String(process.env.GOOGLE_SHEETS_WHYPROPZ_BROCHURE_TAB || 'Brochure downloads').trim() ||
      'Brochure downloads'
    );
  }
  if (sheetKind === 'custom_search') {
    return (
      String(process.env.GOOGLE_SHEETS_WHYPROPZ_CUSTOM_SEARCH_TAB || 'Custom Search').trim() ||
      'Custom Search'
    );
  }
  return String(process.env.GOOGLE_SHEETS_WHYPROPZ_TAB || 'Why Propz CTAs').trim() || 'Why Propz CTAs';
};

const appendWhyPropzSheet = async (payload = {}) => {
  const id = String(process.env.GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID || '').trim();
  if (!getJwtAuth() || !id) return;

  const sheetKind = classifyWhyPropzSheetKind(payload);
  const tab = resolveWhyPropzTabName(sheetKind);

  const now = new Date();
  const row = [
    formatTimestampIST(now),
    payload.name || '',
    String(payload.phone || ''),
    payload.email || '',
    payload.projectInterested || '',
    payload.location || '',
    payload.source || '',
    payload.budget || '',
    payload.note || '',
    payload.leadId || '',
  ];

  try {
    await appendRow(id, tab, row);
  } catch (err) {
    logSheetsError(`WhyPropz ${sheetKind} row (${tab})`, err);
  }
};

/** Any lead that belongs in the WhyPropz workbook (any of the three tabs). */
const isWhyPropzLead = (projectInterested, leadSource = '') => {
  const hay = `${projectInterested || ''} ${leadSource || ''}`.toLowerCase();
  return (
    hay.includes('whypropz') ||
    hay.includes('custom search') ||
    hay.includes('brochure')
  );
};

/**
 * WhatsApp leads (source === "WhatsApp") —
 * Columns: Timestamp, Name, Phone, Project, Location, Record id
 */
const appendWhatsAppSheet = async (payload) => {
  const id = String(process.env.GOOGLE_SHEETS_WHATSAPP_SPREADSHEET_ID || '').trim();
  const tab = process.env.GOOGLE_SHEETS_WHATSAPP_TAB || 'Sheet1';
  if (!getJwtAuth() || !id) return;

  const now = new Date();
  const row = [
    formatTimestampIST(now),
    payload.name || '',
    String(payload.phone || ''),
    payload.projectInterested || payload.projectName || '',
    payload.location || payload.pageUrl || '',
    payload.leadId || '',
  ];

  try {
    await appendRow(id, tab, row);
  } catch (err) {
    logSheetsError('WhatsApp lead row', err);
  }
};

const formatDateIST = (date = new Date()) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date instanceof Date ? date : new Date(date));

const formatTimeIST = (date = new Date()) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: IST,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date instanceof Date ? date : new Date(date));

/**
 * Floating / form capture leads —
 * Columns: Date, Time, Name, Phone, Project, Page, Lead Source, Device, Status
 * Uses GOOGLE_SHEETS_FORM_LEADS_* with fallback to WhyPropz sheet.
 */
const appendLeadCaptureSheet = async (payload) => {
  const id = String(
    process.env.GOOGLE_SHEETS_FORM_LEADS_SPREADSHEET_ID ||
      process.env.GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID ||
      '',
  ).trim();
  const tab =
    process.env.GOOGLE_SHEETS_FORM_LEADS_TAB ||
    process.env.GOOGLE_SHEETS_WHYPROPZ_TAB ||
    'Sheet1';
  if (!getJwtAuth() || !id) return;

  const now = new Date();
  const row = [
    formatDateIST(now),
    formatTimeIST(now),
    payload.name || '',
    String(payload.phone || ''),
    payload.projectName || payload.projectInterested || '',
    payload.pageUrl || payload.pageType || '',
    payload.leadSource || payload.source || '',
    payload.deviceType || '',
    payload.status || 'New',
  ];

  try {
    await appendRow(id, tab, row);
  } catch (err) {
    logSheetsError('Form lead capture row', err);
  }
};

/**
 * New user registrations (first-time OTP account creation) —
 * Columns: Timestamp, Name, Phone, Email, Record id
 */
const appendUserSheet = async (payload) => {
  const id = String(process.env.GOOGLE_SHEETS_USERS_SPREADSHEET_ID || '').trim();
  const tab = process.env.GOOGLE_SHEETS_USERS_TAB || 'Sheet1';
  if (!getJwtAuth() || !id) return;

  const row = [
    formatTimestampIST(),
    payload.name || '',
    String(payload.phone || ''),
    payload.email || '',
    payload.userId || '',
  ];

  try {
    await appendRow(id, tab, row);
  } catch (err) {
    logSheetsError('User signup row', err);
  }
};

/**
 * New projects (admin create) — append one row. Tab from GOOGLE_SHEETS_PROJECTS_TAB,
 * or resolve by GOOGLE_SHEETS_PROJECTS_SHEET_ID (gid, default 671472247).
 * Columns: Timestamp (IST), Name, Slug, Location, Builder, Price range, Status, Type, Record id, Project URL
 */
const appendProjectSheet = async (project) => {
  const id = String(process.env.GOOGLE_SHEETS_PROJECTS_SPREADSHEET_ID || '').trim();
  if (!getJwtAuth() || !id) return;

  let tab;
  try {
    tab = await resolveProjectsTabName(id);
  } catch (err) {
    logSheetsError('resolve projects tab', err);
    tab = 'Sheet1';
  }

  const siteUrl = String(process.env.SITE_URL || '').replace(/\/+$/, '');
  const slug = String(project.slug || '').trim();
  const path = slug ? `/projects/${slug}` : '';
  const pageUrl = siteUrl && path ? `${siteUrl}${path}` : path || '';

  const row = [
    formatTimestampIST(),
    project.name || '',
    slug,
    project.location || '',
    project.builder || project.developer || '',
    project.priceRange || '',
    project.status || '',
    project.type || '',
    String(project._id || ''),
    pageUrl,
  ];

  try {
    await appendRow(id, tab, row);
  } catch (err) {
    logSheetsError('project row', err);
  }
};

/**
 * Expert meetings (floating CTA + Calendly) —
 * Columns: Name, Phone, Date, Time, Meeting Link, Source, Timestamp (IST)
 */
const appendExpertMeetingSheet = async (payload) => {
  const id = String(process.env.GOOGLE_SHEETS_EXPERT_MEETINGS_SPREADSHEET_ID || '').trim();
  const tab = process.env.GOOGLE_SHEETS_EXPERT_MEETINGS_TAB || 'Expert Meetings';
  if (!getJwtAuth() || !id) return;

  const row = [
    payload.name || '',
    String(payload.phone || ''),
    payload.meetingDate || '',
    formatTime12h(payload.meetingTime),
    payload.meetingLink || '',
    payload.source || 'Website - Expert CTA',
    formatTimestampIST(),
  ];

  try {
    await appendRow(id, tab, row, { valueInputOption: 'RAW' });
  } catch (err) {
    logSheetsError('expert meeting row', err);
  }
};

/** Admin UI: what each integration writes (must match append* row order). */
const SHEET_INTEGRATIONS = [
  {
    kind: 'expert-meetings',
    title: 'Expert meetings',
    description: 'Rows appended when users book expert meetings from the floating CTA.',
    envSpreadsheet: 'GOOGLE_SHEETS_EXPERT_MEETINGS_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_EXPERT_MEETINGS_TAB',
    defaultTab: 'Expert Meetings',
    endColumn: 'G',
    columns: ['Name', 'Phone', 'Date', 'Time (12h)', 'Meeting link', 'Source', 'Timestamp (IST)'],
  },
  {
    kind: 'site-visits',
    title: 'Site visit bookings',
    description: 'Rows appended when a user books a site visit from the public site.',
    envSpreadsheet: 'GOOGLE_SHEETS_SITE_VISITS_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_SITE_VISITS_TAB',
    defaultTab: 'Sheet1',
    endColumn: 'F',
    columns: ['Name', 'Phone', 'Date', 'Time (12h)', 'Project', 'Timestamp (IST)'],
  },
  {
    kind: 'why-propz',
    title: 'Why Propz workbook',
    description:
      'Same spreadsheet, three tabs — Why Propz CTAs, Brochure downloads, Custom Search.',
    envSpreadsheet: 'GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_WHYPROPZ_TAB',
    defaultTab: 'Why Propz CTAs',
    endColumn: 'J',
    columns: [
      'Timestamp (IST)',
      'Name',
      'Phone',
      'Email',
      'Project interested',
      'Location',
      'Source',
      'Budget',
      'Note',
      'Record id',
    ],
  },
  {
    kind: 'why-propz-brochure',
    title: 'Why Propz — Brochure downloads',
    description: 'Brochure / Grab Lowest Cost downloads in the WhyPropz spreadsheet.',
    envSpreadsheet: 'GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_WHYPROPZ_BROCHURE_TAB',
    defaultTab: 'Brochure downloads',
    endColumn: 'J',
    columns: [
      'Timestamp (IST)',
      'Name',
      'Phone',
      'Email',
      'Project interested',
      'Location',
      'Source',
      'Budget',
      'Note',
      'Record id',
    ],
  },
  {
    kind: 'why-propz-custom-search',
    title: 'Why Propz — Custom Search',
    description: 'Custom Search form leads in the WhyPropz spreadsheet.',
    envSpreadsheet: 'GOOGLE_SHEETS_WHYPROPZ_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_WHYPROPZ_CUSTOM_SEARCH_TAB',
    defaultTab: 'Custom Search',
    endColumn: 'J',
    columns: [
      'Timestamp (IST)',
      'Name',
      'Phone',
      'Email',
      'Project interested',
      'Location',
      'Source',
      'Budget',
      'Note',
      'Record id',
    ],
  },
  {
    kind: 'whatsapp',
    title: 'WhatsApp leads',
    description: 'Leads submitted with source WhatsApp (gates, contact bar, etc.).',
    envSpreadsheet: 'GOOGLE_SHEETS_WHATSAPP_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_WHATSAPP_TAB',
    defaultTab: 'Sheet1',
    endColumn: 'F',
    columns: ['Timestamp (IST)', 'Name', 'Phone', 'Project', 'Location', 'Record id'],
  },
  {
    kind: 'users',
    title: 'New user sign-ups',
    description: 'First-time OTP registrations.',
    envSpreadsheet: 'GOOGLE_SHEETS_USERS_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_USERS_TAB',
    defaultTab: 'Sheet1',
    endColumn: 'E',
    columns: ['Timestamp (IST)', 'Name', 'Phone', 'Email', 'Record id'],
  },
  {
    kind: 'projects',
    title: 'New projects (admin create)',
    description: 'One row when an admin creates a project in the panel.',
    envSpreadsheet: 'GOOGLE_SHEETS_PROJECTS_SPREADSHEET_ID',
    envTab: 'GOOGLE_SHEETS_PROJECTS_TAB',
    defaultTab: 'Sheet1',
    endColumn: 'J',
    columns: [
      'Timestamp (IST)',
      'Name',
      'Slug',
      'Location',
      'Builder',
      'Price range',
      'Status',
      'Type',
      'Record id',
      'Project URL',
    ],
  },
];

const maskSpreadsheetId = (id) => {
  const s = String(id || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '****';
  return `…${s.slice(-8)}`;
};

/**
 * Static overview + whether env spreadsheet id is set (for admin UI).
 */
const listSheetIntegrationsOverview = () =>
  SHEET_INTEGRATIONS.map((def) => {
    const rawId = String(process.env[def.envSpreadsheet] || '').trim();
    return {
      kind: def.kind,
      title: def.title,
      description: def.description,
      envSpreadsheet: def.envSpreadsheet,
      envTab: def.envTab,
      defaultTab: def.defaultTab,
      columns: def.columns,
      configured: Boolean(rawId && getJwtAuth()),
      spreadsheetIdMasked: maskSpreadsheetId(rawId),
    };
  });

/**
 * Read up to `maxRows` from the bottom of A..endColumn (capped sheet range) for preview.
 */
const previewIntegrationSheet = async (kind, maxRows = 40) => {
  const def = SHEET_INTEGRATIONS.find((k) => k.kind === kind);
  if (!def) {
    return { ok: false, errorCode: 'unknown_integration', error: 'Unknown integration kind' };
  }

  const spreadsheetId = String(process.env[def.envSpreadsheet] || '').trim();
  const auth = getJwtAuth();
  if (!auth || !spreadsheetId) {
    return { ok: false, errorCode: 'not_configured', error: 'Spreadsheet not configured or Sheets credentials missing' };
  }

  let tabName = String(process.env[def.envTab] || '').trim() || def.defaultTab;
  if (kind === 'projects') {
    try {
      tabName = await resolveProjectsTabName(spreadsheetId);
    } catch {
      tabName = def.defaultTab;
    }
  }

  const safeTab = String(tabName || 'Sheet1').replace(/'/g, "''");
  const endCol = def.endColumn || 'J';
  const maxScan = 2000;
  const range = `'${safeTab}'!A1:${endCol}${maxScan}`;

  try {
    const sheets = google.sheets({ version: 'v4', auth });
    const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
    const values = res.data.values || [];
    const nonEmptyLast = [...values].reverse().findIndex((row) =>
      (row || []).some((cell) => String(cell || '').trim() !== '')
    );
    const lastIdx = nonEmptyLast >= 0 ? values.length - 1 - nonEmptyLast : -1;
    const trimmed = lastIdx >= 0 ? values.slice(0, lastIdx + 1) : values;
    const slice =
      trimmed.length > maxRows ? trimmed.slice(-maxRows) : trimmed;
    return {
      ok: true,
      kind: def.kind,
      title: def.title,
      tabName,
      columns: def.columns,
      rows: slice,
      totalRowsInRange: values.length,
      truncated: trimmed.length > maxRows,
    };
  } catch (err) {
    logSheetsError(`preview ${kind}`, err);
    return {
      ok: false,
      errorCode: 'upstream_error',
      error: 'Failed to load sheet preview',
    };
  }
};

module.exports = {
  appendExpertMeetingSheet,
  appendSiteVisitSheet,
  appendWhyPropzSheet,
  appendWhatsAppSheet,
  appendLeadCaptureSheet,
  appendUserSheet,
  appendProjectSheet,
  isWhyPropzLead,
  listSheetIntegrationsOverview,
  previewIntegrationSheet,
};
