/**
 * Researched unit configs (super built-up, carpet, price) keyed by project slug.
 * Sources: Housiey, MagicBricks, Housing.com, developer sites, CommonFloor (Mar 2026).
 *
 * Skipped slugs (no reliable pricing / not BHK apartments):
 * - sumadhura-capitol-residences (price on request)
 * - nambiar-district-25 (price on request)
 * - merusri-serenova-plots (premium plots only)
 */
module.exports = {
  skipped: [
    'sumadhura-capitol-residences',
    'nambiar-district-25',
    'merusri-serenova-plots',
  ],

  projects: {
    'isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru': [
      { type: '2 BHK', superBuiltUp: '1221', carpetArea: '731', price: '₹91 Lakhs Onwards' },
      { type: '3 BHK', superBuiltUp: '1421', carpetArea: '859', price: '₹1.06 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1571', carpetArea: '1016', price: '₹1.26 Cr Onwards' },
    ],

    anahata: [
      { type: '2 BHK', superBuiltUp: '1164', carpetArea: '791', price: '₹97 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1279', carpetArea: '869', price: '₹1.13 Cr Onwards' },
      { type: '3 BHK + 2T', superBuiltUp: '1511', carpetArea: '1027', price: '₹1.15 Cr Onwards' },
      { type: '3 BHK + 3T', superBuiltUp: '1758', carpetArea: '1193', price: '₹1.28 Cr Onwards' },
    ],

    'godrej-parkshire': [
      { type: '2 BHK', superBuiltUp: '1050', carpetArea: '661', price: '₹1.17 Cr Onwards' },
      { type: '2 BHK', superBuiltUp: '1200', carpetArea: '756', price: '₹1.33 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1600', carpetArea: '1008', price: '₹1.78 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1750', carpetArea: '1134', price: '₹1.94 Cr Onwards' },
    ],

    'onyx-by-modern-spaaces': [
      { type: '2.5 BHK', superBuiltUp: '1634', carpetArea: '990', price: '₹1.15 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1931', carpetArea: '1243', price: '₹1.35 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '2030', carpetArea: '1286', price: '₹1.42 Cr Onwards' },
    ],

    'sowparnika-whispering-petals': [
      { type: '1 BHK', superBuiltUp: '604', carpetArea: '375', price: '₹50.25 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1036', carpetArea: '643', price: '₹86.20 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1073', carpetArea: '665', price: '₹89.27 Lakhs Onwards' },
      { type: '3 BHK', superBuiltUp: '1187', carpetArea: '736', price: '₹98.76 Lakhs Onwards' },
      { type: '3 BHK', superBuiltUp: '1326', carpetArea: '822', price: '₹1.10 Cr Onwards' },
    ],

    'sowparnika-euphoria-in-the-east': [
      { type: '1 BHK', superBuiltUp: '540', carpetArea: '351', price: '₹42 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '911', carpetArea: '621', price: '₹77.43 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1092', carpetArea: '682', price: '₹92.81 Lakhs Onwards' },
      { type: '3 BHK', superBuiltUp: '1191', carpetArea: '810', price: '₹1.01 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1532', carpetArea: '1042', price: '₹1.24 Cr Onwards' },
    ],

    'sowparnika-rhythm-of-rain': [
      { type: '1 BHK', superBuiltUp: '543', carpetArea: '337', price: '₹50.50 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '940', carpetArea: '583', price: '₹87.42 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1157', carpetArea: '718', price: '₹1.08 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1194', carpetArea: '741', price: '₹1.11 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1582', carpetArea: '981', price: '₹1.47 Cr Onwards' },
    ],

    'sumadhura-sarang': [
      { type: '3 BHK Smart', superBuiltUp: '1655', carpetArea: '1100', price: '₹1.68 Cr Onwards' },
      { type: '3 BHK Classic', superBuiltUp: '1920', carpetArea: '1280', price: '₹1.89 Cr Onwards' },
      { type: '4 BHK Smart', superBuiltUp: '2135', carpetArea: '1423', price: '₹2.55 Cr Onwards' },
      { type: '4 BHK Classic', superBuiltUp: '2580', carpetArea: '1720', price: '₹2.58 Cr Onwards' },
    ],

    'serene-heights': [
      { type: '2.5 BHK', superBuiltUp: '1634', carpetArea: '990', price: '₹1.35 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1931', carpetArea: '1243', price: '₹1.59 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '2030', carpetArea: '1286', price: '₹1.67 Cr Onwards' },
    ],

    'modern-spaaces-neon': [
      { type: '2 BHK', superBuiltUp: '1230', carpetArea: '806', price: '₹79 Lakhs Onwards' },
      { type: '3 BHK', superBuiltUp: '1553', carpetArea: '1020', price: '₹1.10 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1740', carpetArea: '1150', price: '₹1.22 Cr Onwards' },
    ],

    'provident-capella': [
      { type: '1 BHK', superBuiltUp: '568', carpetArea: '360', price: '₹45 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '879', carpetArea: '550', price: '₹89 Lakhs Onwards' },
      { type: '2.5 BHK', superBuiltUp: '1106', carpetArea: '640', price: '₹1.09 Cr Onwards' },
    ],

    'sumadhura-edition': [
      { type: '2 BHK Classic', superBuiltUp: '1280', carpetArea: '896', price: '₹1.66 Cr Onwards' },
      { type: '2 BHK Classic', superBuiltUp: '1360', carpetArea: '952', price: '₹1.80 Cr Onwards' },
      { type: '3 BHK Smart', superBuiltUp: '1490', carpetArea: '1043', price: '₹1.93 Cr Onwards' },
      { type: '3 BHK Grand', superBuiltUp: '1920', carpetArea: '1344', price: '₹2.55 Cr Onwards' },
      { type: '4 BHK Smart', superBuiltUp: '1960', carpetArea: '1372', price: '₹2.54 Cr Onwards' },
    ],

    'brigade-avalon': [
      { type: '3.5 BHK', superBuiltUp: '2765', carpetArea: '1550', price: '₹4.62 Cr Onwards' },
      { type: '3.5 BHK', superBuiltUp: '2933', carpetArea: '1612', price: '₹4.76 Cr Onwards' },
      { type: '4 BHK', superBuiltUp: '3862', carpetArea: '2187', price: '₹6.67 Cr Onwards' },
    ],

    'sumadhura-solace': [
      { type: '3 BHK Elite', superBuiltUp: '1705', carpetArea: '1159', price: '₹2.47 Cr Onwards' },
      { type: '3 BHK Elite', superBuiltUp: '1740', carpetArea: '1183', price: '₹2.84 Cr Onwards' },
      { type: '3 BHK Regal', superBuiltUp: '2120', carpetArea: '1441', price: '₹3.25 Cr Onwards' },
      { type: '4 BHK Elite', superBuiltUp: '2270', carpetArea: '1544', price: '₹3.78 Cr Onwards' },
    ],

    'evergreen-at-prestige-raintree-park': [
      { type: '2 BHK', superBuiltUp: '1174', carpetArea: '739', price: '₹1.60 Cr Onwards' },
      { type: '2 BHK', superBuiltUp: '1526', carpetArea: '961', price: '₹2.00 Cr Onwards' },
      { type: '3 BHK + 2T', superBuiltUp: '1461', carpetArea: '919', price: '₹2.01 Cr Onwards' },
      { type: '3 BHK + 3T', superBuiltUp: '1647', carpetArea: '1036', price: '₹2.21 Cr Onwards' },
      { type: '4 BHK + Maid', superBuiltUp: '2271', carpetArea: '1429', price: '₹3.07 Cr Onwards' },
    ],

    'merusri-antelopes-villas': [
      { type: '4 BHK Villa (Type A)', superBuiltUp: '3428', carpetArea: '2125', price: '₹3.85 Cr Onwards' },
      { type: '4 BHK Villa (Type B)', superBuiltUp: '3502', carpetArea: '2171', price: '₹3.95 Cr Onwards' },
      { type: '4 BHK Villa (Premium)', superBuiltUp: '3874', carpetArea: '2402', price: '₹4.20 Cr Onwards' },
    ],

    '4bhk-luxury-villas-merusri-antelopes-devanahalli-bangalore': [
      { type: '4 BHK Villa (Type A)', superBuiltUp: '3428', carpetArea: '2125', price: '₹3.85 Cr Onwards' },
      { type: '4 BHK Villa (Type B)', superBuiltUp: '3502', carpetArea: '2171', price: '₹3.95 Cr Onwards' },
      { type: '4 BHK Villa (Premium)', superBuiltUp: '3874', carpetArea: '2402', price: '₹4.20 Cr Onwards' },
    ],

    'godrej-msr-city': [
      { type: '2 BHK', superBuiltUp: '1200', carpetArea: '744', price: '₹1.23 Cr Onwards' },
      { type: '2 BHK', superBuiltUp: '1347', carpetArea: '835', price: '₹1.35 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1690', carpetArea: '1048', price: '₹1.65 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1936', carpetArea: '1200', price: '₹1.85 Cr Onwards' },
    ],

    'solcrest-bricks-milestones': [
      { type: '2 BHK', superBuiltUp: '1332', carpetArea: '826', price: '₹1.40 Cr Onwards' },
      { type: '3 BHK (2T)', superBuiltUp: '1516', carpetArea: '940', price: '₹1.50 Cr Onwards' },
      { type: '3 BHK+', superBuiltUp: '1764', carpetArea: '1094', price: '₹1.80 Cr Onwards' },
      { type: '3 BHK + Study', superBuiltUp: '1992', carpetArea: '1235', price: '₹2.07 Cr Onwards' },
      { type: '4 BHK', superBuiltUp: '2164', carpetArea: '1342', price: '₹2.30 Cr Onwards' },
    ],

    'bricks-and-milestones-solcrest-off-hennur-road-north-bangalore': [
      { type: '2 BHK', superBuiltUp: '1332', carpetArea: '826', price: '₹1.40 Cr Onwards' },
      { type: '3 BHK (2T)', superBuiltUp: '1516', carpetArea: '940', price: '₹1.50 Cr Onwards' },
      { type: '3 BHK+', superBuiltUp: '1764', carpetArea: '1094', price: '₹1.80 Cr Onwards' },
      { type: '3 BHK + Study', superBuiltUp: '1992', carpetArea: '1235', price: '₹2.07 Cr Onwards' },
      { type: '4 BHK', superBuiltUp: '2164', carpetArea: '1342', price: '₹2.30 Cr Onwards' },
    ],

    'abhee-aaria': [
      { type: '1 BHK', superBuiltUp: '550', carpetArea: '341', price: '₹79 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '907', carpetArea: '563', price: '₹1.00 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1337', carpetArea: '829', price: '₹1.45 Cr Onwards' },
      { type: '4 BHK + Home Office', superBuiltUp: '2100', carpetArea: '1302', price: '₹2.30 Cr Onwards' },
    ],

    'abhee-celestial-city': [
      { type: '2 BHK', superBuiltUp: '1000', carpetArea: '620', price: '₹1.51 Cr Onwards' },
      { type: '2.5 BHK', superBuiltUp: '1300', carpetArea: '806', price: '₹1.80 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1600', carpetArea: '992', price: '₹2.10 Cr Onwards' },
    ],

    'godrej-woods': [
      { type: '2 BHK', superBuiltUp: '1000', carpetArea: '620', price: '₹1.51 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹1.90 Cr Onwards' },
    ],

    'tata-varnam': [
      { type: '2 BHK', superBuiltUp: '1000', carpetArea: '620', price: '₹1.60 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹2.00 Cr Onwards' },
      { type: '4 BHK', superBuiltUp: '1800', carpetArea: '1116', price: '₹2.50 Cr Onwards' },
      { type: '5 BHK Duplex', superBuiltUp: '2500', carpetArea: '1550', price: '₹3.50 Cr Onwards' },
    ],

    'alembic-cloud-forest': [
      { type: '1 BHK', superBuiltUp: '709', carpetArea: '439', price: '₹76 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1320', carpetArea: '818', price: '₹1.41 Cr Onwards' },
      { type: '3 BHK + 3T', superBuiltUp: '1650', carpetArea: '1023', price: '₹1.79 Cr Onwards' },
      { type: '4.5 BHK', superBuiltUp: '2500', carpetArea: '1550', price: '₹2.67 Cr Onwards' },
    ],

    'the-earthscape': [
      { type: '3 BHK', superBuiltUp: '1844', carpetArea: '1143', price: '₹1.84 Cr Onwards' },
      { type: '3 BHK Plus', superBuiltUp: '2044', carpetArea: '1267', price: '₹2.08 Cr Onwards' },
      { type: '3.5 BHK', superBuiltUp: '2197', carpetArea: '1362', price: '₹2.23 Cr Onwards' },
    ],

    'nbr-soul-of-the-seasons': [
      { type: '2 BHK', superBuiltUp: '1100', carpetArea: '682', price: '₹1.54 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹1.80 Cr Onwards' },
    ],

    'ncc-urban-retreat': [
      { type: '4 BHK Villa', superBuiltUp: '3200', carpetArea: '1984', price: '₹5.50 Cr Onwards' },
      { type: '5 BHK Villa', superBuiltUp: '3800', carpetArea: '2356', price: '₹6.50 Cr Onwards' },
    ],

    'bren-parkcity': [
      { type: '3 BHK', superBuiltUp: '1500', carpetArea: '930', price: '₹1.72 Cr Onwards' },
    ],

    'cumins-sanctum': [
      { type: '2 BHK', superBuiltUp: '1100', carpetArea: '682', price: '₹1.75 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹2.10 Cr Onwards' },
    ],

    'bren-avaana': [
      { type: '3 BHK', superBuiltUp: '1500', carpetArea: '930', price: '₹1.49 Cr Onwards' },
    ],

    'bren-ananta': [
      { type: '3 BHK', superBuiltUp: '1500', carpetArea: '930', price: '₹1.47 Cr Onwards' },
    ],

    'engrace-vista': [
      { type: '3 BHK', superBuiltUp: '2116', carpetArea: '1312', price: '₹1.50 Cr Onwards' },
    ],

    'green-storeys': [
      { type: '2 BHK', superBuiltUp: '1100', carpetArea: '682', price: '₹1.35 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹1.65 Cr Onwards' },
    ],

    'soulace-modern-spaaces': [
      { type: '4 BHK Villa', superBuiltUp: '2800', carpetArea: '1736', price: '₹3.72 Cr Onwards' },
      { type: '5 BHK Villa', superBuiltUp: '3500', carpetArea: '2170', price: '₹4.50 Cr Onwards' },
    ],

    'birla-trimaya': [
      { type: '1 BHK', superBuiltUp: '559', carpetArea: '489', price: '₹92 Lakhs Onwards' },
      { type: '2 BHK', superBuiltUp: '1160', carpetArea: '810', price: '₹1.36 Cr Onwards' },
      { type: '3 BHK + 3T', superBuiltUp: '1580', carpetArea: '1100', price: '₹1.66 Cr Onwards' },
    ],

    'amrutha-lakevista': [
      { type: '3 BHK 2T', superBuiltUp: '1520', carpetArea: '942', price: '₹1.72 Cr Onwards' },
      { type: '3 BHK 3T', superBuiltUp: '1840', carpetArea: '1141', price: '₹2.06 Cr Onwards' },
      { type: '3 BHK Premium', superBuiltUp: '2030', carpetArea: '1259', price: '₹2.27 Cr Onwards' },
    ],

    '3bhk-flats-for-sale-amrutha-lakevista-by-amrutha-shelters-whitefield-bangalore': [
      { type: '3 BHK 2T', superBuiltUp: '1520', carpetArea: '942', price: '₹1.72 Cr Onwards' },
      { type: '3 BHK 3T', superBuiltUp: '1840', carpetArea: '1141', price: '₹2.06 Cr Onwards' },
      { type: '3 BHK Premium', superBuiltUp: '2030', carpetArea: '1259', price: '₹2.27 Cr Onwards' },
    ],

    'merusri-sunscape': [
      { type: '3 BHK Villa', superBuiltUp: '2200', carpetArea: '1364', price: '₹2.49 Cr Onwards' },
      { type: '4 BHK Villa', superBuiltUp: '2800', carpetArea: '1736', price: '₹3.20 Cr Onwards' },
    ],

    'sbr-global-queensville': [
      { type: '2 BHK', superBuiltUp: '1100', carpetArea: '682', price: '₹1.20 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1400', carpetArea: '868', price: '₹1.45 Cr Onwards' },
    ],

    'sbr-one-residence': [
      { type: '2.5 BHK', superBuiltUp: '1191', price: '₹1.69 Cr Onwards' },
      { type: '2.5 BHK', superBuiltUp: '1200', price: '₹1.70 Cr Onwards' },
      { type: '2.5 BHK', superBuiltUp: '1310', price: '₹1.85 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1624', price: '₹2.28 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1651', price: '₹2.31 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1692', price: '₹2.37 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1730', price: '₹2.42 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1752', price: '₹2.45 Cr Onwards' },
    ],

    'dsr-evoq': [
      { type: '2 BHK', superBuiltUp: '1227', carpetArea: '822', price: '₹1.37 Cr Onwards' },
      { type: '3 BHK Compact', superBuiltUp: '1560', carpetArea: '1045', price: '₹1.79 Cr Onwards' },
      { type: '3 BHK Large', superBuiltUp: '1719', carpetArea: '1151', price: '₹1.96 Cr Onwards' },
      { type: '3 BHK Corner', superBuiltUp: '1978', carpetArea: '1325', price: '₹2.28 Cr Onwards' },
      { type: '4 BHK', superBuiltUp: '2362', carpetArea: '1582', price: '₹2.71 Cr Onwards' },
    ],

    'sbr-minara': [
      { type: '3 BHK + 2T', superBuiltUp: '1290', carpetArea: '801', price: '₹1.36 Cr Onwards' },
      { type: '3 BHK + 2T', superBuiltUp: '1357', carpetArea: '842', price: '₹1.35 Cr Onwards' },
      { type: '3 BHK + 3T', superBuiltUp: '1578', carpetArea: '986', price: '₹1.58 Cr Onwards' },
      { type: '4 BHK + 3T', superBuiltUp: '2028', carpetArea: '1273', price: '₹2.03 Cr Onwards' },
    ],

    'sbr-magnus': [
      { type: '2 BHK', superBuiltUp: '980', carpetArea: '608', price: '₹1.05 Cr Onwards' },
      { type: '2.5 BHK', superBuiltUp: '1202', carpetArea: '745', price: '₹1.20 Cr Onwards' },
      { type: '3 BHK', superBuiltUp: '1561', carpetArea: '968', price: '₹1.40 Cr Onwards' },
    ],
  },
};
