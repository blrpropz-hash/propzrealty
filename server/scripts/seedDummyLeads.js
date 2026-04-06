/**
 * Inserts sample leads into MongoDB for CRM / integration testing.
 * Uses fixed phone numbers (9000001xxx) — re-run replaces those rows only.
 *
 * Usage: npm run seed:leads
 * Requires: MONGO_URI in .env
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Lead = require('../models/Lead');

const SEED_PHONES = [
  '9000001001',
  '9000001002',
  '9000001003',
  '9000001004',
  '9000001005',
  '9000001006',
  '9000001007',
  '9000001008',
];

const now = new Date();
const tomorrow = new Date(now);
tomorrow.setDate(tomorrow.getDate() + 1);

const dummyLeads = [
  {
    name: 'Dummy — Priya Sharma',
    phone: SEED_PHONES[0],
    email: 'priya.dummy@example.com',
    source: 'Website',
    status: 'New',
    location: 'Whitefield',
    projectInterested: 'Sobha Dream Acres',
    budget: '1.2 Cr – 1.5 Cr',
    configuration: '3 BHK',
    notes: [{ body: 'Interested in east-facing unit. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Rahul Verma',
    phone: SEED_PHONES[1],
    email: 'rahul.dummy@example.com',
    source: 'Site Visit',
    status: 'Site Visit Scheduled',
    location: 'Sarjapur',
    projectInterested: 'Prestige Lakeside',
    budget: '90 L – 1.1 Cr',
    configuration: '2 BHK',
    nextFollowUpAt: tomorrow,
    notes: [{ body: 'Site visit requested next weekend. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Ananya Iyer',
    phone: SEED_PHONES[2],
    email: 'ananya.dummy@example.com',
    source: 'WhatsApp',
    status: 'Contacted',
    location: 'HSR Layout',
    projectInterested: 'Any RERA-approved project',
    budget: 'Up to 80 L',
    configuration: '2 BHK',
    notes: [{ body: 'Replied on WhatsApp — needs brochure. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Karthik N',
    phone: SEED_PHONES[3],
    email: 'karthik.dummy@example.com',
    source: 'Form',
    status: 'New',
    location: 'Electronic City',
    projectInterested: 'Brigade Cornerstone',
    budget: '1 Cr',
    configuration: '3 BHK',
    notes: [{ body: 'Submitted contact form on website. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Meera Patel',
    phone: SEED_PHONES[4],
    email: 'meera.dummy@example.com',
    source: 'Referral',
    status: 'Negotiation',
    location: 'Indiranagar',
    projectInterested: 'Legacy project — phase 2',
    budget: '2 Cr+',
    configuration: '4 BHK',
    notes: [{ body: 'Referred by existing buyer. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Vikram Singh',
    phone: SEED_PHONES[5],
    email: 'vikram.dummy@example.com',
    source: 'MagicBricks',
    status: 'New',
    location: 'Bellandur',
    projectInterested: 'Under-construction only',
    budget: '70 L – 90 L',
    configuration: '2.5 BHK',
    notes: [{ body: 'Inbound from portal listing. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — Sneha Reddy',
    phone: SEED_PHONES[6],
    email: 'sneha.dummy@example.com',
    source: '99Acres',
    status: 'Closed',
    location: 'Marathahalli',
    projectInterested: 'Already booked elsewhere',
    budget: '—',
    configuration: '—',
    notes: [{ body: 'Closed — bought through other channel. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
  {
    name: 'Dummy — CRM sync test',
    phone: SEED_PHONES[7],
    email: 'crm.test@example.com',
    source: 'CRM',
    status: 'Contacted',
    location: 'Bengaluru',
    projectInterested: 'CRM pipeline verification',
    budget: '1.5 Cr',
    configuration: '3 BHK',
    notes: [{ body: 'Created via seed script for CRM DB sync check. [seed:dummy]', createdBy: 'System', createdAt: now }],
    activityTimeline: [
      { type: 'created', message: 'Lead created (seed)', createdBy: 'seed:dummy', createdAt: now },
    ],
  },
];

async function main() {
  await connectDB();

  const removed = await Lead.deleteMany({ phone: { $in: SEED_PHONES } });
  console.log(`Removed ${removed.deletedCount} previous seed lead(s) with test phones.`);

  const created = await Lead.insertMany(dummyLeads);
  console.log(`Inserted ${created.length} dummy lead(s).`);
  created.forEach((doc) => {
    console.log(`  - ${doc.name} | ${doc.phone} | ${doc.source} | ${doc.status}`);
  });
  console.log('\nUse the same MONGO_URI in your sales CRM to see these in the `leads` collection.');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
