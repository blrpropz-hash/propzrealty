/**
 * Import Google Doc write-ups for Propz project pages.
 *
 * Usage (from server/):
 *   node scripts/importFourGoogleDocProjects.js
 *   node scripts/importFourGoogleDocProjects.js sarang euphoria
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const { applyGoogleDocProjectUpdate } = require('../lib/applyGoogleDocProjectUpdate');

const PROJECTS = {
  evergreen: {
    lookupSlug: 'evergreen-at-prestige-raintree-park',
    newSlug:
      'prestige-evergreen-raintree-park-1bhk-2bhk-3bhk-4bhk-apartments-whitefield-main-road-varthur-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1mACQ0vGG3xg9qQM4QXqlzrKO08kXduqzWOOkYmYpPWQ/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Prestige Evergreen at Raintree Park by Prestige Group Whitefield, Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: 'Premium 1, 2, 3 & 4 BHK Apartments Whitefield | Prestige Evergreen',
    seoDescription:
      'Prestige Evergreen @ Raintree Park – 1 to 4 BHK apartments on Whitefield Main Road, Varthur. 13 towers, 45+ amenities, possession June 2030. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Prestige Evergreen Raintree Park Whitefield',
      '1 BHK 2 BHK 3 BHK 4 BHK apartments Varthur',
      'Prestige Raintree Park township Whitefield Main Road',
      'Apartments near ITPL Whitefield EPIP Zone',
      'New launch apartments near Hopefarm Junction',
      'Prestige Evergreen lagoon pool amenities',
      'Under construction apartments Whitefield 2030 possession',
      'Prestige Group Varthur apartments',
      'Prestige Evergreen floor plan price',
      'Apartments near Manipal Hospital Whitefield',
      'Prestige Evergreen RERA PRM/KA/RERA/1251/446/PR/010126/008374',
      'Investment apartments Whitefield IT Corridor',
      'Forest trail lagoon landscape apartments Bangalore',
    ],
    developer: 'Prestige Estates Projects Limited',
    sections: {
      faqIntro: 'FAQs — Prestige Evergreen @ Raintree Park',
      about: {
        title:
          'Project Details of Premium 1, 2, 3 & 4 BHK Apartments by Prestige Evergreen at Raintree Park near Varthur Road Whitefield Bangalore',
        lead: 'Where Every Day Feels Like Living in a Forest — At the Heart of the Whitefield IT Corridor',
        body: `**Evergreen at Raintree Park** by Prestige Group is a premium housing enclave within the integrated community of **Prestige Raintree Park**, located on SH 35, Whitefield Main Road, Varthur, Bengaluru – 560087. Evergreen by **Prestige Estates Projects Limited** comprises **1, 2, 3 & 4 BHK luxury apartments** across 13 towers (G+19 floors) within five landscaped buildings. The project is based around a dense forest trail and lagoon landscape theme — a distinctive break from the familiar high-rise norm in the Whitefield corridor.

This luxurious residential township has 2,000 thoughtfully planned high-rise homes sprawled across beautifully landscaped grounds. The scheme comprises **1, 2, 3 and 4 BHK flats** with open views, large windows, oversized balconies and a spacious central courtyard.

**Prestige Evergreen** is unique in offering such a large configuration spectrum — from efficient 1 BHK studio-style homes to spacious 4 BHK residences — catering to IT professionals, nuclear families and larger households.

The project is strategically located for seamless access to East Bangalore apartments along the **Whitefield IT Corridor**, ITPL, EPIP Zone and Outer Ring Road tech parks. Varthur has emerged as one of East Bangalore's most desired residential micro-markets — centrally placed between Marathahalli and Hopefarm Junction with improving metro and highway connectivity.

**RERA:** PRM/KA/RERA/1251/446/PR/010126/008374 | **Possession:** June 2030 | Under construction with strong pre-delivery appreciation potential in one of Whitefield's most active corridors.`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing',
        lead: 'Prestige Evergreen — 1, 2, 3 & 4 BHK at Raintree Park, Whitefield',
        body: `**Prestige Evergreen @ Raintree Park** offers **1 BHK, 2 BHK, 3 BHK, 3 BHK + Study, and 4 BHK** homes across 13 towers within the Prestige Raintree Park township on Whitefield Main Road, Varthur.

**Indicative unit sizes & prices (as of Apr 2026)**

• 1 BHK — 659–976 sq. ft. — from **₹1.43 Cr+**
• 2 BHK — 1,174–1,526 sq. ft. — from **₹1.65 Cr+**
• 3 BHK — 1,461–2,037 sq. ft. — from **₹2.06 Cr+**
• 3 BHK + Study — 1,991–2,037 sq. ft. — from **₹2.75 Cr+**
• 4 BHK — 2,271–2,513 sq. ft. — from **₹3.12 Cr+**

**Other charges:** BESCOM & BWSSB @ ₹150/sq. ft., Documentation @ ₹25,000, Generator @ ₹85/sq. ft., Advance CAM for 24 months @ ₹110/sq. ft., Maintenance Corpus @ ₹60/sq. ft. GST, stamp duty and registration are extra as per government norms. Contact Propz for current pricing and inventory.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle',
        lead: 'Curated Spaces for Inspired Living at Prestige Evergreen @ Raintree Park',
        body: `Evergreen's master plan centers around a nature-immersive landscape featuring **45+ curated outdoor elements** — an intentional break from the typical podium-amenity model.

The centrepiece is a multi-pool aquatic zone comprising **The Lagoon**, an infinity lap pool, a relaxation pool, kids' pool, water play areas, a sun deck and sunken deck — a resort-style water experience within the township. A **Rain Tree Grove Trail** and dense forest zone differentiate the project from traditional apartments near Varthur.

**Sports & fitness:** tennis court, padel court, pickleball court, basketball court, cricket practice pitch and fitness stations.

**Social spaces:** central lawn, forest pavilion, Rain Tree pavilion with dry F&B provision, lookout point, sculpture gardens, lawn maze, cabanas and water lily garden. Arrivals terrace garden, lagoon pavilion and sculpture mounds lend a curated resort treatment to common areas rarely seen in under-construction apartments near Whitefield.

Dense forest pockets, water bodies and green corridors between towers provide a cohesive ground-floor experience that sets **Evergreen Raintree Park** apart from traditional high-rise developments on Whitefield Main Road.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Connected to Everything That Matters',
        body: `**Prestige Evergreen @ Raintree Park** sits between Marathahalli (ORR) and the Hopefarm Junction corridor on SH 35, Whitefield Main Road, Varthur, Bengaluru – 560087.

**Connectivity:** ITPL Whitefield ~10–12 minutes | EPIP Zone under 15 minutes | ORR at Marathahalli ~20–25 minutes | Hopefarm Junction ~15 minutes. The upcoming metro line extension towards Whitefield adds long-term commute value.

**Healthcare:** Manipal Hospital Whitefield and Vydehi Hospital within 15–20 minutes. Aster CMI and Sakra World Hospital accessible via ORR.

**Schools:** Whitefield Global School, DPS Whitefield and VIBGYOR Whitefield within a 20-minute radius.

**Retail:** Nexus Shantiniketan Mall and Forum Shantiniketan are the nearest shopping destinations.`,
      },
      developer: {
        title: 'About Prestige Estates Projects Limited',
        body: `**Prestige Estates Projects Limited** is one of India's leading diversified developers, headquartered at Prestige Falcon Towers, Brunton Road, Bengaluru. Established in 1986, the Group has completed over 300 successful projects across homes, offices, malls, hotels, interiors and warehousing — in Bengaluru, Chennai, Hyderabad, Mumbai, Goa, Kerala, Mangaluru, Delhi-NCR, Ahmedabad and Dubai.

Prestige has one of the highest brand-trust scores in Bengaluru's residential market with consistent on-time delivery and CREDAI affiliation (DA1+ developer rating). **Evergreen** is the residential cluster within the flagship **Prestige Raintree Park** township — targeting end-users and investors seeking apartments near the Whitefield IT Corridor with township-scale amenities.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Prestige Evergreen at Raintree Park** has three key differentiators: the township it sits within (consolidating amenity, green cover and social infrastructure impossible in a standalone project), breadth of configurations (1–4 BHK across multiple buyer profiles), and **Prestige Group** — one of Bengaluru's most credible brands for on-time delivery.

The water-and-forest landscape concept, with **The Lagoon** as a unique highlight, sets this apart from typical gym-pool-clubhouse solutions in under-construction apartments around Hopefarm Junction.

**Caveat:** possession is June 2030 — buyers must be comfortable with a multi-year construction hold. Peak-hour traffic on the Varthur–Whitefield Main Road stretch towards Marathahalli and Brookefield is worth factoring in. Visit the site with Propz to experience the township scale and track Raintree Park progress.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where is Prestige Evergreen @ Raintree Park located?',
        answer:
          'Located at SH 35, Whitefield Main Road, Varthur, Bengaluru – 560087. Just 10–15 minutes from ITPL and the Whitefield EPIP Zone, 20–25 minutes to ORR (Marathahalli) and decent access to Hopefarm Junction in around 15 minutes — among the best located new launch apartments near Whitefield.',
      },
      {
        question: 'What configurations and prices are available at Prestige Evergreen?',
        answer:
          '1 BHK (659–976 sq. ft., ₹1.43 Cr+), 2 BHK (1,174–1,526 sq. ft., ₹1.65 Cr+), 3 BHK (1,461–2,037 sq. ft., ₹2.06 Cr+), 3 BHK + Study (1,991–2,037 sq. ft., ₹2.75 Cr+), and 4 BHK (2,271–2,513 sq. ft., ₹3.12 Cr+). Prices as of Apr 2026; other charges apply. Contact Propz for current stock.',
      },
      {
        question: 'What is the possession date for Prestige Evergreen?',
        answer:
          'Possession on intimation: June 2030. RERA: PRM/KA/RERA/1251/446/PR/010126/008374.',
      },
      {
        question: 'What amenities are available at Prestige Evergreen @ Raintree Park?',
        answer:
          '45+ landscape amenities including The Lagoon, infinity lap pool, relaxation pool, kids pool, water play area, Rain Tree Grove Trail, dense forest zone, tennis, padel, pickleball, basketball, cricket practice pitch, fitness station, forest pavilion, central lawn, cabanas, sculpture garden, lawn maze and Rain Tree pavilion with dry F&B — all within the Raintree Park township.',
      },
      {
        question: 'Which hospitals and schools are near Prestige Evergreen?',
        answer:
          'Manipal Hospital Whitefield and Vydehi Hospital within 15–20 minutes. Aster CMI and Sakra World Hospital via ORR. Whitefield Global School, DPS Whitefield and VIBGYOR Whitefield within 20 minutes.',
      },
      {
        question: 'What is the broader Prestige Raintree Park township?',
        answer:
          'Prestige Raintree Park is Prestige Group\'s flagship integrated township on Whitefield Main Road, Varthur. Besides Evergreen\'s 1–4 BHK homes, the township includes premium towers with 3 BHK Regalia, 4 BHK Imperia, 4 BHK Infinia and 5 BHK Aurum Suite configurations.',
      },
    ],
  },

  capitol: {
    lookupSlug: 'sumadhura-capitol-residences',
    newSlug:
      'sumadhura-capitol-residences-3bhk-4bhk-apartments-at-hopefarm-junction-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1qCk1PMv4KMZRZY3L3AEvSQdeFY6BqDfxzdeSWV482Cg/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Sumadhura Capitol Residences by Sumadhura Group at Hopefarm Whitefield, Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: '1, 2, 3 & 4 BHK Luxury Apartments at Hope Farm Junction | Sumadhura Capitol Residences',
    seoDescription:
      'Sumadhura Capitol Residences – Luxury 1, 2, 3 & 4 BHK apartments at Hope Farm Junction, Whitefield. 368 units, 73% open spaces, Dec 2027 possession. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Sumadhura Capitol Residences Hope Farm Junction',
      '3 BHK 4 BHK luxury apartments Whitefield',
      'Low density luxury apartments near ITPL',
      'Sumadhura Group Capitol Residences Whitefield',
      'Apartments opposite ITPL Hopefarm',
      '73 percent open space apartments Whitefield',
      'Sumadhura Capitol floor plan price',
      'Luxury apartments near Hopefarm Junction metro',
      'Sumadhura Capitol Residences Dec 2027 possession',
      'Premium apartments Whitefield Hopefarm corridor',
      'TOTO Grohe fittings apartments Whitefield',
      'Sumadhura Capitol Residences amenities clubhouse',
    ],
    developer: 'Sumadhura Infracon Pvt. Ltd.',
    sections: {
      faqIntro: 'FAQs — Sumadhura Capitol Residences',
      about: {
        title:
          'Project Details of Sumadhura Capitol Residences for premium 1, 2, 3 & 4 BHK apartments at Hope Farm Junction, Whitefield, Bangalore',
        lead: 'Where Luxury Meets the Pulse of Whitefield',
        body: `**Sumadhura Capitol Residences** is a luxury **3 & 4 BHK** residential project by **Sumadhura Group** over 4.1 acres at **Hope Farm Junction** — in the centre of Whitefield, East Bengaluru. Capitol Residences is a 4-tower development (3B + G + 15 floors) with just **368 exclusive units** — an exceedingly rare low-density offering at this address.

Designed around **73% open spaces** and landscaping by renowned architects, Sumadhura Capitol Residences is breezy, private and resort-like. The design avoids towers facing each other — a decision that creates genuine comfort and privacy.

Capitol Residences is an upscale **3 BHK and 4 BHK** project with decent-sized configurations for high-end homebuyers along Whitefield's IT corridor.

The project sits at the intersection of Whitefield Main Road, Hoskote Road, ECC Road and Kadugodi — one of the best-connected addresses for professionals at ITPL, EPIP Zone or Hoodi. **Possession from December 2027** onwards.`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing at Sumadhura Capitol Residences',
        lead: 'Sumadhura Capitol — 3 & 4 BHK at Hope Farm Junction, Whitefield',
        body: `**Indicative configurations & pricing**

• 3 BHK Smart — 1,635 sq. ft. — **₹2.70 Cr onwards**
• 3 BHK Smart — 1,810 sq. ft. — **₹2.70 Cr onwards**
• 3 BHK Classic — 1,825–1,860 sq. ft. — **₹2.70 Cr onwards**
• 4 BHK Smart — ~2,135 sq. ft. — **Price on request**

*Price includes Basic Price, Car Parking & Clubhouse Charges. GST, Maintenance Deposit, Legal Charges, BWSSB & BESCOM, Preferred Location Charges, Stamp Duty & Registration are extra.*

The 3 BHK Smart variants span 1,635–2,115 sq. ft., while the 3 BHK Classic sits at 1,825–1,860 sq. ft. with enhanced finishes. The 4 BHK Smart at ~2,135 sq. ft. suits larger families seeking luxury near ITPL and Hopefarm Junction without high-density tradeoffs.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle at Capitol Residences',
        lead: 'Luxury Amenities, Limitless Comfort',
        body: `**Sumadhura Capitol Residences** clubhouse includes a fully-equipped gymnasium, swimming pool, indoor games zone, meditation and yoga area, multipurpose party hall, amphitheatre, jogging track, sports courts, kids play space and dog park with abundant green areas.

**Premium specifications:** laminated wooden flooring in master bedroom, living and dining; 800×800 mm vitrified tiles; TOTO or Grohe sanitary fittings; 8-foot African teakwood main door with biometric locks; aluminium glazed windows; touch-panel home automation for living room and master bedroom — delivered at the ₹2.70 Cr price point.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Well Connected. Perfectly Positioned.',
        body: `**Sumadhura Capitol Residences** is at Hope Farm Junction, Whitefield — opposite ITPL. Site address: Sy. No. 14, 152 & 158, Pattandur Agrahara Village, behind Sumadhura Capitol Towers, K.R. Puram, Bengaluru 560066.

ITPL and EPIP Zone are minutes away with direct access to Kadugodi, Hoodi, ECC Road and Hoskote Road. Multiple **Whitefield Metro** stations are within easy reach.

**Healthcare:** Manipal Hospital, Vydehi Hospital and Aster Hospital across the Whitefield belt.

**Schools:** DPS Whitefield, Whitefield Global School and several CBSE and international schools nearby.`,
      },
      developer: {
        title: 'About Sumadhura Infracon Pvt. Ltd.',
        body: `**Sumadhura Infracon Pvt. Ltd.** is one of South India's leading builders with over two decades of residential and commercial delivery across Bangalore and Hyderabad. The developer has **45+ delivered projects** totalling 8 Million+ sq. ft., with approximately 16 Million sq. ft. under construction.

Sumadhura's portfolio commands strong presence in Whitefield and K.R. Puram. **Capitol Residences** is their latest statement project on the Whitefield–Hopefarm corridor for premium homebuyers.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Sumadhura Capitol Residences** makes a conscious premium bet: 368 units across 4.1 acres (73% open space, no opposing towers) — uncommon at this price and location in Whitefield. The specification sheet — 8-foot teakwood biometric doors, TOTO/Grohe fittings, laminated wood flooring and touch home automation — is genuinely premium for the ₹2.70 Cr bracket.

The Hopefarm–Whitefield corridor has steady appreciation driven by ITPL, EPIP Zone and Hoodi demand, with metro expansion as a longer-term tailwind.

**Practical note:** peak-hour congestion at Hope Farm Junction is well reported. Metro commuters, flexible-hour workers or those within Whitefield's internal circulation are less affected. Visit with Propz during peak hours to assess commute impact.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where exactly is Sumadhura Capitol Residences located?',
        answer:
          'At Hope Farm Junction, Whitefield, Bengaluru — opposite ITPL. Site: Sy. No. 14, 152 & 158, Pattandur Agrahara Village, behind Sumadhura Capitol Towers, K.R. Puram, Bengaluru 560066.',
      },
      {
        question: 'What are the available configurations and prices at Capitol Residences?',
        answer:
          '3 BHK Smart (1,635–2,115 sq. ft.) and 3 BHK Classic (1,825–1,860 sq. ft.) from ₹2.70 Crore onwards, and 4 BHK Smart at ~2,135 sq. ft. Pricing excludes GST, stamp duty and registration.',
      },
      {
        question: 'When is possession for Capitol Residences?',
        answer: 'Possession is scheduled from December 2027 onwards.',
      },
      {
        question: 'How many units and towers does the project have?',
        answer:
          '368 units across 3 towers (3 basements + Ground + 15 floors) on 4.1 acres — one of the lower-density luxury projects in the Whitefield belt.',
      },
      {
        question: 'Which hospitals and schools are near the project?',
        answer:
          'Manipal Hospital, Vydehi Hospital and Aster Hospital within the Whitefield corridor. DPS Whitefield and Whitefield Global School among nearby schools.',
      },
      {
        question: 'Is Sumadhura Capitol Residences close to Whitefield Metro?',
        answer:
          'Yes — multiple Whitefield Metro stations are within close reach of Hopefarm Junction, providing a practical alternative for IT professionals on the Whitefield–ITPL–Hoodi corridor.',
      },
    ],
  },

  parkshire: {
    lookupSlug: 'godrej-parkshire',
    newSlug: 'godrej-parkshire-2bhk-and-3bhk-apartments-on-whitefield-hoskote-road-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1bgzgMT7sBo1enUMwM1P2C_hVIZ3GpJ68_nzi5yNnfaI/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Godrej Parkshire by Godrej Properties near Whitefield-Hoskote Road, Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: 'Buy 2 & 3 BHK Apartments at Godrej Parkshire Whitefield Hoskote',
    seoDescription:
      'Explore 2 & 3 BHK Premium & Luxe apartments at Godrej Parkshire on Whitefield-Hoskote Road, Bangalore. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Godrej Parkshire Whitefield Hoskote Road',
      '2 BHK 3 BHK Premium Luxe apartments Hosakote',
      'Born Green Godrej Properties East Bangalore',
      'Apartments near ITPB Whitefield',
      'Godrej Parkshire floor plan price',
      'Senior Circle amenities Godrej Parkshire',
      'Apartments near Hope Farm Junction STRR',
      'Godrej Parkshire RERA PRM/KA/RERA/1250/304/PR/090126/008393',
      'Premium flats for sale near Whitefield IT Corridor',
      '3 BHK apartments Hoskote Taluk Bengaluru',
      'Godrej Parkshire clubhouse 32500 sq ft',
      'Green residential community Whitefield Hoskote',
    ],
    developer: 'Godrej Properties',
    sections: {
      faqIntro: 'FAQs — Godrej Parkshire',
      about: {
        title:
          'Project Details of Godrej Parkshire 2 & 3 BHK Apartments on Whitefield-Hoskote Road, Bangalore',
        lead: 'Built Modern. Born Green.',
        body: `**Godrej Parkshire** by **Godrej Properties** is a premium residential community on Whitefield-Hoskote Road at Sarkariguttahalli Village, Hosakote — one of East Bangalore's fastest growing corridors. The project offers spacious **2 BHK & 3 BHK** flats with excellent connectivity to Old Madras Road, Hope Farm Junction, Whitefield Main Road, ITPB, EPIP Zone and Satellite Town Ring Road (STRR).

Set in **6.5 acres** of verdant surroundings, Godrej Parkshire follows the **"Born Green"** philosophy — homes built alongside nature. The project features **39 curated lifestyle amenities** including a **32,500 sq. ft. clubhouse** and expansive green spaces.

Strategically located near leading schools, hospitals (Manipal, Vydehi, Aster) and Whitefield Metro Station within ~5 km, plus key shopping and IT parks — a balanced address for working professionals and families seeking premium flats near the Whitefield IT Corridor.`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing',
        lead: 'Godrej Parkshire — 2 & 3 BHK Premium & Luxe Apartments, Whitefield-Hoskote',
        body: `Godrej Parkshire offers two product lines — **Premium** and **Luxe** — in **2 BHK & 3 BHK** formats with floor plans optimised for natural light, ventilation and functional living.

**Indicative configurations & pricing (FY 2026–27 Q1)**

• 2 BHK Premium — 1,095 sq. ft. SBA — **₹1.30–1.35 Cr** (All Inclusive)
• 2 BHK Luxe — 1,224 sq. ft. SBA — **₹1.43–1.49 Cr** (All Inclusive)
• 2 BHK Luxe — 1,228 sq. ft. SBA — **₹1.46–1.59 Cr** (All Inclusive)
• 3 BHK Premium — 1,616–1,634 sq. ft. SBA — **₹1.81–2.05 Cr** (All Inclusive)
• 3 BHK Luxe — 1,750 sq. ft. SBA — **₹1.98–2.14 Cr** (All Inclusive)
• 3 BHK Luxe — 1,803 sq. ft. SBA — **₹1.96–2.147 Cr** (All Inclusive)

All pricing includes car parking, GST, advance maintenance and corpus fund. Stamp duty and registration are extra. Contact Propz for unit availability, location charges and detailed cost sheet.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle',
        lead: 'All indulgence you want among all this greenery you need',
        body: `Godrej Parkshire's amenity ecosystem is designed around **five lifestyle circles**:

**Active Circle** — swimming pool, gym, squash, paddle, pickleball, tennis, futsal, basketball, beach volleyball, cricket practice nets, jogging/walking track, bicycle track, outdoor gym, skating arena.

**Social Circle** — Oasis Spa and Salon, café, mini theatre, party lawn, garden arena.

**Evergreen Circle** — peace corner, butterfly park, garden trail, greenscape skywalk, aromatic garden, avian sanctuary.

**Junior Circle** — children's fun zone, crèche, toddlers' zone, cognitive play zone, kids jungle gym.

**Senior Circle** — foot reflexology walkway, yoga and fitness lawn, seniors' wellness labyrinth, seniors' pavilions, meditation deck, outdoor gym.

Co-working spaces and outdoor nature work pods add a unique lifestyle-productivity blend.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Strategically located on Whitefield-Hoskote Road near Hope Farm Junction',
        body: `**Godrej Parkshire** is on Whitefield-Hoskote Road with strong East Bangalore connectivity.

**Road access:** Old Madras Road ~7 min | STRR ~10 min | Hoskote Industrial Area ~16 min | Hope Farm Junction ~20 min | Whitefield Main Road ~22 min.

**Transit:** Whitefield Metro Station and Whitefield Railway Station ~22 min.

**IT parks:** Bearys Global Research Triangle (15 min), Brigade Signature Towers (16 min), ITPB (24 min), ITPL (25 min), RMZ Infinity (28 min), Bagmane WTC (30 min), EPIP Zone (30 min).

**Healthcare:** Siliconcity Hospital (7 min), Sathya Sai Hospital (16 min), East Point Hospital (20 min), Manipal/Vydehi/Aster (24 min).

**Schools:** DPS (8 min), Winmore Academy (9 min), Polaris International (10 min), NPS (22 min).

**Retail:** Orion Uptown Mall (12 min), Nexus Shantiniketan (28 min), Phoenix Marketcity (28 min).`,
      },
      developer: {
        title: 'About Godrej Properties',
        body: `**Godrej Properties** is a leading Indian real estate developer and part of the **Godrej Group** — a trusted name for over 127 years. Known for design quality, environmental sensitivity and timely delivery across premium residential markets.

**Godrej Parkshire** is RERA registered (PRM/KA/RERA/1250/304/PR/090126/008393) and complements Godrej's East Bangalore portfolio including Godrej Splendour, Godrej Woodscape, Godrej United and Godrej Air. Propz Realty partners with verified developer channels for site visits and purchase advisory.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Godrej Parkshire** is among the better-designed green residential communities on Whitefield–Hoskote Road today — **Godrej Properties** brand credibility, 6.5 acres of curated greens, a 32,500 sq. ft. clubhouse, 39 amenities across five lifestyle circles, and competitive entry pricing from ~₹1.30 Cr make it compelling for buyers seeking premium 2 BHK or 3 BHK near Whitefield.

For a nature-immersed, well-connected East Bangalore address from a reputed developer with strong long-term appreciation potential, Propz Realty recommends a site visit to experience the Born Green ecosystem firsthand.`,
      },
    },
    addonFaqs: [
      {
        question: 'Is Godrej Parkshire a good option for apartments near Whitefield Bangalore?',
        answer:
          'Yes. Positioned ~8 km from ITPB with strong connectivity to Whitefield, Hope Farm Junction and STRR. Premium 2 BHK and 3 BHK homes on 6.5 acres — compelling for end-users and investors in East Bangalore.',
      },
      {
        question: 'What configurations are available in Godrej Parkshire?',
        answer:
          '2 BHK Premium (1,095 sq. ft.), 2 BHK Luxe (1,224–1,228 sq. ft.), 3 BHK Premium (1,616–1,634 sq. ft.) and 3 BHK Luxe (1,750–1,803 sq. ft.) configurations.',
      },
      {
        question: 'How much do apartments cost at Godrej Parkshire?',
        answer:
          'For FY 2026–27 Q1, prices range from ₹1.30 Cr (2 BHK Premium) to ₹2.147 Cr (3 BHK Luxe). All-inclusive pricing covers car parking, GST, advance maintenance and corpus fund. Stamp duty and registration are extra.',
      },
      {
        question: 'How far is Godrej Parkshire from major IT parks near Whitefield?',
        answer:
          'Bearys Global Research Triangle ~15 min, ITPB ~24 min, ITPL ~25 min, EPIP Zone ~30 min — convenient for East Bangalore IT professionals.',
      },
      {
        question: 'What hospitals are near Godrej Parkshire?',
        answer:
          'Siliconcity Hospital ~7 min; Manipal, Vydehi and Aster ~24 min — strong healthcare access for families.',
      },
      {
        question: 'Does Godrej Parkshire have amenities for senior residents?',
        answer:
          'Yes. Senior Circle includes foot reflexology pathway, seniors\' wellness labyrinth, seniors\' pavilions, meditation deck, yoga and fitness lawn, and outdoor gym.',
      },
    ],
  },

  minara: {
    lookupSlug: 'sbr-minara',
    newSlug: 'sbr-minara-2bhk-3bhk-apartments-on-whitefield-hoskote-road-seegehalli-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1Y7tf0SdF0SKjiQ1zrIz3Np2Hpa5E7c7Vj2y2pyfqbtI/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'SBR Minara by SBR Group on Seegehalli, Whitefield, Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: 'Buy 3, 3.5 and 4 BHK Apartments at SBR Minara Whitefield',
    seoDescription:
      'Explore 3, 3.5 and 4 BHK apartments at SBR Minara on Whitefield-Hoskote Road, Seegehalli, Whitefield, Bangalore. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'SBR Minara Seegehalli Whitefield',
      '2 BHK 3 BHK 3.5 BHK apartments Whitefield Hoskote Road',
      'Tallest residential tower Whitefield SBR Minara',
      'Trinity Club 40000 sq ft SBR Minara',
      'Vaastu compliant apartments Seegehalli',
      'Apartments near ITPB Hope Farm Junction',
      'SBR Minara floor plan price',
      'SBR Minara RERA PRM/KA/RERA/1251/446/PR/120922/005238',
      'Premium apartments near Whitefield Global School',
      'SBR Group Whitefield apartments',
      'No vehicular movement podium apartments Bangalore',
      'Luxury 3 BHK apartments near ITPL Layout Whitefield',
    ],
    developer: 'SBR Group',
    sections: {
      faqIntro: 'FAQs — SBR Minara',
      about: {
        title: 'Project Details of SBR Minara 3, 3.5 and 4 BHK Apartments in Whitefield Bangalore',
        lead: 'Discover the Essence of Luxurious Living',
        body: `**SBR Minara** by **SBR Group** is a signature luxury residential enclave in **Seegehalli** off Whitefield-Hoskote Road — one of East Bangalore's rapidly emerging hotspots. The project offers **2 BHK, 3 BHK and 3.5 BHK** apartments with strong connectivity to ITPB, Hope Farm Junction, KR Puram, Hoodi and the EPIP Zone.

Spread over **3 acres 35 guntas**, SBR Minara features the **tallest residential towers in Whitefield** — three soaring towers of 27, 28 and 34 floors with breathtaking city skyline views. **Vaastu-compliant** homes, no-vehicular-movement podium design and the **40,000 sq. ft. Trinity Club** are key differentiators.

Minutes from Manipal Hospital, Vydehi, Whitefield Metro Station, IT parks and daily retail — a lifestyle-complete address for homebuyers and investors.`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing',
        lead: 'SBR Minara — 2, 3 & 3.5 BHK Apartments in Seegehalli, Whitefield',
        body: `SBR Minara offers **2 BHK, 3 BHK and 3.5 BHK** configurations with simplex, duplex and penthouse variants across three towers.

**Indicative configurations**

• 2 BHK — 920 sq. ft. SBA
• 2 BHK — 945 sq. ft. SBA
• 3 BHK + 2T — 1,290 sq. ft. SBA
• 3 BHK + 2T — 1,357 sq. ft. SBA
• 3 BHK + 3T — 1,578 sq. ft. SBA
• 3.5 BHK + 3T — 2,028 sq. ft. SBA
• 3.5 BHK + 3T — 2,038 sq. ft. SBA

Pricing varies by tower, floor, series, view and inventory. Contact Propz Realty for the latest price list, offers and complete cost sheet.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle',
        lead: 'Upscale living at SBR Minara, Whitefield',
        body: `SBR Minara is built around the **40,000 sq. ft. Trinity Club** — among the largest clubhouses in Whitefield's residential segment, designed across three towers.

**Tower A (luxury):** 2 banquet halls, 2 restaurants, coffee shop lounge, co-working space, conference hall, guest room.

**Tower B:** double-height open common area, departmental store.

**Tower C:** 2 badminton courts, squash court, indoor game arena, crèche, sport shop, ladies and gents spa, gym, yoga and Zumba studio, unisex salon.

**Outdoors:** swimming pool, lawn tennis, cricket pitch, jogging track, open amphitheatre, skating rink, herbal garden, sensory garden, pet park, kids play area, bamboo and Miyawaki plantations, pergolas and landscaped zones.

**100% Vaastu compliant** with no vehicular movement at podium level — a safe, serene environment for families.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Strategically located on Whitefield-Hoskote Road near Seegehalli',
        body: `**SBR Minara** is on Whitefield-Hoskote Road near Seegehalli with connectivity to key IT, commercial and residential destinations.

**IT connectivity:** ITPB ~6.2 km | HM Tech Park ~5 km | Bearys Global Research Triangle nearby | Hope Farm Junction, Kadugodi, Hoodi and KR Puram accessible.

**Healthcare:** Manipal Hospital (~8 km), Vydehi Hospital (~8 km), Satya Sai Baba Hospital (~7 km).

**Schools:** Chrysalis High (2 km), NPS (2.8 km), ORCHIDS International (3.4 km), VIBGYOR High (4.1 km), Whitefield Global School (4.3 km).

**Daily needs:** Rolla HyperMarket 200 m, Tata Star Bazaar 450 m.

**Transit:** Whitefield Metro Station ~2.7 km | Whitefield Railway Station ~2.1 km.`,
      },
      developer: {
        title: 'About SBR Group',
        body: `**SBR Group** is an integrated Bangalore real estate developer focused on East Bangalore and Whitefield. Built on transparency, ethics, quality and timely delivery — serving **1,600+ families** across nine premium projects with **20+ million sq. ft.** built-up area.

**SBR Minara** is developed by SBR Infra Buildtech with design consultancy by QDC India Ltd and landscaping by Verde Splace. RERA registered (PRM/KA/RERA/1251/446/PR/120922/005238). Propz Realty assists buyers with project information, inventory, site visits and purchase guidance.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**SBR Minara** stands out for **Whitefield's tallest residential towers**, the scale of the **40,000 sq. ft. Trinity Club**, and a **no-vehicular podium** with Vaastu-compliant planning — rare at this price band on Whitefield-Hoskote Road.

Strong proximity to ITPB (~6.2 km), metro (~2.7 km) and daily retail makes it practical for end-use. Verify latest tower-wise pricing, view premiums and possession timeline on your Propz site visit before shortlisting against comparable Hoskote-corridor projects.`,
      },
    },
    addonFaqs: [
      {
        question: 'Is SBR Minara a good option for buying apartments near Whitefield Bangalore?',
        answer:
          'Yes. SBR Minara is the tallest residential tower in Whitefield offering premium 2, 3 and 3.5 BHK homes on Whitefield-Hoskote Road with strong connectivity to ITPB, Hope Farm, KR Puram and Hoodi — excellent for end-users and investors.',
      },
      {
        question: 'What configurations are available in SBR Minara?',
        answer:
          '2 BHK, 3 BHK and 3.5 BHK configurations from 920 sq. ft. to 2,038 sq. ft. SBA across simplex, duplex and penthouse variants in three towers.',
      },
      {
        question: 'How far is SBR Minara from ITPL and major tech parks?',
        answer:
          'Approximately 6.2 km from ITPB, 5 km from HM Tech Park and 3 km from Bearys Global Research Triangle — convenient for East Bangalore IT professionals.',
      },
      {
        question: 'Does SBR Minara offer a clubhouse?',
        answer:
          'Yes. The 40,000 sq. ft. Trinity Club across three towers includes 2 banquet halls, 2 restaurants, spa, gym, yoga studio, badminton courts, squash court, co-working space and more.',
      },
      {
        question: 'What hospitals are near SBR Minara in Whitefield?',
        answer:
          'Manipal Hospital and Vydehi Hospital ~8 km; Satya Sai Baba Hospital ~7 km — convenient healthcare access for residents.',
      },
    ],
  },

  sarang: {
    lookupSlug: 'sumadhura-sarang',
    newSlug:
      'sumadhura-sarang-2bhk-3bhk-4bhk-luxury-apartments-doddabanaghalli-hoskote-road-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1tkI2Kb3N2EysE9HhBVyHVkjnUxxWLI81dxfh_9uORQk/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Sumadhura Sarang by Sumadhura Group in Doddabanaghalli, Whitefield | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: '2, 3 & 4 BHK Luxury Apartments | Sumadhura Sarang Whitefield',
    seoDescription:
      'Explore 2, 3 & 4 BHK biophilic apartments at Sumadhura Sarang in Doddabanaghalli, Whitefield. 3 towers, 70% open spaces, possession Dec 2026. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Sumadhura Sarang Doddabanaghalli Whitefield',
      '2 BHK 3 BHK 4 BHK biophilic apartments Hoskote Road',
      'Luxury apartments near ITPL Whitefield EPIP Zone',
      'Sumadhura Sarang zero common walls apartments',
      'Apartments near Atal Bihari Botanical Gardens',
      'Sumadhura Sarang floor plan price',
      'Sumadhura Sarang Phase 1 Dec 2026 possession',
      'Club Sumadhura three level clubhouse',
      'Apartments near Kadugodi Metro Station',
      'Sumadhura Sarang RERA Phase 1 Phase 2',
      'Investment apartments Whitefield Hoskote corridor',
      'Smart Classic Grand variants Sumadhura Sarang',
    ],
    developer: 'Sumadhura Infracon Pvt. Ltd.',
    sections: {
      faqIntro: 'FAQs — Sumadhura Sarang',
      about: {
        title:
          'Project Details of luxurious 2, 3 & 4 BHK biophilic apartments at Sumadhura Sarang in Doddabanaghalli, Whitefield',
        lead: 'Go Beyond Ordinary — Where Luxury Living Meets the Whitefield IT Corridor',
        body: `**Sumadhura Sarang** is a prestigious residential venture by **Sumadhura Group** with **2, 3 & 4 BHK luxury apartments** on **4.7 acres** at Doddabanaghalli off Whitefield–Hoskote Road in East Bangalore by M/s AGB Buildtech (P) Ltd. The project has **3 towers** (Wings A, B & C across Phase 1 and Phase 2) rising to G+22 floors.

Crafted as a **biophilic community** with zero common walls and more than **70% open areas**, Sarang weaves nature into everyday living — adjacent to the sprawling **70-acre Atal Bihari Botanical Gardens**.

**Phase 1 (Wings A & B)** spans the full configuration spectrum; **Phase 2 (Wing C)** focuses on spacious 3 BHK and 4 BHK homes. Each unit type comes in Smart, Classic or Grand variants.

Strategically located **15–20 minutes from ITPL**, Hope Farm Junction and Hoodi Junction — with Jain Heritage School, Chrysalis High School, NPS Whitefield, Vydehi Hospital and Manipal Hospital nearby. **Kadugodi Metro Station** is minutes away. **Phase 1 possession expected December 2026**; Phase 2 (Wing C) is under construction.

**RERA:** Phase 1 — PRM/KA/RERA/1251/446/PR/180723/006075 | Phase 2 — PRM/KA/RERA/1251/446/PR/050225/007481`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing at Sumadhura Sarang',
        lead: 'Sumadhura Sarang — 2, 3 & 4 BHK biophilic apartments, Doddabanaghalli',
        body: `**Indicative configurations & pricing**

• 2 BHK Smart (Ph 1 – select floors) — 1,225 sq. ft. — **₹1.55 Cr onwards**
• 3 BHK Smart (Ph 1) — 1,655–1,700 sq. ft. — **₹1.98–₹2.06 Cr onwards**
• 3 BHK Classic (Ph 1) — 1,870–1,920 sq. ft. — **₹2.25–₹2.44 Cr onwards**
• 3 BHK Smart (Ph 2 – Wing C) — 1,730–1,760 sq. ft. — **₹2.08–₹2.18 Cr onwards**
• 3 BHK Classic (Ph 2 – Wing C) — 1,920–2,010 sq. ft. — **₹2.31–₹2.50 Cr onwards**
• 4 BHK Smart (Ph 1) — 2,135–2,215 sq. ft. — **₹2.59–₹2.69 Cr onwards**
• 4 BHK Grand (Ph 1) — 2,580 sq. ft. — **₹3.11–₹3.19 Cr onwards**
• 4 BHK Smart (Ph 2 – Wing C) — 2,210 sq. ft. — **₹2.62–₹2.75 Cr onwards**

*Pricing includes Basic Price, Car Parking, Legal Charges, Club House Charges, GST, Maintenance, BWSSB & BESCOM. Preferred Location Charges, stamp duty and registration are extra. Contact Propz for current inventory.*`,
      },
      amenities: {
        title: 'Amenities & Lifestyle at Sumadhura Sarang',
        lead: 'Indulge in Comfort, Embrace Elegance at Sumadhura Sarang',
        body: `**Sumadhura Sarang** encompasses **60+ curated amenities** across outdoor recreation, fitness, congregation and rejuvenation zones.

**Outdoors:** swimming pool with kids' pool and jacuzzi, pet park, jogging and bicycle tracks, half tennis and basketball court, machine cricket, skating rink, climbing wall, amphitheatre, party lawn, stage and deck, barbeque deck, outdoor café and senior citizens court.

**Club Sumadhura** (three levels): double-height reception lobby, multipurpose hall, crèche, supermarket, swimming pool deck on the ground floor; badminton court, indoor games, spa and salon, yoga studio, gym with cross-fit area and squash court on the first floor; guest rooms, conference room and co-working spaces on the second level.

**Biophilic gardens:** ten themed gardens — alcove, trampoline, herb, musical, tropical, zen, butterfly, swing and fragrance flower gardens.

**Specifications:** home automation in living room and master bedroom, UPVC windows with M.S. safety grills, Havells/Polycab concealed copper wiring, 100% DG backup for common areas.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Live Near Work, Learning & Leisure at Sumadhura Sarang',
        body: `**Sumadhura Sarang** — SY.NO. 119, Doddabanaghalli Village, Bidarahalli Hobli, Off Whitefield–Hoskote Road, Bengaluru – 560067. At the junction of Old Madras Road and the Whitefield–Hoskote corridor — midway between core Whitefield and the Hoskote industrial belt.

**Connectivity:** ITPL ~15–20 min | Whitefield EPIP Zone comparable timeframe | Kadugodi Metro Station ~10 min | Hope Farm Junction, Kadugodi, Hoodi and Nexus Shantiniketan Mall within 10–15 min.

**Healthcare:** Miracle Hospital and Aaxis Hospital nearby; Vydehi Hospital and Manipal Hospital Whitefield within 15 min.

**Schools:** Jain Heritage School, Chrysalis High School and NPS Whitefield within 15 min.

**Landmarks:** 70-acre Atal Bihari Botanical Gardens, Orion Uptown Mall and Vivanta Whitefield nearby.`,
      },
      developer: {
        title: 'About Sumadhura Infracon Pvt. Ltd.',
        body: `**Sumadhura Infracon Pvt. Ltd.** is one of South India's most trusted residential and commercial developers with over two decades of delivery in Bangalore and Hyderabad — **45+ projects**, 8 Million+ sq. ft. completed and ~16 Million sq. ft. underway.

With the tagline "Foundation of Happiness", Sumadhura has built quality construction, on-time delivery and capital appreciation across Whitefield–Hoodi–Hoskote projects including Eden Garden, Aspire and Capitol Residences. **Sarang** is their premium Signature Series with biophilic architecture, smart home integration and no-common-wall design.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Sumadhura Sarang** leads on amenities depth (60+ and a three-floor clubhouse with co-working and guest rooms), biophilic architecture (70% open spaces, no common walls) and location between Whitefield–Hoskote Road and Old Madras Road demand corridors.

Premium specs — Grohe fittings, home automation, 800×800 double-charged vitrified tiles, Italian marble lobbies — position it in the luxury segment without inner-Whitefield pricing excesses. **3 BHK Classic** and **4 BHK Smart** configurations suit IT professionals wanting more space per rupee near ITPL and EPIP Zone.

**Caveat:** peak-hour congestion on Whitefield–Hoskote Road and Old Madras Road junction towards ITPL; some civic amenities in Doddabanaghalli are still developing. Visit with Propz before Dec 2026 possession to assess neighbourhood trends.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where is Sumadhura Sarang located?',
        answer:
          'At SY.NO. 119, Doddabanaghalli Village, Bidarahalli Hobli, Bangalore East – 560067, off Whitefield–Hoskote Road. ITPL ~15–20 min; Kadugodi Metro Station ~10 min — among the more accessible new launch apartments in Whitefield.',
      },
      {
        question: 'What configurations and prices are available at Sumadhura Sarang?',
        answer:
          '2 BHK Smart (1,225 sq. ft., ₹1.55 Cr+), 3 BHK Smart (1,655–1,760 sq. ft., ₹1.98 Cr+), 3 BHK Classic (1,870–2,010 sq. ft., ₹2.25 Cr+), 4 BHK Smart (2,135–2,215 sq. ft., ₹2.59 Cr+) and 4 BHK Grand (2,580 sq. ft., ₹3.11 Cr+) across Phase 1. Phase 2 (Wing C) offers 3 BHK Smart, 3 BHK Classic and 4 BHK Smart variants. PLC, stamp duty and registration extra.',
      },
      {
        question: 'What is the possession date for Sumadhura Sarang?',
        answer:
          'Phase 1 possession targeted from December 2026 onwards. Phase 2 (Wing C) follows. RERA Phase 1: PRM/KA/RERA/1251/446/PR/180723/006075; Phase 2: PRM/KA/RERA/1251/446/PR/050225/007481.',
      },
      {
        question: 'What amenities are available at Sumadhura Sarang?',
        answer:
          '60+ amenities including swimming pool, kids pool, jacuzzi, gym, badminton, squash, spa, salon, co-working, jogging and bicycle tracks, climbing wall, amphitheatre, outdoor café, barbeque deck and ten themed biophilic gardens. Three-level Club Sumadhura with supermarket, crèche, guest rooms and conference facilities.',
      },
      {
        question: 'Which hospitals and schools are near Sumadhura Sarang?',
        answer:
          'Vydehi Hospital and Manipal Hospital Whitefield within 15 min; Aaxis and Miracle Hospital nearby. Jain Heritage School, Chrysalis High School and NPS Whitefield within 15 min.',
      },
      {
        question: 'What makes Sumadhura Sarang a biophilic project?',
        answer:
          '70%+ open spaces, ten themed gardens, proximity to the 70-acre Atal Bihari Botanical Gardens, no-common-wall architecture, smart home automation, rainwater harvesting, organic waste converters and water treatment plant — differentiating it among under-construction apartments in the Hopefarm landscape.',
      },
    ],
  },

  euphoria: {
    lookupSlug: 'sowparnika-euphoria-in-the-east',
    newSlug:
      'sowparnika-euphoria-in-the-east-1bhk-2bhk-3bhk-apartments-near-dps-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1MzGlKnjaD1_VN4kT_b35R6cH7Esog1jL2xwJeh87ckU/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Sowparnika Euphoria In The East by Sowparnika Projects Bangalore | Details | Reviews | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: '1, 2 & 3 BHK Apartments in Whitefield | Sowparnika Euphoria In The East',
    seoDescription:
      'Sowparnika Euphoria In The East – 1, 2 & 3 BHK flats near DPS Whitefield on NH 207. 1102 units, 60+ amenities, Club Euphoria. Check floor plans, amenities, location advantages, master plan, and FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Sowparnika Euphoria In The East DPS Whitefield',
      '1 BHK 2 BHK 3 BHK apartments NH 207 Hoskote corridor',
      'Apartments near DPS Whitefield Bangalore',
      'Club Euphoria Sowparnika Whitefield',
      'New Whitefield apartments Doddagattiganabbe',
      'Sowparnika Euphoria floor plan price',
      'Apartments near ITPL GR Tech Park',
      'Sowparnika Euphoria RERA PRM/KA/RERA/1250/304/PR/180724/006943',
      'Affordable 1 BHK near Whitefield tech parks',
      'Experia Block Imperia Block Sowparnika',
      'Sowparnika Projects East Bangalore',
      '60 amenities apartments Whitefield Hoskote',
    ],
    developer: 'Sowparnika Homes Private Limited',
    sections: {
      faqIntro: 'FAQs — Sowparnika Euphoria In The East',
      about: {
        title:
          'Project Details of Sowparnika Euphoria In The East — 1, 2 & 3 BHK Apartments Near DPS Whitefield, Bengaluru',
        lead: 'Welcome to Ecstatic Living — Where the New Whitefield Begins',
        body: `**Sowparnika Euphoria In The East** is a major residential landmark on **8.6 acres** at Doddagattiganabbe next to **DPS Whitefield**, Bengaluru — on the rapidly developing **NH 207 Whitefield–Hoskote corridor**, hailed as Bangalore's new East frontier.

The project offers **1,102 homes** across two towers — **Experia Block** and **Imperia Block** — with modern design and sophisticated lifestyle features.

For IT professionals at ITPL, SCB Brigade Tech Park, GR Tech Park or TCS seeking **1, 2 & 3 BHK apartments** in a self-contained community, Euphoria In The East is a strong fit. **60+ amenities**, a peaceful landscaped central courtyard and **Club Euphoria** define everyday living.

From **Sowparnika** — "Delivering Happiness" — with **50+ completed projects** across South India since 2003. The Doddagattiganabbe–Narasapura belt is fast developing with NH 207 widening to 4–6 lanes and Namma Metro extension planned — attractive for buyers seeking flats near Whitefield without inner-corridor premiums.

**RERA:** PRM/KA/RERA/1250/304/PR/180724/006943`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing',
        lead: 'Sowparnika Euphoria In The East — 1, 2 & 3 BHK in Experia & Imperia Blocks',
        body: `**Euphoria In The East** offers **1, 2 & 3 BHK** apartments across Experia Block and Imperia Block — one basement (parking), ground floor (parking) and 14 upper residential floors. **1,102 units** in varied sizes and orientations.

**1 BHK — 540–548 sq. ft.**
Compact layouts in four plans with east, west and north options. **98 units** (28 Experia, 70 Imperia) — ideal for affordable apartments near Whitefield tech parks with full amenity access.

**2 BHK — 911–1,092 sq. ft.**
Eight layouts with east and north facing plans. **437 units** total across both blocks.

**3 BHK — 1,191–1,572 sq. ft.**
Eight layouts with extended-balcony variants on 4th, 8th and 12th floors. **528 units** (250 Experia, 278 Imperia) with east, north and west facing options.

**Pricing on request.** Contact Propz Realty for the latest price list, offers and availability.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle',
        lead: '60+ amenities across four landscaped zones',
        body: `**Sowparnika Euphoria In The East** features **60+ amenities** across four zones — Podium Landscape, Setback Landscape, Clubhouse Landscape and Indoor.

**Highlights:** Zen Garden, Koi Pond, Palm Court, amphitheatre, yoga and meditation lawns, swimming pool and heated pool, gym and squash court, mini theatre, unisex salon and spa, co-working space, library and **Club Euphoria**.

A peaceful landscaped **central courtyard** ties the Experia and Imperia blocks into a self-contained community designed for comfort and connection across all life stages.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'The New Whitefield — NH 207 corridor',
        body: `**Sowparnika Euphoria In The East** — Doddagattiganabbe, Dubar Andots Road (Near DPS Whitefield), Bengaluru 560067, on **NH 207** in the Whitefield–Hoskote corridor.

NH 207 is widening to 4–6 lanes with new tech parks and manufacturing clusters in the Narasapura belt and planned Namma Metro expansion — converging demand from buyers seeking **2 & 3 BHK apartments** on Whitefield's IT corridor at a value advantage.

**Schools:** DPS Whitefield ~4 min | Winmore Academy ~6 min | MVJ College ~16 min | VIBGYOR CBSE, One World International and Valistus International ~26–27 min.

**IT parks:** GR Tech Park ~22 min | SCB Brigade Tech Park ~24 min | ITPL ~25 min | TCS ~30 min | EPIP Zone within comfortable reach.

**Healthcare:** Soukya Hospital ~12 min | Hoskote Government Hospital ~15 min | Aster ~26 min | Manipal, Vydehi and Sri Sathya Sai ~29–31 min.`,
      },
      developer: {
        title: 'About Sowparnika Homes Private Limited',
        body: `**Sowparnika Homes Private Limited** (founded 2003, Bangalore) is a trusted mid-segment and lifestyle residential developer in South India under the tagline **"Delivering Happiness"** — **10,000+ satisfied customers**, **50+ completed projects**, **25+ current developments** and **5.5 Million sq. ft.** delivered across Karnataka, Kerala and Tamil Nadu.

Sowparnika was among the earliest Indian developers to adopt **Lean Six Sigma** for construction quality, on-time delivery and customer satisfaction. Full in-house capabilities span project execution, land development, architecture, structural engineering and legal management.

Bangalore projects include Life On The Green, Sunray, Olivia Nest, Ashiyana, The Columns, Unnathi and Pragati. **Euphoria In The East** is RERA registered under Sowparnika Homes Private Limited.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Sowparnika Euphoria In The East** suits buyers who want **1–3 BHK options** next to **DPS Whitefield** on the emerging **NH 207 "New Whitefield"** corridor — with **1,102 units**, **60+ amenities** and **Club Euphoria** at a typically lower entry than inner-Whitefield projects.

The rare **1 BHK inventory** (98 units) and wide **2–3 BHK size range** make it practical for singles, couples and families across ITPL, GR Tech Park and Brigade corridors.

Verify latest pricing (currently on request), tower-wise availability and NH 207 widening timeline on your Propz site visit. Peak commute to inner Whitefield should be tested during your working hours.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where exactly is Sowparnika Euphoria In The East located?',
        answer:
          'At Doddagattiganabbe, DPS Whitefield, Bengaluru – 560067 on NH 207 in the Whitefield–Hoskote corridor ("The New Whitefield"). ~22 min from GR Tech Park and ~25 min from ITPL.',
      },
      {
        question: 'What types and sizes of apartment units are available at Euphoria In The East?',
        answer:
          '1 BHK (540–548 sq. ft.), 2 BHK (911–1,092 sq. ft.) and 3 BHK (1,191–1,572 sq. ft.) across 1,102 units in Experia Block and Imperia Block with multiple layouts and east, north, south and west facings.',
      },
      {
        question: 'What amenities are available at Euphoria In The East?',
        answer:
          '60+ amenities in four zones: Podium, Setback, Clubhouse and Indoor landscapes. Includes Zen Garden, Koi Pond, Palm Court, amphitheatre, yoga lawns, swimming and heated pool, gym, squash, mini theatre, salon, spa, co-working, library and Club Euphoria.',
      },
      {
        question: 'What is the RERA registration number of Euphoria In The East?',
        answer:
          'PRM/KA/RERA/1250/304/PR/180724/006943 — registered under Sowparnika Homes Private Limited.',
      },
      {
        question: 'Which IT parks are near Sowparnika Euphoria In The East?',
        answer:
          'GR Tech Park ~22 min, SCB Brigade Tech Park ~24 min, ITPL ~25 min, TCS ~30 min — with comfortable reach to Whitefield EPIP Zone and the wider East Bangalore IT corridor.',
      },
      {
        question: 'Which hospitals and schools are near Euphoria In The East?',
        answer:
          'DPS Whitefield ~4 min, Winmore Academy ~6 min. Soukya Hospital ~12 min, Hoskote Government Hospital ~15 min, Aster ~26 min. Manipal, Vydehi and Sri Sathya Sai ~29–31 min.',
      },
    ],
  },

  rhythm: {
    lookupSlug: 'sowparnika-rhythm-of-rain',
    newSlug:
      'sowparnika-rhythm-of-rain-2bhk-3bhk-apartments-off-soukya-road-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1Gb8TBMdnUmOotUbNhPzaYlttQ1zajMzJcBohBPUzRxM/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Sowparnika Rhythm of Rain by Sowparnika Projects in Soukya Road, Whitefield Bangalore | Details | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle:
      'Buy 2 & 3 BHK Apartments at Sowparnika Rhythm of Rain near Soukya Road Whitefield Bangalore',
    seoDescription:
      'Explore 2 & 3 BHK at Sowparnika Rhythm of Rain near Soukya Road, Whitefield Bangalore. 3 towers, 725 units, premium clubhouse amenities, possession Mar 2029. Price, floor plans, amenities, location & FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Sowparnika Rhythm of Rain Soukya Road Whitefield',
      '2 BHK 3 BHK apartments near Sathya Sai Hospital',
      'Apartments near ITPL Whitefield EPIP Zone',
      'New launch apartments Soukya Road Hopefarm',
      'Affordable 1 BHK 2 BHK near Whitefield',
      'Sowparnika Rhythm of Rain floor plan price',
      '725 units 3 towers B+G+14 Soukya Road',
      'Apartments near Hoodi Kadugodi Whitefield',
      'Investment apartments Whitefield IT Corridor',
      'Sowparnika Projects Anandapura Whitefield',
      'Rhythm of Rain possession March 2029',
      'Clubhouse spa sauna apartments Soukya Road',
    ],
    developer: 'Sowparnika Projects and Infrastructure Private Limited',
    sections: {
      faqIntro: 'FAQs — Sowparnika Rhythm of Rain',
      about: {
        title:
          'Project Details of Sowparnika Rhythm of Rain 2 & 3 BHK Apartments in Soukya Road, Whitefield, Bangalore',
        lead: 'Where Contemporary Living Meets the Whitefield IT Corridor',
        body: `**Sowparnika Rhythm of Rain** is a new launch residential project with premium **1, 2 & 3 BHK apartments** in **Anandapura, off Soukya Road** — **6.82 acres**, ~1 km from Sathya Sai Hospital in Whitefield, East Bangalore.

The development comprises **3 towers** (B+G+14 floors) with **725 units** designed for maximum daylight and cross ventilation with fluidic contemporary facades.

**1 BHK** units offer a compact entry point for first-time buyers and IT professionals near ITPL. **2 BHK** homes (940–1,077 sq. ft.) suit young couples and small families. **3 BHK** apartments (up to 1,601 sq. ft.) cater to larger families wanting extra room and balcony space.

The project serves IT professionals at **ITPL** and the **Whitefield EPIP Zone**, with connectivity to Hoodi, Kadugodi and established communities like Prestige Shantiniketan — ideal for end-users and long-haul investors along the Whitefield IT Corridor.

**Possession from March 2029** — early buyers can capture launch pricing in this developing Soukya Road corridor benefiting from metro connectivity and improving civic infrastructure.`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing at Sowparnika Rhythm of Rain',
        lead: 'Sowparnika Rhythm of Rain — 1, 2 & 3 BHK near Whitefield',
        body: `**Sowparnika Rhythm of Rain** offers **1 BHK, 2 BHK and 3 BHK** apartments designed for young professionals, growing families and investors.

**Indicative configurations & pricing**

• 1 BHK — **Price on request** (contact Propz for latest price list)
• 2 BHK — 940–1,077 sq. ft. — **₹87.6 Lakhs onwards**
• 3 BHK — 1,194–1,601 sq. ft. — **₹1.25 Crore onwards**

**Pricing includes:** Basic Price, Car Parking, Club House Charges, BWSSB & BESCOM Charges.

**Excludes:** Preferred Location Charges, Maintenance (extra); GST, Franking, Stamp Duty & Registration as per government norms.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle at Sowparnika Rhythm of Rain',
        lead: 'Enjoy the Perfect Rhythm of Comfort and Community',
        body: `**Rhythm of Rain** centres around a complete clubhouse with fitness centre, indoor games room and premium wellness facilities including spa and sauna.

**Outdoors:** swimming pool, jogging track, sports courts, amphitheatre for community events, landscaped gardens and lush open spaces — resonating with the "Rhythm of Rain" theme.

**Family amenities:** children's play zone, multipurpose party area and on-site retail for everyday needs.

**Security:** 24/7 security, CCTV at vantage locations and intercom connectivity from security desk to every unit.

**Specifications:** core wall and shear wall monolithic construction, vitrified tile flooring in living and bedrooms, anti-skid ceramic tiles in toilets, UPVC windows with mosquito mesh, 100% power backup for common areas plus 0.5 KW backup per flat.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Discover the Advantage of a Prime Location at Sowparnika Rhythm of Rain',
        body: `**Sowparnika Rhythm of Rain** is off **Soukya Road** near the crossroads of Hope Farm Junction and Hoodi — in well-developed residential catchments alongside emerging localities in East Bangalore.

The address near **Koralur on Soukya Road** links to East Bangalore apartment communities while offering a quieter, greener setting than core IT corridors.

**Employment connectivity:** viable for professionals near **ITPL**, Whitefield EPIP Zone, Hoodi and Kadugodi office clusters — marketed as apartments near the Whitefield IT Corridor.

**Healthcare:** Manipal Hospital Whitefield, Vydehi Hospital and Aster Hospital Whitefield within manageable distance.

**Schools:** Whitefield Global School and DPS Whitefield nearby — important for families assessing apartments near Whitefield.`,
      },
      developer: {
        title: 'About Sowparnika Projects and Infrastructure Private Limited',
        body: `**Sowparnika Projects and Infrastructure Private Limited** is a reputed South Indian developer with projects across Karnataka, Kerala and Tamil Nadu — **35 active projects**, one future project and **35 completed works**, focused on genuinely affordable yet high-quality homes.

Over the last decade, Sowparnika has identified demand for aesthetic, affordable housing in South India's growth corridors. **Rhythm of Rain** extends that value-and-quality approach to one of Whitefield's fastest-growing corridors along Soukya Road.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Sowparnika Rhythm of Rain** stands out for scale and manageability — **725 units across 6.82 acres** with landscaped gardens, amphitheatre and sports courts that avoid a suffocating high-rise feel. Fluidic facade design and focus on natural light across unit types give the project a clear design DNA.

For the Whitefield IT Corridor, this is a well-connected choice for end-users near ITPL/EPIP Zone; investors get an attractive entry in the developing Soukya Road micro-market ahead of infrastructure rollout.

**Caveat:** possession is **March 2029** — better for investors and patient end-users than immediate movers. Parts of the Soukya Road belt still have evolving civic infrastructure; peak-hour traffic on core Whitefield approach roads is worth testing. Visit with Propz to assess unit facing, construction stage and neighbourhood before booking.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where is Sowparnika Rhythm of Rain located?',
        answer:
          'Off Soukya Road in Whitefield, East Bangalore — near Koralur, Hope Farm Junction and Hoodi/ITPL. ~1 km from Sathya Sai Hospital.',
      },
      {
        question: 'What configurations and prices are available at Rhythm of Rain?',
        answer:
          '1, 2 and 3 BHK homes. 2 BHK: 940–1,077 sq. ft. from ₹87.6 Lakhs onwards. 3 BHK: 1,194–1,601 sq. ft. from ₹1.25 Crore onwards. 1 BHK pricing on request.',
      },
      {
        question: 'What is the possession date for Sowparnika Rhythm of Rain?',
        answer: 'Possession starts from March 2029.',
      },
      {
        question: 'What amenities does Sowparnika Rhythm of Rain offer?',
        answer:
          'Clubhouse, gymnasium, swimming pool, spa and sauna, indoor games room, jogging track, sports courts, amphitheatre, landscaped gardens, kids play areas, retail spaces and multipurpose party area.',
      },
      {
        question: 'Which hospitals and schools are near Rhythm of Rain?',
        answer:
          'Manipal Hospital Whitefield, Vydehi Hospital and Aster Hospital Whitefield nearby. Whitefield Global School and DPS Whitefield within comfortable reach.',
      },
      {
        question: 'How many units and towers does Rhythm of Rain have?',
        answer:
          '6.82-acre development with 3 towers (B+G+14 floors) and 725 units total.',
      },
    ],
  },

  anahata: {
    lookupSlug: 'anahata',
    newSlug: 'ishtika-anahata-2bhk-3bhk-apartments-near-soukya-road-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1pZ1aGN00WeAh9BB_1e6dzmBTslAI8FF4Z91DzV4sj20/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Ishtika Anahata by Ishtika Homes near Whitefield Bangalore | Details | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: 'Spacious 2 & 3 BHK Apartments near Soukya Road | Ishtika Anahata',
    seoDescription:
      'Ishtika Anahata – spacious 2 & 3 BHK apartments near Soukya Road, Whitefield. 5 acres, 440 units, 20,000 sq ft clubhouse, possession Mar 2029. Check price, floor plans, amenities, location & FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Ishtika Anahata Soukya Road Whitefield',
      '2 BHK 3 BHK apartments Samethanahalli',
      'Vastu compliant apartments near Hope Farm',
      'Ishtika Homes Anahata Whitefield',
      'Apartments near ITPL Whitefield tech parks',
      'Ishtika Anahata floor plan price',
      '20,000 sq ft clubhouse Soukya Road',
      'Luxury 3 BHK apartments Whitefield IT Corridor',
      'Ishtika Anahata RERA March 2029 possession',
      'Home automation apartments Soukya Road',
      'Ishtika Bloom Anahata Whitefield',
      'Under construction apartments Hopefarm Bengaluru',
    ],
    developer: 'Ishtika Homes',
    sections: {
      faqIntro: 'FAQs — Ishtika Anahata',
      about: {
        title:
          'Project Details of Ishtika Anahata Spacious 2 & 3 BHK Apartments in Soukya Road, Whitefield, Bangalore',
        lead: 'Welcome to a World Beyond Walls and Into Luxury',
        body: `**Ishtika Anahata** is an exclusive residential project on **5 acres** of verdant landscape at **Samethanahalli, off Soukya Road**, Whitefield — **440 units across 5 towers** with spacious **2 & 3 BHK apartments**, each with **Vastu-compliant** layouts and balconies sized for generous décor.

Aimed at IT professionals at **ITPL** and Whitefield tech parks, families seeking flats near Hopefarm, and investors in the rapidly developing **Soukya Road corridor**. Anahata features **home automation and branded fittings** — a modern, tech-enabled home within easy reach of the Whitefield IT Corridor.

**2 BHK** apartments suit young couples and ITPL professionals wanting functional layouts with adequate balcony space. **3 BHK** homes up to **1,758 sq. ft.** cater to larger families — a strong option among luxury 3 BHK apartments near the Whitefield IT Corridor.

Under construction in a high-demand Whitefield corridor with early-stage pricing. **Possession March 2029.** **RERA:** PRM/KA/RERA/1250/304/PR/290425/007702`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing',
        lead: 'Ishtika Anahata — 2 & 3 BHK at Samethanahalli, Soukya Road',
        body: `**Ishtika Anahata** offers spacious **2 BHK and 3 BHK** apartments near Whitefield with Vastu-compliant layouts.

**Indicative configurations & pricing (all-inclusive)**

• 2 BHK — 1,164–1,279 sq. ft. — **₹1.04 Cr – ₹1.13 Cr**
• 3 BHK — 1,511–1,758 sq. ft. — **₹1.33 Cr – ₹1.54 Cr**

Contact Propz Realty for current inventory, facing options and detailed cost sheet.`,
      },
      amenities: {
        title: 'Amenities & Lifestyle at Ishtika Anahata',
        lead: 'A Lifestyle Rooted in Nature and Luxury',
        body: `**Ishtika Anahata** is centred around a **20,000 sq. ft. clubhouse** with **50+ curated amenities** — snooker/billiards, table tennis, party hall, yoga and aerobics room, indoor games, gymnasium, badminton court, library, health centre, kids' interactive room, crèche, co-working space, spa, salon, café, mini theatre, guest bedrooms and party deck.

**Outdoors:** mini football ground, half basketball court, lawn tennis, sand volleyball, cricket net, skating rink, pet park, campfire area, cycling and jogging tracks, landscaped fields with amphitheatre and covered pavilion.

**Security:** 24×7 security and CCTV surveillance.

**Specifications:** RCC framed structure (Seismic Zone II), superior vitrified tile flooring, polished granite kitchen platform with ceramic tiles and laminated cupboards, UPVC windows with mosquito mesh, power backup for all units, common areas and elevators.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'Strategically Located for Everyday Ease at Ishtika Anahata',
        body: `**Ishtika Anahata** — Samethanahalli, near Thirumalasettihalli Cross and Hope Farm Circle, off Soukya Road, within the Whitefield IT Corridor and established residential neighbourhoods.

**Employment connectivity:** ITPL/ITPB, GR Tech Park, HM Tech Park, Prestige Shantiniketan and Sigma Tech Park — favourable for apartments in Whitefield.

**Healthcare:** Manipal Hospital, Aster Hospital and Vydehi Hospital nearby.

**Schools:** Delhi Public School, Whitefield Global School, Bangalore International Academy and Ryan International School — key for families buying 2 & 3 BHK flats near Whitefield.`,
      },
      developer: {
        title: 'About Ishtika Homes',
        body: `**Ishtika Homes** — from the Sanskrit word for brick — designs **Vastu-compliant green homes** with contemporary aesthetics and natural materials. Over **15 years** of experience with **12 completed projects** across Bangalore Rural and Bangalore Urban.

Known for legal transparency and stringent execution standards, with **Ishtika Bloom** in Whitefield as a prior delivery alongside **Anahata** — reinforcing credentials in the Whitefield IT Corridor.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Ishtika Anahata** suits buyers who want **Vastu-compliant 2–3 BHK homes** with **home automation**, a **20,000 sq. ft. clubhouse (50+ amenities)** and **5-tower low-density planning** on Soukya Road — without inner-Whitefield pricing.

The **₹1.04 Cr+ 2 BHK** and **₹1.33 Cr+ 3 BHK** all-inclusive bands are competitive for the spec level near ITPL and Hope Farm. Verify construction progress, PLC and maintenance on your Propz site visit before shortlisting against Provident Capella or Rhythm of Rain on the same corridor.

**Caveat:** possession **March 2029**; Soukya Road civic infrastructure is still maturing. Test peak-hour commute to ITPL during your visit.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where is Ishtika Anahata located?',
        answer:
          'Sy. No. 5, Samethanahalli Village, off Soukya Road, Whitefield — near Thirumalasettihalli Cross and Hope Farm Circle.',
      },
      {
        question: 'What configurations and prices are available at Ishtika Anahata?',
        answer:
          '2 BHK (1,164–1,279 sq. ft.) from ₹1.04 Cr to ₹1.13 Cr; 3 BHK (1,511–1,758 sq. ft.) from ₹1.33 Cr to ₹1.54 Cr — all-inclusive pricing.',
      },
      {
        question: 'What is the possession date for Ishtika Anahata?',
        answer: 'RERA-registered possession date is March 2029.',
      },
      {
        question: 'What amenities does Ishtika Anahata offer?',
        answer:
          '20,000 sq. ft. clubhouse with 50+ amenities including gymnasium, indoor games, library, co-working, spa, café, mini theatre, outdoor sports courts, jogging tracks, kids play areas, pet park and amphitheatre.',
      },
      {
        question: 'Which hospitals and schools are near Ishtika Anahata?',
        answer:
          'Manipal Hospital, Aster Hospital and Vydehi Hospital nearby. Delhi Public School, Whitefield Global School and Ryan International School within comfortable reach.',
      },
      {
        question: 'How many units and towers does Ishtika Anahata have?',
        answer: '5 acres across 5 towers comprising 440 units in total.',
      },
    ],
  },

  edition: {
    lookupSlug: 'sumadhura-edition',
    newSlug:
      'sumadhura-edition-2bhk-3bhk-4bhk-apartments-nallurahalli-road-whitefield-bangalore',
    docUrl:
      'https://docs.google.com/document/d/1vnxwnYvaB8JwjI80w3l1TdTJng_aEp629jl59XAq8dc/edit',
    urlArea: 'whitefield',
    bannerHeroTitle:
      'Sumadhura Edition by Sumadhura Group near Whitefield, Bangalore | Details | Price | Floor Plan | Photos | Master Plan | Brochure | Amenities | Location',
    seoTitle: 'Luxurious 2, 3 & 4 BHK Apartments at Whitefield | Sumadhura Edition',
    seoDescription:
      'Sumadhura Edition – British-themed 2, 3 & 4 BHK apartments near Nallurahalli Road, Whitefield. 20 acres, 1,650 homes, 150+ amenities. Possession 2030. Check price, floor plans, amenities, location & FAQs. Book a free site visit with Propz Realty.',
    seoKeywords: [
      'Sumadhura Edition Nallurahalli Road Whitefield',
      '2 BHK 3 BHK 4 BHK British manor apartments Whitefield',
      'Club Sumadhura 66000 sq ft Whitefield',
      'Constellation wings Sumadhura Edition',
      'Luxury apartments near ITPL Hope Farm Junction',
      'Sumadhura Edition floor plan price',
      '150 amenities apartments Whitefield',
      'Sumadhura Edition RERA PRM/KA/RERA/1251/446/PR/111225/008328',
      'New launch apartments Whitefield 2030 possession',
      'Apartments Siddapura Varthur Hobli',
      'Sumadhura Group Edition Whitefield',
      'British themed apartments East Bangalore',
    ],
    developer: 'Sumadhura Infracon Private Limited',
    sections: {
      faqIntro: 'FAQs — Sumadhura Edition',
      about: {
        title:
          'Project Details of Sumadhura Edition Luxurious 2, 3 & 4 BHK Apartments on Nallurahalli Road, Whitefield, Bangalore',
        lead: 'Where Classical British Charm Meets the Whitefield IT Corridor',
        body: `**Sumadhura Edition** is a new-launch luxury residential community by **Sumadhura Group**, spread across **20 acres** on **Nallurahalli Road** in Siddapura Village, Varthur Hobli — in the heart of Whitefield, East Bangalore.

The development brings together **1,650 homes** across **11 British-manor-inspired wings** named after constellations — Ara, Aquila, Carina, Crux, Cygnus, Draco, Indus, Lyra, Orion, Tucana and Vela — offering spacious **2, 3 & 4 BHK apartments** with arched verandas, colonnades and manicured promenades reminiscent of classical English estates.

Built for IT professionals at **ITPL**, EPIP Zone and Whitefield tech parks, growing families near schools and hospitals, and investors in Bangalore's consistently appreciating rental corridor. Hope Farm Junction, Kadugodi Metro, Forum Nexus Mall and ITPL are within a short drive.

**Classic 2 BHK** (1,360 sq. ft.) suits young professionals near ITPL. **Classic and Smart 3 BHK** (1,522–1,760 sq. ft.) cater to growing families. **Grand 3 BHK** and **Smart/Grand 4 BHK** (up to 2,295 sq. ft.) suit multi-generational households.

Backed by Sumadhura's three-decade track record — **56+ landmark projects** and **17 million+ sq. ft.** delivered. **Possession from 2030 onwards.** **RERA:** PRM/KA/RERA/1251/446/PR/111225/008328`,
      },
      unitConfiguration: {
        title: 'Floor Plans and Pricing at Sumadhura Edition',
        lead: 'Sumadhura Edition — Classic, Smart & Grand 2, 3 & 4 BHK on Nallurahalli Road',
        body: `**Sumadhura Edition** — 20 acres, **1,650 units** across 2B+G+17 floor towers. Sizes from **1,360 to 2,295 sq. ft.**

**Indicative agreement prices**

• Classic 2 BHK — 1,360 sq. ft. — **₹2.09 Cr onwards**
• Smart 3 BHK — 1,525 sq. ft. — **₹2.29–₹2.35 Cr onwards**
• Classic 3 BHK — 1,522 sq. ft. — **₹2.28–₹2.35 Cr onwards**
• Classic 3 BHK — 1,550 sq. ft. — **₹2.34–₹2.35 Cr onwards**
• Classic 3 BHK — 1,730 sq. ft. — **₹2.58 Cr onwards**
• Classic 3 BHK — 1,760 sq. ft. — **₹2.62–₹2.67 Cr onwards**
• Grand 3 BHK — 1,825 sq. ft. — **₹2.75–₹2.80 Cr onwards**
• Grand 3 BHK — 1,845 sq. ft. — **₹2.80–₹2.89 Cr onwards**
• Grand 3 BHK — 1,855 sq. ft. — **₹2.76–₹2.81 Cr onwards**
• Grand 3 BHK — 1,875 sq. ft. — **₹2.81–₹2.88 Cr onwards**
• Smart 4 BHK — 1,960 sq. ft. — **₹2.97–₹3.06 Cr onwards**
• Smart 4 BHK — 1,990 sq. ft. — **₹3.01 Cr onwards**
• Grand 4 BHK — 2,260 sq. ft. — **₹3.36–₹3.46 Cr onwards**
• Grand 4 BHK — 2,295 sq. ft. — **₹3.41–₹3.50 Cr onwards**

*Includes basic price, car parking and clubhouse charges. Maintenance deposit, BWSSB & BESCOM, PLC, franking, stamp duty and registration extra. Contact Propz for latest price list.*`,
      },
      amenities: {
        title: 'Amenities & Lifestyle at Sumadhura Edition',
        lead: 'A Neighbourhood That Complements Your Lifestyle',
        body: `**Club Sumadhura** — **66,000 sq. ft.** centrepiece with **150+ amenities** across Arrival Experience, Aqua Zone, Community Courtyard, Play Courts, Green Oasis, Open Air Arena, Contemplation Garden and Trailblazer Play zones.

**Aqua Zone:** 40m × 15m lap pool, kids' pool with water slide, jacuzzi, aqua gym and poolside bar deck.

**Play Courts:** futsal, two pickleball courts, basketball and full-size tennis court.

**Families:** Kids Play with Adventure Park, butterfly garden, hammock garden, climbing wall with sand pit.

**Wellness:** zen garden, reflexology path, meditation pavilion, landscaped lawns and orchards across 20 acres.

**Community:** musical garden, amphitheatre and outdoor stage.

**Specifications:** laminated wooden flooring in master bedroom, vitrified tiles in other rooms, UPVC windows with mosquito mesh, concealed copper wiring, 100% DG backup for common areas, lifts and pumps.`,
      },
      location: {
        title: 'Location & Neighbourhood',
        lead: 'The Address of Convenience and Serenity',
        body: `**Sumadhura Edition** — Nallurahalli Road, Siddapura Village, Varthur Hobli — adjacent to the Whitefield IT Corridor near Hope Farm Junction and Thirumalasettihalli.

Seamless connectivity to Whitefield Main Road and the Brookefield/Kadugodi stretch.

**Employment:** ITPL Tech Park and Whitefield EPIP Zone ~10 minutes | Kadugodi Metro and Nallurahalli Metro within similar radius.

**Healthcare:** Columbia Asia Hospital, Cloudnine Hospital and Sri Sathya Sai Institute of Medical Sciences 5–10 minutes | Sakra Premium Clinic on Varthur Main Road.

**Schools:** Deens Academy, Vydehi School of Excellence, Ryan International, Oakridge International and Gopalan International School in the immediate vicinity.`,
      },
      developer: {
        title: 'About Sumadhura Infracon Private Limited',
        body: `**Sumadhura Infracon Private Limited** — among Bangalore's established builders for over two decades across residential and commercial real estate in Bangalore and Hyderabad, under the tagline **"Foundation of Happiness"**.

**56+ iconic projects**, **17 million+ sq. ft.** delivered, **40 million+ sq. ft.** under development, **12,000+ happy families**.

Also active in commercial real estate, co-living and plotted development. **Sumadhura Edition** is the group's most design-led residential statement — British-manor architectural language on the Whitefield IT Corridor where Sumadhura has deep local presence.`,
      },
      expertOpinion: {
        title: 'Expert Opinion',
        body: `**Sumadhura Edition** deploys **1,650 units on 20 acres** with **11 constellation-named wings** and a **66,000 sq. ft. clubhouse (150+ amenities)** — unprecedented scale for Whitefield. The British-manor design language from entrance arches through unit interiors stands apart from the corridor's glass-tower sameness.

Strong for IT professionals anchored to ITPL/EPIP Zone and families investing near established Vydehi–Kadugodi schools and hospitals. A credible, scaled developer on an established appreciation corridor.

**Caveat:** possession from **2030 onwards** — capital is committed well before delivery. Peak-hour traffic on Hoodi, ITPL Main Road, Marathahalli and KR Puram approach roads is real. Pricing sits at the higher end for Whitefield 3 & 4 BHK. Visit with Propz to review construction-linked payment plans before booking.`,
      },
    },
    addonFaqs: [
      {
        question: 'Where is Sumadhura Edition located?',
        answer:
          'Nallurahalli Road, Siddapura Village, Varthur Hobli, Bangalore East Taluk – 560066 — Whitefield/Brookefield micro-market. ITPL Tech Park ~10 min drive.',
      },
      {
        question: 'What configurations and prices are available at Sumadhura Edition?',
        answer:
          'Classic 2 BHK, Classic & Smart 3 BHK, Grand 3 BHK and Smart & Grand 4 BHK from 1,360 to 2,295 sq. ft., from ₹2.09 Crore onwards for Classic 2 BHK.',
      },
      {
        question: 'What is the possession date for Sumadhura Edition?',
        answer:
          'Possession from October 2030 onwards. As a new launch, confirm tower-wise timelines with the sales team at booking.',
      },
      {
        question: 'What amenities does Sumadhura Edition offer?',
        answer:
          '150+ amenities across the 66,000 sq. ft. Club Sumadhura including lap pool, kids pool, sports courts, indoor games, landscaped gardens, amphitheatre, kids adventure park, wellness zones and community gathering spaces.',
      },
      {
        question: 'Which hospitals and schools are near Sumadhura Edition?',
        answer:
          'Schools: Deens Academy, Vydehi School of Excellence, Ryan International, Oakridge International and Gopalan International School. Hospitals: Columbia Asia, Cloudnine and Sri Sathya Sai Institute of Medical Sciences.',
      },
      {
        question: 'What makes Sumadhura Edition different from other Whitefield projects?',
        answer:
          '11 constellation-named wings with British colonial and classical manor architecture — arched verandas, colonnades and promenades — contrasting with the modern glass-and-concrete towers typical of the Whitefield IT Corridor.',
      },
    ],
  },
};

async function main() {
  const keys = process.argv.slice(2).filter((k) => PROJECTS[k]);
  const toRun = keys.length ? keys : Object.keys(PROJECTS);

  if (process.argv.slice(2).length && !keys.length) {
    console.error(
      'Unknown project keys. Use: evergreen | capitol | parkshire | minara | sarang | euphoria | rhythm | anahata | edition',
    );
    process.exit(1);
  }

  await connectDB();

  for (const key of toRun) {
    const config = PROJECTS[key];
    try {
      const result = await applyGoogleDocProjectUpdate(config);
      console.log(`\n✓ ${result.name} (${key})`);
      console.log(`  Slug: ${result.oldSlug} → ${result.newSlug}`);
      console.log(`  URL: ${result.url}`);
      console.log(`  FAQs: ${result.beforeFaqs} before → ${result.afterFaqs} after merge`);
      console.log(`  SEO keywords: ${result.seoKeywords}`);
    } catch (err) {
      console.error(`\n✗ ${key}: ${err?.message || err}`);
      process.exitCode = 1;
    }
  }
}

main()
  .then(() => process.exit(process.exitCode || 0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
