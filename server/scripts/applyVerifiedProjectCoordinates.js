/**
 * Apply verified Google Place lat/lng + full addresses to MongoDB projects.
 *
 * Usage (from server/):
 *   node scripts/applyVerifiedProjectCoordinates.js
 *   node scripts/applyVerifiedProjectCoordinates.js --dry-run
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');

const dryRun = process.argv.includes('--dry-run');

/** Sheet project name → DB slug when fuzzy match is unreliable. */
const SLUG_BY_SHEET_NAME = {
  'atco la vivant villaments': 'atco-la-vivant-villaments-for-sale-price-floor-plans',
  'daintree phase 3': 'mana-daintree-phase3-4bhk-triplex-villas-for-sale-kallahalli-sarjapur-road-bangalore',
  'atco la vivant': 'atco-la-vivant-uber-luxury-villas-for-sale-attibele-sarjapur-road-bangalore',
  'jrc palladio': 'jrc-projects-jrc-palladio-4bhk-triplex-villas-for-sale-off-attibele-sarjapur-road-bangalore',
  'birla evara': 'birla-evara-3bhk-4bhk-apartments-kodathi-sarjapur-road-bangalore',
  'jrc kanso': 'jrc-kanso-4bhk-villas-near-sarjapur-attibele-road-bangalore',
  'jrc wild woods': 'jrc-projects-wild-woods-2bhk-3bhk-apartments-sarjapur-road-bangalore',
  'isha hilife': 'isha-hilife-2bhk-and-3bhk-apartments-near-hoskote-whitefield-bengaluru',
  'anahata': 'ishtika-anahata-2bhk-3bhk-apartments-near-soukya-road-whitefield-bangalore',
  'godrej parkshire': 'godrej-parkshire-2bhk-and-3bhk-apartments-on-whitefield-hoskote-road-bangalore',
  'onyx by modern spaaces': 'modern-spaaces-onyx-2bhk-3bhk-apartments-for-sale-chikka-thirupati-sarjapur-road-bangalore',
  'sowparnika whispering petals': 'sowparnika-whispering-petals',
  'sowparnika euphoria in the east': 'sowparnika-euphoria-in-the-east-1bhk-2bhk-3bhk-apartments-near-dps-whitefield-bangalore',
  'sowparnika rhythm of rain': 'sowparnika-rhythm-of-rain-2bhk-3bhk-apartments-off-soukya-road-whitefield-bangalore',
  'sumadhura sarang': 'sumadhura-sarang-2bhk-3bhk-4bhk-luxury-apartments-doddabanaghalli-hoskote-road-whitefield-bangalore',
  'serene heights': 'modern-spaaces-serene-heights-2bhk-3bhk-apartments-sompura-gate-sarjapur-road-bangalore',
  'modern spaaces neon': 'modern-spaaces-neon-2bhk-3bhk-apartments-on-chikka-tirupati-road-sarjapur-bangalore',
  'provident capella': 'provident-capella-1bhk-2bhk-3bhk-apartments-on-soukya-road-whitefield-bangalore',
  'sumadhura capitol residences': 'sumadhura-capitol-residences-3bhk-4bhk-apartments-at-hopefarm-junction-whitefield-bangalore',
  'sumadhura edition': 'sumadhura-edition-2bhk-3bhk-4bhk-apartments-nallurahalli-road-whitefield-bangalore',
  'brigade avalon': 'brigade-avalon-3bhk-4bhk-apartments-on-whitefield-main-road-whitefield-bangalore',
  'sumadhura solace': 'sumadhura-solace-3bhk-4bhk-apartments-on-marathahalli-main-road-thubarahalli-whitefield-bangalore',
  'evergreen at prestige raintree park': 'prestige-evergreen-raintree-park-1bhk-2bhk-3bhk-4bhk-apartments-whitefield-main-road-varthur-bangalore',
  'merusri antelopes villas': '4bhk-luxury-villas-merusri-antelopes-devanahalli-bangalore',
  'barca at godrej msr city': 'godrej-msr-city',
  'solcrest by bricks & milestones': 'bricks-and-milestones-solcrest-off-hennur-road-north-bangalore',
  'abhee aaria': 'abhee-aaria-1bhk-to-4-5bhk-apartments-sarjapur-road-bangalore',
  'abhee celestial city': 'abhee-celestial-city-2bhk-3bhk-apartments-on-varthur-sarjapur-road-bangalore',
  'godrej woods': 'godrej-woods',
  'tata varnam': 'tata-housing-varnam-2bhk-3bhk-4bhk-5bhk-duplex-apartments-near-shettigere-devanahalli-north-bangalore',
  'alembic cloud forest': 'alembic-cloud-forest',
  'the earthscape': 'the-earthscape-by-bricks-and-milestones-in-gunjur-whitefield-sarjapur-main-road-bangalore',
  'nbr soul of the seasons': 'nbr-soul-of-the-seasons-2bhk-3bhk-apartments-off-sarjapur-road-mullur-bangalore',
  'ncc urban retreat': 'ncc-urban-retreat',
  'bren park city': '3bhk-apartments-for-sale-bren-park-city-hulimangala-electronic-city-south-bangalore',
  'cummins sanctum': 'cumins-sanctum-2bhk-3bhk-apartments-near-amruthahalli-jakkur-north-bangalore',
  'bren avaana': 'south-bangalorebren-avaana-3bhk-apartments-on-kanakapura-road-south-bangalore',
  'bren ananta': 'south-bangalorebren-corporation-bren-ananta-3bhk-apartments-on-kanakapura-main-road-south-bangalorebren-ananta',
  'engrace vista by modern spaaces': 'engrace-vista-modern-spaaces-3bhk-apartments-near-sompura-gate-sarjapur-road-bangalore',
  'green storeys by modern spaaces': 'green-storeys-modern-spaaces-2bhk-3bhk-apartments-sompura-gate-sarjapur-road-bangalore',
  'soulace by modern spaaces': 'modern-spaaces-soulace-4bhk-5bhk-independent-villas-sompura-gate-sarjapur-road-bangalore',
  'birla trimaya': 'birla-estates-trimaya-1bhk-2bhk-3bhk-apartments-for-sale-near-shettigere-devanahalli-north-bangalore',
  'nambiar district 25': 'nambiar-district-25-by-nambiar-builders-bangalore',
  'amrutha lake vista': '3bhk-flats-for-sale-amrutha-lakevista-by-amrutha-shelters-whitefield-bangalore',
  'merusri sunscape villas': '3bhk-4bhk-villas-for-sale-merusri-sunscape-devanahalli-bangalore',
  'sbr global queensville': 'sbr-global-queens-ville-2bhk-3bhk-apartments-for-sale-mysore-road-kumbalgodu-bangalore',
  'sbr one residence': 'sbr-one-residence-2bhk-and-3bhk-apartments-in-hopefarm-whitefield-bengaluru',
  'dsr evoq': 'flats-for-sale-dsr-evoq-by-dsr-group-hopefarm-whitefield-bangalore',
  'sbr minara': 'sbr-minara-2bhk-3bhk-apartments-on-whitefield-hoskote-road-seegehalli-bangalore',
  'sbr magnus': 'sbr-magnus-2bhk-3bhk-apartments-near-kattamanallur-junction-whitefield-bangalore',
};

/** Verified coordinates from Google Place lookups (skip rows without lat/lng). */
const ROWS = [
  { name: 'ATCO La Vivant Villaments', address: 'RQCC+872 ATCO La Vivant, Handenahalli, Sarjapur, Bangalore, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8207674, lng: 77.7706536, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJgS2V9ddzrjsRdRkxVgI_XMk' },
  { name: 'Daintree Phase 3', address: 'Sy No 128/1 and 128/2, V Kallahalli Hobli, Sarjapura, Volagerekallahalli, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8862097, lng: 77.7768964, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJC9tdVt0NrjsRCyZehU7A9-k' },
  { name: 'ATCO La Vivant', address: 'RQCC+872 ATCO La Vivant, Handenahalli, Sarjapur, Bangalore, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8207674, lng: 77.7706536, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJgS2V9ddzrjsRdRkxVgI_XMk' },
  { name: 'JRC Palladio', address: 'Near Indus International School, Billapura Cross, Sarjapura - Attibele Rd, Bilchikkanahalli, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8319295, lng: 77.7738198, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ90A_H0pyrjsRGEQaQoJA6Nc' },
  { name: 'Birla Evara', address: 'Kodathi Village, Varthur Hobli, Chikkakannalli, Bengaluru, Karnataka 560035', area: 'Sarjapur Road', lat: 12.8851234, lng: 77.7039911, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ3QLGTwATrjsRo7gdGuuXWWQ' },
  { name: 'JRC Kanso', address: 'BEML Cooperative Society Layout, S.Medihalli, Bengaluru, Karnataka 562107', area: 'Sarjapur Road', lat: 12.8182422, lng: 77.7744195, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJmbGtIolzrjsRMy9Ij7FVXiw' },
  { name: 'JRC Wild Woods', address: 'Mana Tropicale Rd, Gattahalli, Rayasandra, Bengaluru, Karnataka 560099', area: 'Sarjapur Road', lat: 12.8789674, lng: 77.6909754, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJh75ddz5trjsRCUy2SVza5Uc' },
  { name: 'Isha HiLife', address: 'Sy.no:17, Thirumalashettyhalli Rd, Whitefield, Chikka Tirupathi, Bengaluru, Karnataka 560117', area: 'Whitefield', lat: 12.9830107, lng: 77.7836575, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJq77Fh8EPrjsR3ftv3OIjxHs' },
  { name: 'Anahata', address: 'XQJV+FC7, Thirumalashettyhally, Samethanahalli, Karnataka 560117', area: 'Whitefield', lat: 12.9813819, lng: 77.7939833, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ_f6qPAAPrjsR_pYoEAdENWY' },
  { name: 'Godrej Parkshire', address: '2QWM+MG5, Sarakariguttahalli, Dodda Amanikere, Karnataka 562114', area: 'Hoskote', lat: 13.0466875, lng: 77.7838125, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJF8TNGQMPrjsRMN-r_Zw3BII' },
  { name: 'Onyx by Modern Spaaces', address: 'Chikka Tirupathi Road, Sarjapur Hobli, Anekal Taluk, Mugalur, Bengaluru, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8855654, lng: 77.8164422, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJtySRPwBzrjsRlAIKLyRWHzY' },
  { name: 'Sowparnika Whispering Petals', address: 'Yelachanayakanapura, Hoskote, Karnataka 562114', area: 'Hoskote', lat: 13.0982594, lng: 77.8114779, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJvxm8b3wFrjsRpmJdy2y1BMw' },
  { name: 'Sowparnika Euphoria In The East', address: 'near DPS Whitefield, Doddagattiganabbe, Bengaluru, Karnataka 562114', area: 'Whitefield', lat: 13.0266042, lng: 77.7843792, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJy_zHcloPrjsRvrJHwN9NOlA' },
  { name: 'Sowparnika Rhythm of Rain', address: 'Panchamukhi Anjaneya Swami Rd, near Hope Farm Junction, Samethanahalli, Bengaluru, Karnataka 560117', area: 'Whitefield', lat: 12.9863065, lng: 77.7942149, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJmek-L0sPrjsRuRr7ekdSRow' },
  { name: 'Sumadhura Sarang', address: 'Whitefield - Hoskote Rd, Bidare Agraha, Doddabanahalli, Bengaluru, Karnataka 560115', area: 'Whitefield', lat: 13.0301883, lng: 77.7522795, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJr1SwsH4PrjsRbV_tJcaQ8qE' },
  { name: 'Serene Heights', address: 'Kada Agrahara Rd, Sree Narayana Nagar, Chikkadunnasandra, Yamare, Bengaluru, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8613278, lng: 77.7685599, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ2XFVqYxzrjsRMptcdbRbu9I' },
  { name: 'Modern Spaaces Neon', address: 'M C halli, Chikka Tirupathi Road, Anekal Taluk, Bengaluru, Karnataka 562125', area: 'Sarjapur Road', lat: 12.87016, lng: 77.805367, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJY3uT86FzrjsRUkfUwKsDjgo' },
  { name: 'Provident Capella', address: 'Soukya Rd, Samethanahalli, Bengaluru, Karnataka 560117', area: 'Whitefield', lat: 12.9927661, lng: 77.8060339, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ5e9xYUIPrjsRvpX-tDxFRnw' },
  { name: 'Sumadhura Capitol Residences', address: 'Sy.No. 14, 152 & 158, behind Sumadhura Capitol Towers, Kadugodi Colony, Pattandur Agrahara, K.R.Puram, Bengaluru, Karnataka 560066', area: 'Whitefield', lat: 12.9857926, lng: 77.74892, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJcwIU39UPrjsR6k_oow3rH8o' },
  { name: 'Sumadhura Edition', address: 'XP6H+8J9, Varthur Hobli, Siddapura, Brookefield, Bengaluru, Karnataka 560087', area: 'Whitefield', lat: 12.9608125, lng: 77.7290625, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ--lLTz4TrjsRpumtpJlPnq0' },
  { name: 'Brigade Avalon', address: 'Survey No. 23/1 A, Whitefield Village, Krishnarajapuram Hobli, Palm Meadows, Bengaluru East, Karnataka 560066', area: 'Whitefield', lat: 12.9647562, lng: 77.7484073, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJN7fD6LwPrjsRZIkegglC1TU' },
  { name: 'Sumadhura Solace', address: 'XP4F+5F7, Kumarapalli, Thubarahalli, Whitefield, Bengaluru, Karnataka 560066', area: 'Whitefield', lat: 12.9554374, lng: 77.7237762, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ5e1IatsTrjsRmPi_swfqAMU' },
  { name: 'Evergreen at Prestige Raintree Park', address: 'SH 35, Whitefield Main Rd, Varthur, Whitefield, Bengaluru, Karnataka 560066', area: 'Whitefield', lat: 12.953389, lng: 77.744768, mapsUrl: 'https://www.google.com/maps?q=12.953389,77.744768' },
  { name: 'Merusri Antelopes Villas', address: '6PMF+334, Rayasandra, Karnataka 562110', area: 'Devanahalli', lat: 13.232196, lng: 77.722396, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ2b9DMwAdrjsRf2741COZUfY' },
  { name: 'Barca at Godrej MSR City', address: '5MW6+366, Yerthiganahalli, Akkalenahalli Mallena-Halli, Karnataka 562157', area: 'North Bangalore', lat: 13.1951882, lng: 77.6605679, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJlTRyKYgdrjsR0bOV3o59OUI' },
  { name: 'Solcrest by Bricks & Milestones', address: 'Sy No. 25/1, Bileshivale Main Rd, Rampura Village Hobli, Hennur, Bidarahalli, Bengaluru, Karnataka 562149', area: 'North Bangalore', lat: 13.0525406, lng: 77.6802896, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJg2ROG9wRrjsRUzAsFc3OAsE' },
  { name: 'Abhee Aaria', address: 'Varthur - Sarjapur Rd, opposite Gunjur Lake, Gunjur Village, Bengaluru, Karnataka 560087', area: 'Sarjapur Road', lat: 12.9152289, lng: 77.7381883, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJG1fjSgATrjsRGN4NB22bnEo' },
  { name: 'Abhee Celestial City', address: '24, SH 35, Varthur - Sarjapur Rd, near Dommasandra Circle, Chikkavaderapura, Bengaluru, Karnataka 560087', area: 'Sarjapur Road', lat: 12.8987785, lng: 77.7488578, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJwUfKhM4NrjsRCR2cTutfYuw' },
  { name: 'Godrej Woods', address: '4J5M+293, Srinivaspur, Bengaluru, Karnataka 560064', area: 'North Bangalore', lat: 13.1075625, lng: 77.6334375, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJj5ViR0sZrjsRu-_UH-itL7E' },
  { name: 'Tata Varnam', address: 'Sy No 103, Shettigere, before KIAL Main Road, Devanahalli, Bengaluru, Karnataka 562157', area: 'Devanahalli', lat: 13.1852061, lng: 77.6638787, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ4VckPPMdrjsR01JzMkPH6hE' },
  { name: 'Alembic Cloud Forest', address: 'Shreno Limited Colony, Kadugudi Main Road, Maithri Layout, Whitefield, Bengaluru, Karnataka 560067', area: 'Whitefield', lat: 12.9872436, lng: 77.75816, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJQ8H0Y-APrjsRqQIj0oOQHbk' },
  { name: 'The Earthscape', address: 'Gunjur Rd, Kachamaranahalli, Bengaluru, Karnataka 560087', area: 'Whitefield', lat: 12.9177608, lng: 77.7306977, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJMeHW-HsTrjsR8igBs3DWzVc' },
  { name: 'NBR Soul of The Seasons', address: 'No. 27/3, Kachamaranahalli, Varthur Hobli, Gunjur - Kodati Rd, opp. Sri Sri Ravishankar Vidya Mandir School, Karnataka 560087', area: 'Sarjapur Road', lat: 12.9030486, lng: 77.7321325, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJUXl4g30TrjsR1XOVOdXSqbk' },
  { name: 'NCC Urban Retreat', address: 'Hanumanthappa Layout, Kyalasanahalli, Bengaluru, Karnataka 560077', area: 'North Bangalore', lat: 13.0605601, lng: 77.6569802, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJy6L3MP0RrjsRa0WTQL0kZSY' },
  { name: 'Bren Park City', address: 'RJJR+M95, Hulimangala, Karnataka 560105', area: 'Electronic City', lat: 12.83175, lng: 77.6418611, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJCao4UwBrrjsRs22oG0Q9x9Y' },
  { name: 'Cummins Sanctum', address: '3J94+2W9, Amrutahalli, Jakkuru, Bengaluru, Karnataka 560064', area: 'North Bangalore', lat: 13.0675422, lng: 77.6073749, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJnWk7dwAZrjsRCfX196sUBqE' },
  { name: 'Bren Avaana', address: 'No 254, 6th Cross, Kanakapura Main Rd, Kaggalipura, Bengaluru, Karnataka 560082', area: 'Kanakapura Road', lat: 12.8143303, lng: 77.5121051, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJAUTXGiBBrjsRHqkJVrV840Q' },
  { name: 'Bren Ananta', address: 'Kanakapura Main Rd, next to Art of Living Ashram, Udyapura, Kaggalipura, Karnataka 560082', area: 'Kanakapura Road', lat: 12.8182199, lng: 77.5123439, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJrYjSJwlBrjsR6jxiaDy7K38' },
  { name: 'Engrace Vista by Modern Spaaces', address: 'Kada Agrahara Rd, Chikkadunnasandra, Yamare, Bengaluru, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8636727, lng: 77.7595108, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJzamB2CxzrjsR5uYFK-iBYJY' },
  { name: 'Green Storeys by Modern Spaaces', address: 'Sy.no 44, Kada Agrahara Rd, Sarjapura, Bengaluru, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8632226, lng: 77.7603896, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJVwkMfuNzrjsRpUYeUYXd2Q4' },
  { name: 'Soulace by Modern Spaaces', address: 'Chikkadunnasandra, Kada Agrahara, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8636235, lng: 77.7593002, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJg5mfBBZzrjsRF2fXKU5CJeU' },
  { name: 'Birla Trimaya', address: 'Property No. 103, Shettigere Main Road, before KIAL, Devanahalli, Akkalenahalli Mallena-Halli, Bengaluru, Karnataka 562110', area: 'Devanahalli', lat: 13.1873547, lng: 77.6677468, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ6VYr0RodrjsRugYHFeJi_wc' },
  { name: 'Nambiar District 25', address: 'CD Road, Dommasandra, Domsandra, Karnataka 562125', area: 'Sarjapur Road', lat: 12.8748246, lng: 77.7348603, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ--XzDFFtrjsRe7hZaD2RiXo' },
  { name: 'Amrutha Lake Vista', address: 'Sy No. 36, 1-36/2, Bidare Agrahara Village, Bidare Agraha, Bidarahalli, Bengaluru, Karnataka 560067', area: 'Whitefield', lat: 13.0305548, lng: 77.7493266, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJbxDdn9wPrjsRm5Z0xYy9Q6w' },
  { name: 'Merusri Sunscape Villas', address: '26/6, IVC Rd, Uganavadi Rd, Kempalingapura, Karnataka 562110', area: 'Devanahalli', lat: 13.2325569, lng: 77.6610644, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ9Tj309MdrjsRuhLCsJ8YGjU' },
  { name: 'SBR Global Queensville', address: 'Dodda Aladmara Road, Kumbalgodu, Karnataka 560074', area: 'Kanakapura Road', lat: 12.8883956, lng: 77.4428642, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJ9cicmNs5rjsRhaxSHPRB0cw' },
  { name: 'SBR One Residence', address: '4th Main Road, AB Vajapayee Rd, Maithri Layout, Kadugodi, Bengaluru, Karnataka 560066', area: 'Whitefield', lat: 12.9843123, lng: 77.758614, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJS4v4V98PrjsR8wzfewgGq8E' },
  { name: 'DSR EVOQ', address: 'Vajpayee Road, Krishna Kuteer Phase 2 Rd, 3G Homes Crimson Layout, Channasandra, Bengaluru, Karnataka 560067', area: 'Whitefield', lat: 12.9881962, lng: 77.763678, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJTW5zRgAPrjsRrXsM4hr7-VA' },
  { name: 'SBR Minara', address: '2Q76+VP7, Seegehalli, Krishnarajapuram, Bengaluru, Karnataka 560115', area: 'Whitefield', lat: 13.014736, lng: 77.761825, mapsUrl: 'https://www.google.com/maps?q=13.014736,77.761825' },
  { name: 'SBR Magnus', address: 'Katamnallur Gate Flyover, Whitefield - Hoskote Rd, Sannatammanahalli, Katamnallur, Karnataka 560049', area: 'Whitefield', lat: 13.0513111, lng: 77.7615833, mapsUrl: 'https://www.google.com/maps/place/?q=place_id:ChIJqzLqzvoPrjsR9abdb6mB0ak' },
];

function normalizeKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 8 &&
    lat <= 20 &&
    lng >= 68 &&
    lng <= 98
  );
}

async function main() {
  await connectDB();
  const projects = await Project.find({}).select('_id name slug latitude longitude location area locationLink').lean();
  const bySlug = new Map(projects.map((p) => [String(p.slug || '').toLowerCase(), p]));
  const byName = new Map(projects.map((p) => [normalizeKey(p.name), p]));

  let updated = 0;
  let skipped = 0;
  const missing = [];

  for (const row of ROWS) {
    if (!isValidLatLng(row.lat, row.lng)) {
      skipped += 1;
      continue;
    }
    const key = normalizeKey(row.name);
    const slug = SLUG_BY_SHEET_NAME[key];
    const project = (slug && bySlug.get(slug)) || byName.get(key);
    if (!project) {
      missing.push(row.name);
      continue;
    }

    const patch = {
      location: row.address,
      latitude: row.lat,
      longitude: row.lng,
      locationLink: row.mapsUrl,
    };
    // Keep corridor labels readable for filters / heatmap matching
    if (row.area) patch.area = row.area;

    if (dryRun) {
      console.log(`[dry-run] ${project.name} → ${row.lat}, ${row.lng}`);
    } else {
      await Project.updateOne({ _id: project._id }, { $set: patch });
      console.log(`updated ${project.name}`);
    }
    updated += 1;
  }

  console.log(`\nDone. updated=${updated} skippedNoCoords=${skipped} missing=${missing.length}`);
  if (missing.length) console.log('Missing matches:', missing.join(', '));
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
