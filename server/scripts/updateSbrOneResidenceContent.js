/**
 * Apply SBR One Residence write-up from Google Doc (SEO + detail sections + FAQs).
 *
 * Usage (from server/): node scripts/updateSbrOneResidenceContent.js
 */
require('../config/loadEnv');

const connectDB = require('../config/db');
const Project = require('../models/Project');

const SLUG = 'sbr-one-residence';

const payload = {
  publicDisplayName:
    'SBR One Residence 2.5bhk and 3bhk Apartments in Hopefarm Whitefield  Bengaluru  | Floor Plans | Pricing | Amenities | Location | FAQs',
  seoTitle:
    'SBR One Residence 2.5bhk and 3bhk Apartments in Hopefarm Whitefield  Bengaluru  | Floor Plans | Pricing | Amenities | Location | FAQs',
  seoDescription:
    'Explore SBR One Residence 2.5 & 3 BHK apartments in Hopefarm, Whitefield, Bengaluru.  930 units from ₹1.65 Cr. Infinity pool, bowling alley & premium amenities.',
  seoKeywords: [
    '2.5 BHK apartments for sale in Hopefarm Whitefield Bangalore',
    '3 BHK apartments for sale near Whitefield Bengaluru',
    'apartments for sale near Whitefield Bangalore',
    'luxury 2.5bhk and 3bhk apartments for sale in Hope Farm Bangalore',
    'SBR One Residence 2.5bhk and 3bhk floor plan',
    '2.5bhk flats near Sri Sathya Sai Hospital',
    'spacious 3bhk flats near Nallurhalli Lake Park',
    'premium 3bhk apartments for sale in Hope Farm Bangalore',
    'SBR One Residence 2.5bhk floor plan',
    'SBR One Residence 3bhk floor plan',
    'SBR One Residence Master Plan',
    'SBR One Residence Brochure',
    'SBR One Residence Price',
    'SBR One Residence Location',
    '2.5bhk flats near Glentree Academy',
    '3bhk flats near Windmill Craftworks',
    '3bhk flats near ITPL Bus Stop',
    'SBR One Residence Amenities',
    'Community features at SBR One Residence',
    'SBR One Residence Address',
    'SBR One Residence Possession',
    'SBR One Residence',
    'SBR Group Bangalore',
    'Hopefarm Whitefield apartments',
  ],
  description: `SBR One Residence is a landmark residential development in the heart of Hope Farm, offering thoughtfully designed **2.5 BHK apartments for sale in Hopefarm Whitefield Bangalore** and **3 BHK apartments for sale near Whitefield Bengaluru**. Developed to meet the evolving needs of modern homebuyers, the project combines premium construction, contemporary architecture, and excellent connectivity to major IT hubs, educational institutions, healthcare centers, and metro stations.

Home seekers looking for **apartments for sale near Whitefield Bangalore** will find exceptional value in this vibrant residential community. The project features **luxury 2.5bhk and 3bhk apartments for sale in Hope Farm Bangalore** with spacious interiors, efficient layouts, and premium specifications. Buyers can explore the **SBR One Residence 2.5bhk and 3bhk floor plan** to choose a home that perfectly matches their lifestyle requirements.`,
  detailSections: {
    about: {
      title:
        ' Project Details of SBR One Residence 2.5bhk & 3 BHK  Apartments in Hopefarm Whitefield Bangalore',
      lead: '"Where Connectivity Meets Contemporary Living."',
      body: `Strategically located, SBR One Residence offers **2.5bhk flats near Sri Sathya Sai Hospital** and **spacious 3bhk flats near Nallurhalli Lake Park**, ensuring residents enjoy both urban convenience and natural surroundings. Prospective buyers can access the SBR One Residence Brochure for detailed project insights, including the SBR One Residence Amenities, master plan, and specifications. With a prime SBR One Residence Address in Hope Farm and clear information on SBR One Residence Possession, this project stands out among the most sought-after **premium 3bhk apartments for sale in Hope Farm Bangalore**.`,
    },
    unitConfiguration: {
      title: 'Floor Plans & Pricing:',
      lead: 'Find the Perfect Space, Priced for Your Future at SBR One Residence',
      body: `Explore thoughtfully designed homes with the **SBR One Residence 2.5bhk floor plan** and **SBR One Residence 3bhk floor plan**, crafted to maximize space, comfort, and functionality. The project offers well-planned residences that cater to modern families seeking premium living in Hope Farm, Whitefield. Buyers can review the **SBR One Residence Master Plan** to understand the project's layout, open spaces, and amenity zones. For detailed specifications, unit configurations, and pricing information, download the **SBR One Residence Brochure**. Discover the latest **SBR One Residence Price** details and find a home that suits your lifestyle and investment goals.`,
    },
    location: {
      title: 'Location & Neighbourhood',
      lead: 'Stay Connected to the Heart of Hope Farm at SBR One Residence.',
      body: `The strategic **SBR One Residence Location** at Hope Farm, Whitefield offers excellent connectivity to major IT hubs, educational institutions, healthcare facilities, and lifestyle destinations. Its prime location makes daily commuting convenient while ensuring residents enjoy a well-connected urban lifestyle.

Homebuyers seeking **2.5bhk flats near Sri Sathya Sai Hospital** and **2.5bhk flats near Glentree Academy** will appreciate the project's proximity to essential services. The development also features **3bhk flats near Windmill Craftworks** and **3bhk flats near ITPL Bus Stop**, making it ideal for professionals working in Whitefield's technology corridor. Additionally, residents can enjoy nature and recreation with **spacious 3bhk flats near Nallurhalli Lake Park**, offering a balanced lifestyle amidst the city's growth.`,
    },
    amenities: {
      title: 'Amenities & Lifestyle',
      lead: 'World-Class Amenities, Extraordinary Living at SBR One Residence.',
      body: `Designed to elevate everyday living, the **SBR One Residence Amenities** offer a perfect blend of comfort, recreation, wellness, and community engagement. Residents can enjoy thoughtfully curated lifestyle features, including a modern clubhouse, swimming pool, fitness center, sports facilities, landscaped gardens, children's play areas, and dedicated leisure spaces.

The premium **Community features at SBR One Residence** are crafted to foster social connections and promote a balanced lifestyle for families of all ages. With ample open spaces, wellness zones, and entertainment amenities, SBR One Residence creates a vibrant residential environment where residents can relax, socialize, and experience contemporary urban living at its finest.`,
    },
    developer: {
      title: 'About Sbr Group Developer :',
      body: `**SBR Group** is a Bengaluru-based real estate developer known for delivering residential and commercial projects across key growth corridors of the city. With a focus on quality construction, innovative design, and customer satisfaction, the developer has established a strong presence in East Bengaluru. Over the years, SBR Group has developed a diverse portfolio of apartments, plotted developments, and mixed-use projects that cater to modern homebuyers and investors. The company emphasizes strategic locations, contemporary amenities, and sustainable development practices. Through projects like SBR One Residence, SBR Group continues to create thoughtfully planned communities that offer long-term value and an enhanced lifestyle experience.`,
    },
    faq: {
      intro: 'FAQs on SBR One Residence Floor Plans, Location & Connectivity',
    },
  },
  faqs: [
    {
      question: 'What are the key features of the SBR One Residence 3BHK Floor Plan?',
      answer:
        'The SBR One Residence 3BHK Floor Plan is thoughtfully designed with spacious living areas, well-ventilated bedrooms, modern kitchens, and functional layouts that cater to the needs of contemporary families seeking comfort and convenience.',
    },
    {
      question: 'Are SBR One Residence 2.5BHK apartments near Delhi Public School Whitefield?',
      answer:
        'Yes, SBR One Residence enjoys a strategic location in Hopefarm, Whitefield, offering convenient access to Delhi Public School Whitefield, making it an attractive choice for families with school-going children.',
    },
    {
      question: 'How close is SBR One Residence to Hopefarm Channasandra Metro Station?',
      answer:
        'SBR One Residence is well connected to Hopefarm Channasandra Metro Station, enabling residents to enjoy seamless access to key employment hubs and major areas across Bangalore.',
    },
    {
      question:
        'Is SBR One Residence a good option for buyers looking for 2.5BHK apartments near Sri Sathya Sai Hospital?',
      answer:
        "Yes, the project's location near Sri Sathya Sai Hospital provides residents with easy access to quality healthcare facilities, adding to the convenience of everyday living.",
    },
    {
      question: 'Are SBR One Residence apartments well connected to ITPL Bus Stop?',
      answer:
        'The project offers excellent connectivity to ITPL Bus Stop and major IT parks in Whitefield, making it an ideal residential choice for working professionals employed in nearby tech hubs.',
    },
  ],
};

async function main() {
  await connectDB();

  const existing = await Project.findOne({ slug: SLUG }).select('_id name slug').lean();
  if (!existing) {
    console.error(`Project not found: ${SLUG}`);
    process.exit(1);
  }

  await Project.updateOne({ _id: existing._id }, { $set: payload });
  console.log(`Updated write-up for ${existing.name} (${SLUG})`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err?.message || err);
    process.exit(1);
  });
