/**
 * Visitor IP report from MongoDB.
 * Usage: node scripts/reportVisitorIps.js [days]
 */
require('../config/loadEnv');
const mongoose = require('mongoose');
const PageVisit = require('../models/PageVisit');
const CallTrack = require('../models/CallTrack');

const days = Math.min(Math.max(parseInt(process.argv[2], 10) || 30, 1), 365);

const BOT_RULES = [
  { label: 'Googlebot', test: (ip) => /^66\.249\./.test(ip) },
  { label: 'Applebot', test: (ip) => /^17\./.test(ip) },
  { label: 'Meta/Facebook', test: (ip) => /^2a03:2880:/i.test(ip) },
  { label: 'Localhost (you)', test: (ip) => ip === '127.0.0.1' || ip === '::1' },
  { label: 'Bingbot', test: (ip) => /^40\.77\./.test(ip) || /^207\.46\./.test(ip) },
  { label: 'Bot (user-agent)', test: (ip, ua) => /ahrefs|semrush|mj12bot|dotbot|petalbot|bytespider/i.test(ua || '') },
];

function classify(ip, ua = '') {
  for (const rule of BOT_RULES) {
    if (rule.test(ip, ua)) return rule.label;
  }
  return 'Likely human';
}

function istDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

function startOfTodayIST() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return new Date(`${y}-${m}-${d}T00:00:00+05:30`);
}

async function main() {
  const uri = String(process.env.MONGO_URI || process.env.MONGODB_URI || '').trim();
  if (!uri) {
    console.error('No MONGO_URI in server/.env');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const todayStart = startOfTodayIST();

  const [visits, ctas, todayVisits, todayCtas] = await Promise.all([
    PageVisit.aggregate([
      { $match: { createdAt: { $gte: since }, ipAddress: { $nin: ['', null] } } },
      {
        $group: {
          _id: '$ipAddress',
          pageViews: { $sum: 1 },
          firstSeen: { $min: '$createdAt' },
          lastSeen: { $max: '$createdAt' },
          paths: { $addToSet: '$path' },
          userAgent: { $last: '$userAgent' },
        },
      },
      { $sort: { lastSeen: -1 } },
    ]),
    CallTrack.aggregate([
      { $match: { createdAt: { $gte: since }, ipAddress: { $nin: ['', null] } } },
      {
        $group: {
          _id: '$ipAddress',
          ctaClicks: { $sum: 1 },
          ctaTypes: { $addToSet: '$ctaType' },
          lastCta: { $max: '$createdAt' },
        },
      },
    ]),
    PageVisit.aggregate([
      { $match: { createdAt: { $gte: todayStart }, ipAddress: { $nin: ['', null] } } },
      {
        $group: {
          _id: '$ipAddress',
          pageViewsToday: { $sum: 1 },
          lastSeen: { $max: '$createdAt' },
          paths: { $addToSet: '$path' },
          userAgent: { $last: '$userAgent' },
        },
      },
      { $sort: { lastSeen: -1 } },
    ]),
    CallTrack.aggregate([
      { $match: { createdAt: { $gte: todayStart }, ipAddress: { $nin: ['', null] } } },
      {
        $group: {
          _id: '$ipAddress',
          ctaClicksToday: { $sum: 1 },
          ctaTypes: { $addToSet: '$ctaType' },
        },
      },
    ]),
  ]);

  const ctaMap = new Map(ctas.map((r) => [r._id, r]));
  const todayVisitMap = new Map(todayVisits.map((r) => [r._id, r]));
  const todayCtaMap = new Map(todayCtas.map((r) => [r._id, r]));

  const rows = visits.map((v) => {
    const ip = v._id;
    const cta = ctaMap.get(ip);
    const todayV = todayVisitMap.get(ip);
    const todayC = todayCtaMap.get(ip);
    const kind = classify(ip, v.userAgent || '');
    return {
      ip,
      kind,
      pageViewsPeriod: v.pageViews,
      pageViewsToday: todayV?.pageViewsToday || 0,
      ctaPeriod: cta?.ctaClicks || 0,
      ctaToday: todayC?.ctaClicksToday || 0,
      ctaTypes: [...new Set([...(cta?.ctaTypes || []), ...(todayC?.ctaTypes || [])])],
      firstSeen: v.firstSeen,
      lastSeen: v.lastSeen,
      lastPath: (v.paths || []).filter(Boolean)[0] || '',
      paths: (v.paths || []).filter(Boolean).slice(0, 5),
      activeToday: Boolean(todayV),
    };
  });

  const byKind = {};
  for (const r of rows) byKind[r.kind] = (byKind[r.kind] || 0) + 1;

  const todayRows = rows
    .filter((r) => r.activeToday || r.ctaToday > 0)
    .sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));

  const morningRows = todayRows.filter((r) => {
    const h = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(
        new Date(r.lastSeen),
      ),
    );
    const m = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', minute: 'numeric' }).format(new Date(r.lastSeen)),
    );
    const mins = h * 60 + m;
    return mins >= 4 * 60 + 30 && mins < 10 * 60;
  });

  const report = {
    generatedAt: istDate(new Date()),
    periodDays: days,
    todayStartIST: istDate(todayStart),
    summary: {
      uniqueIpsInPeriod: rows.length,
      uniqueIpsToday: todayRows.length,
      totalPageViewsPeriod: rows.reduce((s, r) => s + r.pageViewsPeriod, 0),
      totalPageViewsToday: todayRows.reduce((s, r) => s + r.pageViewsToday, 0),
      ipsWithCtaPeriod: rows.filter((r) => r.ctaPeriod > 0).length,
      ipsWithCtaToday: todayRows.filter((r) => r.ctaToday > 0).length,
      byKind,
      likelyHumanPeriod: rows.filter((r) => r.kind === 'Likely human').length,
      likelyHumanToday: todayRows.filter((r) => r.kind === 'Likely human').length,
      morning430to10Today: morningRows.length,
    },
    todayOnly: todayRows.map((r) => ({
      ip: r.ip,
      kind: r.kind,
      pageViewsToday: r.pageViewsToday,
      ctaToday: r.ctaToday,
      ctaTypes: r.ctaTypes,
      lastSeen: istDate(r.lastSeen),
      lastPath: r.lastPath,
    })),
    morning430to10Today: morningRows.map((r) => ({
      ip: r.ip,
      kind: r.kind,
      pageViewsToday: r.pageViewsToday,
      lastSeen: istDate(r.lastSeen),
      lastPath: r.lastPath,
    })),
    likelyHumanToday: todayRows
      .filter((r) => r.kind === 'Likely human')
      .map((r) => ({
        ip: r.ip,
        pageViewsToday: r.pageViewsToday,
        pageViewsPeriod: r.pageViewsPeriod,
        ctaToday: r.ctaToday,
        ctaPeriod: r.ctaPeriod,
        ctaTypes: r.ctaTypes,
        lastSeen: istDate(r.lastSeen),
        lastPath: r.lastPath,
      })),
    fullPeriodTop50: rows.slice(0, 50).map((r) => ({
      ip: r.ip,
      kind: r.kind,
      pageViewsPeriod: r.pageViewsPeriod,
      pageViewsToday: r.pageViewsToday,
      ctaPeriod: r.ctaPeriod,
      ctaToday: r.ctaToday,
      ctaTypes: r.ctaTypes,
      firstSeen: istDate(r.firstSeen),
      lastSeen: istDate(r.lastSeen),
      lastPath: r.lastPath,
      activeToday: r.activeToday,
    })),
  };

  console.log(JSON.stringify(report, null, 2));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
