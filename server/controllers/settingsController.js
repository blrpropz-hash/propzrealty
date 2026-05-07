const SiteSettings = require('../models/SiteSettings');

const getSettings = async (_req, res, next) => {
  try {
    let settings = await SiteSettings.findById('singleton');
    if (!settings) {
      settings = await SiteSettings.create({ _id: 'singleton' });
    }
    return res.status(200).json({ data: settings });
  } catch (error) {
    return next(error);
  }
};

const isSafeLogoUrl = (url) => {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const { logoUrl, siteName } = req.body || {};

    const update = { updatedAt: new Date() };

    if (typeof logoUrl === 'string') {
      const trimmed = logoUrl.trim();
      if (trimmed && !isSafeLogoUrl(trimmed)) {
        return next({ statusCode: 400, message: 'logoUrl must be a valid http/https URL', errors: [] });
      }
      update.logoUrl = trimmed;
    }

    if (typeof siteName === 'string' && siteName.trim()) {
      update.siteName = siteName.trim().slice(0, 80);
    }

    const settings = await SiteSettings.findByIdAndUpdate(
      'singleton',
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ message: 'Settings updated', data: settings });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getSettings, updateSettings };
