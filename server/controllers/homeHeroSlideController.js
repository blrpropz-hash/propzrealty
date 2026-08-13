const HomeHeroSlide = require('../models/HomeHeroSlide');

const isSafeUrl = (url) => {
  if (!url) return true;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('/')) return trimmed.length <= 500;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const sanitizeSlide = (doc) => {
  if (!doc) return null;
  const o = doc.toObject ? doc.toObject() : doc;
  return {
    _id: o._id,
    desktopImageUrl: o.desktopImageUrl || '',
    mobileImageUrl: o.mobileImageUrl || '',
    heading: o.heading || '',
    subtitle: o.subtitle || '',
    cta1Label: o.cta1Label || '',
    cta1Url: o.cta1Url || '/projects',
    cta2Label: o.cta2Label || '',
    cta2Url: o.cta2Url || '/why-propz',
    overlayStrength: Number.isFinite(o.overlayStrength) ? o.overlayStrength : 15,
    textAlignment: o.textAlignment || 'left',
    animationType: o.animationType || 'fade',
    sortOrder: Number.isFinite(o.sortOrder) ? o.sortOrder : 0,
    isEnabled: o.isEnabled !== false,
    showText: o.showText === true,
    scheduleStart: o.scheduleStart || null,
    scheduleEnd: o.scheduleEnd || null,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
};

const isSlideActiveNow = (slide, now = new Date()) => {
  if (!slide.isEnabled) return false;
  if (slide.scheduleStart && new Date(slide.scheduleStart) > now) return false;
  if (slide.scheduleEnd && new Date(slide.scheduleEnd) < now) return false;
  return Boolean(slide.desktopImageUrl || slide.mobileImageUrl);
};

const getPublicHeroSlides = async (_req, res, next) => {
  try {
    const now = new Date();
    const slides = await HomeHeroSlide.find({ isEnabled: true })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    const active = slides.filter((s) => isSlideActiveNow(s, now)).map(sanitizeSlide);
    return res.status(200).json({ data: active });
  } catch (error) {
    return next(error);
  }
};

const getAdminHeroSlides = async (_req, res, next) => {
  try {
    const slides = await HomeHeroSlide.find().sort({ sortOrder: 1, createdAt: 1 });
    return res.status(200).json({ data: slides.map(sanitizeSlide) });
  } catch (error) {
    return next(error);
  }
};

const parseOptionalDate = (value) => {
  if (value === null || value === '' || value === undefined) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const buildSlidePayload = (body, partial = false) => {
  const { assertNoUnknownKeys, HERO_SLIDE_ALLOWED_KEYS } = require('../utils/adminRequestValidation');
  const gate = assertNoUnknownKeys(body, HERO_SLIDE_ALLOWED_KEYS);
  if (!gate.ok) {
    const err = new Error(gate.errors[0] || 'Validation failed');
    err.statusCode = 400;
    err.errors = gate.errors;
    throw err;
  }

  const payload = {};
  const assign = (key, transform = (v) => v) => {
    if (!partial || body[key] !== undefined) {
      payload[key] = transform(body[key]);
    }
  };

  assign('desktopImageUrl', (v) => String(v || '').trim());
  assign('mobileImageUrl', (v) => String(v || '').trim());
  assign('heading', (v) => String(v || '').trim().slice(0, 200));
  assign('subtitle', (v) => String(v || '').trim().slice(0, 400));
  assign('cta1Label', (v) => String(v || '').trim().slice(0, 60));
  assign('cta1Url', (v) => String(v || '/projects').trim().slice(0, 500));
  assign('cta2Label', (v) => String(v || '').trim().slice(0, 60));
  assign('cta2Url', (v) => String(v || '/why-propz').trim().slice(0, 500));
  assign('overlayStrength', (v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return 55;
    return Math.min(100, Math.max(0, n));
  });
  assign('textAlignment', (v) => {
    const allowed = ['left', 'center', 'right'];
    return allowed.includes(v) ? v : 'left';
  });
  assign('animationType', (v) => {
    const allowed = ['fade', 'slide', 'zoom'];
    return allowed.includes(v) ? v : 'fade';
  });
  assign('sortOrder', (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  });
  assign('isEnabled', (v) => v !== false && v !== 'false' && v !== 0 && v !== '0');
  assign('showText', (v) => v === true || v === 'true' || v === 1 || v === '1');
  assign('scheduleStart', parseOptionalDate);
  assign('scheduleEnd', parseOptionalDate);

  return payload;
};

const validateSlidePayload = (payload) => {
  if (payload.cta1Url && !isSafeUrl(payload.cta1Url)) return 'Invalid CTA 1 URL';
  if (payload.cta2Url && !isSafeUrl(payload.cta2Url)) return 'Invalid CTA 2 URL';
  if (payload.desktopImageUrl && !isSafeUrl(payload.desktopImageUrl)) return 'Invalid desktop image URL';
  if (payload.mobileImageUrl && !isSafeUrl(payload.mobileImageUrl)) return 'Invalid mobile image URL';
  return null;
};

const createHeroSlide = async (req, res, next) => {
  try {
    const payload = buildSlidePayload(req.body || {}, false);
    const err = validateSlidePayload(payload);
    if (err) return next({ statusCode: 400, message: err, errors: [] });

    const count = await HomeHeroSlide.countDocuments();
    if (count >= 12) {
      return next({ statusCode: 400, message: 'Maximum 12 hero slides allowed', errors: [] });
    }

    if (payload.sortOrder === 0) {
      const maxOrder = await HomeHeroSlide.findOne().sort({ sortOrder: -1 }).select('sortOrder').lean();
      payload.sortOrder = maxOrder ? maxOrder.sortOrder + 1 : 0;
    }

    const slide = await HomeHeroSlide.create(payload);
    return res.status(201).json({ message: 'Hero slide created', data: sanitizeSlide(slide) });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const updateHeroSlide = async (req, res, next) => {
  try {
    const { isValidMongoId } = require('../utils/authInputValidation');
    if (!isValidMongoId(req.params.id)) {
      return next({ statusCode: 400, message: 'Validation failed', errors: ['Invalid hero slide id'] });
    }
    const payload = buildSlidePayload(req.body || {}, true);
    const err = validateSlidePayload(payload);
    if (err) return next({ statusCode: 400, message: err, errors: [] });

    const slide = await HomeHeroSlide.findByIdAndUpdate(req.params.id, { $set: payload }, { returnDocument: 'after' });
    if (!slide) return next({ statusCode: 404, message: 'Hero slide not found', errors: [] });

    return res.status(200).json({ message: 'Hero slide updated', data: sanitizeSlide(slide) });
  } catch (error) {
    if (error?.statusCode === 400) {
      return next({ statusCode: 400, message: error.message, errors: error.errors || [] });
    }
    return next(error);
  }
};

const deleteHeroSlide = async (req, res, next) => {
  try {
    const { isValidMongoId } = require('../utils/authInputValidation');
    if (!isValidMongoId(req.params.id)) {
      return next({ statusCode: 400, message: 'Validation failed', errors: ['Invalid hero slide id'] });
    }
    const slide = await HomeHeroSlide.findByIdAndDelete(req.params.id);
    if (!slide) return next({ statusCode: 404, message: 'Hero slide not found', errors: [] });
    return res.status(200).json({ message: 'Hero slide deleted' });
  } catch (error) {
    return next(error);
  }
};

const reorderHeroSlides = async (req, res, next) => {
  try {
    const { parseHeroReorderBody } = require('../utils/adminRequestValidation');
    const parsed = parseHeroReorderBody(req.body);
    if (!parsed.ok) {
      return next({ statusCode: 400, message: 'Validation failed', errors: parsed.errors });
    }

    const ops = parsed.value.order.map((id, index) =>
      HomeHeroSlide.updateOne({ _id: id }, { $set: { sortOrder: index } }),
    );
    await Promise.all(ops);

    const slides = await HomeHeroSlide.find().sort({ sortOrder: 1, createdAt: 1 });
    return res.status(200).json({ message: 'Order updated', data: slides.map(sanitizeSlide) });
  } catch (error) {
    return next(error);
  }
};

/** Install the 2 starter creatives that work on mobile + desktop (/hero/banners/) */
const STARTER_BANNER_PATHS = [
  '/hero/banners/banner-01.png',
  '/hero/banners/banner-02.png',
];

const seedStarterHeroSlides = async (req, res, next) => {
  try {
    const replace =
      req.body?.replace === true ||
      String(req.query?.replace || '').toLowerCase() === 'true' ||
      String(req.query?.replace || '') === '1';

    const existing = await HomeHeroSlide.countDocuments();
    if (existing > 0 && !replace) {
      return next({
        statusCode: 400,
        message:
          'Hero slides already exist. Delete them first, or reinstall with replace=true to load all 6 starters.',
        errors: [],
      });
    }

    if (existing > 0 && replace) {
      await HomeHeroSlide.deleteMany({});
    }

    const docs = STARTER_BANNER_PATHS.map((url, index) => ({
      desktopImageUrl: url,
      mobileImageUrl: url,
      heading: '',
      subtitle: '',
      cta1Label: '',
      cta1Url: '',
      cta2Label: '',
      cta2Url: '',
      overlayStrength: 0,
      textAlignment: 'left',
      animationType: 'fade',
      sortOrder: index,
      isEnabled: true,
      showText: false,
      scheduleStart: null,
      scheduleEnd: null,
    }));

    const created = await HomeHeroSlide.insertMany(docs);
    return res.status(201).json({
      message: `Installed ${created.length} starter banner slides`,
      data: created.map(sanitizeSlide),
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getPublicHeroSlides,
  getAdminHeroSlides,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide,
  reorderHeroSlides,
  seedStarterHeroSlides,
  sanitizeSlide,
};
