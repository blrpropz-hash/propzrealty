const SITE = String(process.env.SITE_URL || 'https://propzrealty.in').replace(/\/+$/, '');

const BHKS = ['1', '2', '3', '4'];

const AREA_SLUGS = [
  { slug: 'whitefield', label: 'Whitefield' },
  { slug: 'sarjapur-road', label: 'Sarjapur Road' },
  { slug: 'north-bangalore', label: 'North Bangalore' },
  { slug: 'devanahalli', label: 'Devanahalli' },
  { slug: 'hoskote', label: 'Hoskote' },
  { slug: 'kanakapura-road', label: 'Kanakapura Road' },
  { slug: 'kumbalgodu', label: 'Kumbalgodu' },
  // "sarjapur" is the same corridor as "sarjapur-road" — do not seed a duplicate locality.
];

const PROPERTY_TYPES = [
  { typeSlug: 'flats', propertyType: 'apartment', labelPlural: 'Flats' },
  { typeSlug: 'apartments', propertyType: 'apartment', labelPlural: 'Apartments' },
  { typeSlug: 'villas', propertyType: 'villa', labelPlural: 'Villas' },
];

const FEATURED_SLUGS = new Set([
  '2-bhk-flats-in-bangalore',
  '3-bhk-flats-in-bangalore',
  '2-bhk-flats-in-whitefield',
  '3-bhk-apartments-in-bangalore',
  'villas-in-bangalore',
  'new-apartments-in-bangalore',
]);

/** Default SEO landing pages (92) — used for seeding and build-time fallback. */
function buildDefaultSeoListings() {
  const listings = [];

  const pushListing = (entry) => {
    if (listings.some((l) => l.slug === entry.slug)) return;
    listings.push({
      ...entry,
      featured: FEATURED_SLUGS.has(entry.slug),
      isPublished: true,
      sortOrder: listings.length,
    });
  };

  for (const bhk of BHKS) {
    for (const pt of PROPERTY_TYPES) {
      if (pt.typeSlug === 'apartments' && bhk !== '2' && bhk !== '3') continue;

      const citySlug = `${bhk}-bhk-${pt.typeSlug}-in-bangalore`;
      const cityH1 = `${bhk} BHK ${pt.labelPlural} in Bangalore`;
      pushListing({
        slug: citySlug,
        bhk,
        propertyType: pt.propertyType,
        areaSlug: null,
        areaLabel: null,
        title: `${cityH1} | Propz Realty`,
        description: `Explore ${bhk} BHK ${pt.labelPlural.toLowerCase()} in Bangalore — verified projects, prices, floor plans, and book a guided site visit with Propz Realty.`,
        h1: cityH1,
        intro: `Browse ${bhk} BHK ${pt.labelPlural.toLowerCase()} across Bengaluru from top developers. Compare pricing, possession timelines, and amenities — then book a free site visit.`,
      canonicalUrl: `${SITE}/${citySlug}`,
      seoKeywords: `${bhk} bhk ${pt.labelPlural.toLowerCase()} bangalore, ${pt.labelPlural.toLowerCase()} in bangalore, propz realty`,
    });

      for (const area of AREA_SLUGS) {
        const slug = `${bhk}-bhk-${pt.typeSlug}-in-${area.slug}`;
        if (pt.typeSlug === 'apartments' && bhk !== '2' && bhk !== '3') continue;
        const h1 = `${bhk} BHK ${pt.labelPlural} in ${area.label}`;
        pushListing({
          slug,
          bhk,
          propertyType: pt.propertyType,
          areaSlug: area.slug,
          areaLabel: area.label,
          title: `${h1} | Propz Realty`,
          description: `Find ${bhk} BHK ${pt.labelPlural.toLowerCase()} in ${area.label}, Bangalore. View new launches, ready homes, price ranges, and book a site visit.`,
          h1,
          intro: `Discover ${bhk} BHK ${pt.labelPlural.toLowerCase()} in ${area.label} — curated projects with RERA details, configuration options, and expert assistance for site visits.`,
        canonicalUrl: `${SITE}/${slug}`,
        seoKeywords: `${bhk} bhk ${pt.labelPlural.toLowerCase()} ${area.label.toLowerCase()}, ${pt.labelPlural.toLowerCase()} in ${area.label}, apartments ${area.label}`,
      });
    }
  }
}

  pushListing({
    slug: 'new-apartments-in-bangalore',
    bhk: null,
    propertyType: 'apartment',
    areaSlug: null,
    areaLabel: null,
    title: 'New Apartments in Bangalore | Propz Realty',
    description:
      'Explore new apartment projects in Bangalore — launches, under construction, and ready-to-move homes with Propz Realty.',
    h1: 'New Apartments in Bangalore',
    intro:
      'Browse new apartment projects across Bengaluru with transparent pricing, developer details, and guided site visits.',
  canonicalUrl: `${SITE}/new-apartments-in-bangalore`,
  seoKeywords: 'new apartments bangalore, new launches bengaluru, under construction flats bangalore',
});

  pushListing({
    slug: 'villas-in-bangalore',
    bhk: null,
    propertyType: 'villa',
    areaSlug: null,
    areaLabel: null,
    title: 'Villas in Bangalore | Propz Realty',
    description: 'Premium villa projects in Bangalore — compare locations, plot sizes, prices, and book a site visit.',
    h1: 'Villas in Bangalore',
    intro: 'Explore villa communities across Bengaluru from trusted developers. Compare configurations and schedule your visit.',
  canonicalUrl: `${SITE}/villas-in-bangalore`,
  seoKeywords: 'villas in bangalore, villa projects bengaluru, premium villas bangalore',
});

  return listings;
}

module.exports = { buildDefaultSeoListings, FEATURED_SLUGS };
