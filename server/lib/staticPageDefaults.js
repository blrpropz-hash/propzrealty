/**
 * Fixed static website pages — not a generic CMS catalog.
 */

const PAGE_KEYS = [
  'about',
  'why-propz',
  'contact',
  'privacy-policy',
  'terms',
  'disclaimer',
  'thank-you',
  'not-found',
];

const PAGE_META = {
  about: { label: 'About', slug: 'about', path: '/about' },
  'why-propz': { label: 'Why Propz', slug: 'why-propz', path: '/why-propz' },
  contact: { label: 'Contact', slug: 'contact', path: '/contact' },
  'privacy-policy': { label: 'Privacy Policy', slug: 'privacy-policy', path: '/privacy-policy' },
  terms: { label: 'Terms & Conditions', slug: 'terms', path: '/terms' },
  disclaimer: { label: 'Disclaimer', slug: 'disclaimer', path: '/disclaimer' },
  'thank-you': { label: 'Thank You', slug: 'thank-you', path: '/thank-you' },
  'not-found': { label: '404', slug: 'not-found', path: '/not-found' },
};

const emptyContent = () => ({
  title: '',
  subtitle: '',
  eyebrow: '',
  body: '',
  heroImageUrl: '',
  images: [],
  ctaText: '',
  ctaLink: '',
  bookingTitle: '',
  bookingSubtitle: '',
  seoTitle: '',
  seoDescription: '',
  ogImage: '',
  canonicalUrl: '',
  noindex: false,
});

const isSafeHttpUrl = (url) => {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeImages = (value) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item, index) => ({
      url: String(item?.url || '').trim().slice(0, 500),
      alt: String(item?.alt || '').trim().slice(0, 200),
      key: String(item?.key || `img-${index}`).trim().slice(0, 64),
    }))
    .filter((item) => item.url && isSafeHttpUrl(item.url))
    .slice(0, 20);
};

const normalizeContent = (raw = {}, fallback = {}) => {
  const base = { ...emptyContent(), ...fallback, ...raw };
  const og = String(base.ogImage || '').trim().slice(0, 500);
  const hero = String(base.heroImageUrl || '').trim().slice(0, 500);
  const canonical = String(base.canonicalUrl || '').trim().slice(0, 500);
  return {
    title: String(base.title || '').trim().slice(0, 200),
    subtitle: String(base.subtitle || '').trim().slice(0, 500),
    eyebrow: String(base.eyebrow || '').trim().slice(0, 80),
    body: String(base.body || '').trim().slice(0, 50000),
    heroImageUrl: hero && isSafeHttpUrl(hero) ? hero : '',
    images: normalizeImages(base.images),
    ctaText: String(base.ctaText || '').trim().slice(0, 80),
    ctaLink: String(base.ctaLink || '').trim().slice(0, 500),
    bookingTitle: String(base.bookingTitle || '').trim().slice(0, 200),
    bookingSubtitle: String(base.bookingSubtitle || '').trim().slice(0, 500),
    seoTitle: String(base.seoTitle || '').trim().slice(0, 120),
    seoDescription: String(base.seoDescription || '').trim().slice(0, 320),
    ogImage: og && isSafeHttpUrl(og) ? og : '',
    canonicalUrl: canonical && (canonical.startsWith('/') || isSafeHttpUrl(canonical)) ? canonical : '',
    noindex: Boolean(base.noindex),
  };
};

const DEFAULT_CONTENTS = {
  about: normalizeContent({
    eyebrow: 'About us',
    title: 'Real estate, reimagined for the buyer.',
    subtitle:
      "We built this platform with one belief — finding your home should be simple, transparent, and entirely in your hands. No brokers steering you toward a commission. No fragmented listings spread across the internet. Just every available property, directly from verified developers, in one place.",
    body: '',
    seoTitle: 'About Propz Realty | Buyer-First Real Estate in Bengaluru',
    seoDescription:
      'Learn how Propz Realty helps Bengaluru home buyers with transparent listings, private advisory, and direct developer access.',
    canonicalUrl: 'https://propzrealty.in/about',
    ctaText: 'Explore projects',
    ctaLink: '/projects',
  }),
  'why-propz': normalizeContent({
    eyebrow: 'Trusted by 500+ home buyers',
    title: 'Stop Guessing. Start Knowing.',
    subtitle: 'Private property advisory for Bengaluru — clarity before you visit.',
    body: '',
    seoTitle: 'Why Propz Realty | Private Property Advisory in Bengaluru',
    seoDescription:
      'See why Bengaluru buyers choose Propz Realty for personalized matches, legal clarity, and guided site visits.',
    canonicalUrl: 'https://propzrealty.in/why-propz',
    ctaText: 'Talk to an advisor',
    ctaLink: '/why-propz',
  }),
  contact: normalizeContent({
    eyebrow: 'Contact',
    title: 'Get in touch',
    subtitle: 'Reach Propz Realty for project details, site visits, and private advisory.',
    body: 'Our team responds during business hours. Prefer WhatsApp or a call for the fastest response.',
    seoTitle: 'Contact Propz Realty | Bengaluru',
    seoDescription: 'Contact Propz Realty for verified Bengaluru projects, site visits, and buyer advisory.',
    canonicalUrl: 'https://propzrealty.in/contact',
    ctaText: 'Browse projects',
    ctaLink: '/projects',
  }),
  'privacy-policy': normalizeContent({
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    subtitle: 'Last updated: June 2026',
    body: `## Scope
This Privacy Policy explains how Propz Realty ("we", "us") collects, uses, stores, and protects personal data when you use our website, submit forms, schedule site visits, or communicate with us. This notice is provided in accordance with India's Digital Personal Data Protection Act, 2023 (DPDP Act) and applicable rules.

## Who This Applies To
Our services are intended for adults (18 years and above). We do not knowingly collect personal data from children without verifiable parental consent.

## Information We Collect
We may collect personal details such as your name, phone number, email address, location preferences, budget, shortlisted projects, and visit booking details. We may also collect technical data such as IP address, browser type, device details, and usage events for analytics and security.

## Lawful Basis and Consent
We process personal data based on your consent (for example, when you submit a lead form or accept our privacy notice), and where necessary to provide services you request (such as coordinating a site visit). Marketing analytics cookies (Google Tag Manager, Meta Pixel) are loaded only after you choose "Accept analytics" in our cookie banner. Essential cookies required for sign-in and core site functionality may be used without separate consent.

## How We Use Information
We use your data to provide requested services, share project information, coordinate site visits, improve platform performance, prevent misuse, and communicate relevant updates. We may also use aggregated and non-identifiable data for reporting and service improvement.

## Sharing of Data
We may share relevant details with developers or channel partners only as needed to fulfil your enquiry or site visit. We do not sell personal data. Service providers that support hosting, messaging, analytics, or security may process data under contractual safeguards.

## Data Retention
We retain personal data only as long as needed for the purposes described in this policy, or as required by law. You may request deletion subject to legal and operational requirements.

## Security
We apply reasonable technical and organisational measures to protect personal data. No method of transmission or storage is completely secure; please use strong credentials and contact us if you suspect unauthorised access.

## Your Rights
Subject to applicable law, you may request access, correction, or erasure of your personal information, withdraw consent where processing is consent-based, and nominate another person to exercise your rights in certain circumstances. You may also opt out of certain communications.

## Grievance Redressal
For privacy-related requests or complaints, contact our grievance contact at the email shown on this website. We aim to acknowledge requests within seven (7) working days and resolve them within thirty (30) days, or as required under applicable law.

## Policy Updates
We may revise this policy periodically. Updated versions will be posted on this page with the revised date.

## Contact
Propz Realty — privacy and data requests: use the contact email published on this website.`,
    seoTitle: 'Privacy Policy | Propz Realty',
    seoDescription:
      'Read how Propz Realty collects, uses, and protects personal information when you browse listings, submit leads, and book site visits.',
    canonicalUrl: 'https://propzrealty.in/privacy-policy',
  }),
  terms: normalizeContent({
    eyebrow: 'Legal',
    title: 'Terms & Conditions',
    subtitle: 'Last updated: July 2026',
    body: `## Agreement
By accessing or using the Propz Realty website and related services, you agree to these Terms & Conditions. If you do not agree, please discontinue use of the site.

## Services
Propz Realty provides an independent real estate discovery and advisory platform. We act as a channel partner for developers and are not the owner or developer of listed projects unless explicitly stated.

## Accuracy of Information
Project details, pricing, availability, and amenities are provided by developers or third parties and may change without notice. You are responsible for verifying all information directly with the relevant developer before making decisions.

## User Conduct
You agree not to misuse the website, submit false information, attempt unauthorised access, or interfere with platform operations.

## Intellectual Property
Website content, branding, and materials are owned by Propz Realty or licensors. You may not copy or redistribute content without permission.

## Limitation of Liability
To the fullest extent permitted by law, Propz Realty is not liable for losses arising from reliance on listing information, third-party services, or decisions made after using this platform.

## Governing Law
These terms are governed by the laws of India. Courts in Bengaluru, Karnataka shall have exclusive jurisdiction, subject to applicable law.

## Contact
For questions about these terms, contact us using the details on the Contact page.`,
    seoTitle: 'Terms & Conditions | Propz Realty',
    seoDescription: 'Read the Propz Realty terms of use for the website, listings, and advisory services.',
    canonicalUrl: 'https://propzrealty.in/terms',
  }),
  disclaimer: normalizeContent({
    eyebrow: 'Legal',
    title: 'Disclaimer',
    subtitle: 'Last updated: April 2026',
    body: `Propz Realty is an independent real estate platform and acts as a channel partner for various developers. We are not the official developers or owners of the listed projects.

All project details are provided by developers and may change without notice. Users are advised to verify all information directly with the respective developers before making any decisions.

Propz Realty is not responsible for any discrepancies or losses arising from the use of this information.`,
    seoTitle: 'Disclaimer | Propz Realty',
    seoDescription:
      'Read the Propz Realty disclaimer about listing information, pricing updates, third-party content, and user responsibilities.',
    canonicalUrl: 'https://propzrealty.in/disclaimer',
  }),
  'thank-you': normalizeContent({
    title: 'Thank you',
    subtitle:
      'This page opens after a successful site visit booking. If you landed here directly, continue browsing projects below.',
    bookingTitle: 'Visit booked',
    bookingSubtitle: "We'll contact you shortly to confirm your visit.",
    ctaText: 'Browse projects',
    ctaLink: '/projects',
    seoTitle: 'Thank you | Propz Realty',
    seoDescription: 'Your site visit request was received. Our team will contact you shortly.',
    canonicalUrl: 'https://propzrealty.in/thank-you',
    noindex: true,
  }),
  'not-found': normalizeContent({
    eyebrow: '404',
    title: 'Page not found',
    subtitle: 'The page you are looking for does not exist or has been moved.',
    ctaText: 'Back to Home',
    ctaLink: '/',
    seoTitle: 'Page not found | Propz Realty',
    seoDescription: 'The page you are looking for does not exist on Propz Realty.',
    noindex: true,
  }),
};

const getDefaultContent = (key) => normalizeContent(DEFAULT_CONTENTS[key] || emptyContent());

module.exports = {
  PAGE_KEYS,
  PAGE_META,
  emptyContent,
  normalizeContent,
  getDefaultContent,
  DEFAULT_CONTENTS,
};
