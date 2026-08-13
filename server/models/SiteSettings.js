const mongoose = require('mongoose');

const navLinkSchema = new mongoose.Schema(
  {
    id: { type: String, default: '', trim: true },
    label: { type: String, default: '', trim: true },
    href: { type: String, default: '', trim: true },
    external: { type: Boolean, default: false },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const navCtaSchema = new mongoose.Schema(
  {
    id: { type: String, default: '', trim: true },
    type: { type: String, default: 'tel', trim: true }, // tel | link | whatsapp | action
    label: { type: String, default: '', trim: true },
    href: { type: String, default: '', trim: true },
    action: { type: String, default: '', trim: true }, // custom_search | shortlist
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { _id: false },
);

const footerColumnSchema = new mongoose.Schema(
  {
    id: { type: String, default: '', trim: true },
    title: { type: String, default: '', trim: true },
    enabled: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    links: { type: [navLinkSchema], default: [] },
  },
  { _id: false },
);

const siteSettingsSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: 'singleton',
    },
    logoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    siteName: {
      type: String,
      default: 'Propz Realty',
      trim: true,
    },
    /** Homepage FAQ block (SEO). Empty = frontend defaults. */
    homeFaqs: {
      type: [
        {
          question: { type: String, default: '', trim: true },
          answer: { type: String, default: '', trim: true },
        },
      ],
      default: [],
    },
    /** Homepage hero banner images (3–6 recommended). Image-only carousel — no text overlay. */
    homeHeroBanners: {
      type: [
        {
          url: { type: String, default: '', trim: true },
          alt: { type: String, default: '', trim: true },
        },
      ],
      default: [],
    },

    contact: {
      phonePrimary: { type: String, default: '8951615151', trim: true },
      phoneSecondary: { type: String, default: '', trim: true },
      whatsapp: { type: String, default: '8951615151', trim: true },
      email: { type: String, default: 'getintouch@propzrealty.in', trim: true },
      address: {
        type: String,
        default:
          '824, HRBR Layout 1st Block, 1st block, HRBR Extension, Kalyan Nagar, Bengaluru, Karnataka 560043',
        trim: true,
      },
      mapsUrl: { type: String, default: '', trim: true },
      businessHours: { type: String, default: 'Mon–Sat · 10:00 AM – 7:00 PM', trim: true },
      social: {
        instagram: {
          type: String,
          default: 'https://www.instagram.com/propzrealty',
          trim: true,
        },
        facebook: { type: String, default: '', trim: true },
        linkedin: { type: String, default: '', trim: true },
        youtube: { type: String, default: '', trim: true },
        x: { type: String, default: '', trim: true },
      },
    },

    branding: {
      siteName: { type: String, default: '', trim: true },
      logoUrl: { type: String, default: '', trim: true },
      darkLogoUrl: { type: String, default: '', trim: true },
      faviconUrl: { type: String, default: '', trim: true },
      defaultSeoImageUrl: { type: String, default: '', trim: true },
    },

    navigation: {
      desktopLinks: { type: [navLinkSchema], default: undefined },
      mobileLinks: { type: [navLinkSchema], default: undefined },
      headerCtas: { type: [navCtaSchema], default: undefined },
      showAreasMenu: { type: Boolean, default: true },
    },

    footer: {
      companyDescription: {
        type: String,
        default:
          'Verified new launches and ready homes across Bengaluru — private advisory, personalized matches, and guided decisions with Propz Realty.',
        trim: true,
      },
      copyrightText: { type: String, default: '', trim: true },
      disclaimerText: {
        type: String,
        default:
          'Propz Realty is an independent real estate platform and acts as a channel partner for various developers. We are not the official developers or owners of the listed projects. All project details are provided by developers and may change without notice. Users are advised to verify all information directly with the respective developers before making any decisions. Propz Realty is not responsible for any discrepancies or losses arising from the use of this information.',
        trim: true,
      },
      reraText: { type: String, default: '', trim: true },
      showContact: { type: Boolean, default: true },
      showSocial: { type: Boolean, default: true },
      columns: { type: [footerColumnSchema], default: undefined },
    },

    /**
     * Homepage Builder — fixed section list with draft / publish.
     * Not a generic CMS; catalog is defined in lib/homepageSections.js.
     */
    homepage: {
      draftSections: { type: Array, default: undefined },
      publishedSections: { type: Array, default: undefined },
      draftUpdatedAt: { type: Date, default: null },
      publishedAt: { type: Date, default: null },
      /**
       * Enterprise CMS opt-in: 'catalog' (default) keeps the fixed section builder above;
       * 'blocks' lets the homepage render from a free-form CMS block list instead.
       */
      layoutMode: { type: String, enum: ['catalog', 'blocks'], default: 'catalog' },
      blocks: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
    _id: false,
  },
);

module.exports = mongoose.model('SiteSettings', siteSettingsSchema);
