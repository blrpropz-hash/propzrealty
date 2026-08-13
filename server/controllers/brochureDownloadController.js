const BrochureDownload = require('../models/BrochureDownload');
const { appendWhyPropzSheet } = require('../utils/googleSheets');
const { parseBrochureDownloadBody } = require('../utils/requestValidation');
const { normalizePhoneDigits } = require('../utils/authInputValidation');

const trackBrochureDownload = async (req, res, next) => {
  try {
    const parsed = parseBrochureDownloadBody(req.body);
    if (!parsed.ok) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: parsed.errors,
      });
    }

    const {
      projectId,
      brochureUrl,
      projectName,
      source,
      pageUrl,
      deviceType,
      name: bodyName,
      phone: bodyPhone,
      email: bodyEmail,
      userId: bodyUserId,
    } = parsed.value;

    const user = req.user;
    const userId = user?._id ? String(user._id) : bodyUserId;
    const phone = normalizePhoneDigits(user?.phone || bodyPhone);
    const name = String(user?.name || bodyName || '').trim().slice(0, 120);
    const email = String(user?.email || bodyEmail || '')
      .trim()
      .toLowerCase()
      .slice(0, 254);

    const record = await BrochureDownload.create({
      userId,
      phone,
      projectId,
      projectName,
      brochureUrl,
      source,
      pageUrl,
      deviceType,
    });

    // Propz Why Us (WhyPropz) Google Sheet — brochure downloads are a WhyPropz intent signal
    const interestedLabel = projectName
      ? `WhyPropz Brochure - ${projectName}`
      : 'WhyPropz Brochure Download';
    appendWhyPropzSheet({
      name: name || 'Brochure visitor',
      phone: phone || '',
      email: email || '',
      projectInterested: interestedLabel,
      location: pageUrl || '',
      source: source || 'Brochure Download',
      budget: '',
      note: [
        'Brochure download',
        deviceType ? `Device: ${deviceType}` : '',
        brochureUrl ? `URL: ${brochureUrl}` : '',
      ]
        .filter(Boolean)
        .join(' | ')
        .slice(0, 500),
      leadId: String(record._id),
      sheetKind: 'brochure',
    });

    return res.status(201).json({
      message: 'Brochure download recorded',
      data: {
        _id: String(record._id),
        projectId: record.projectId,
        createdAt: record.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { trackBrochureDownload };
