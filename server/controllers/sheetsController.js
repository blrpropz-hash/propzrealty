const { listSheetIntegrationsOverview, previewIntegrationSheet } = require('../utils/googleSheets');

const getSheetsOverview = async (_req, res, next) => {
  try {
    const integrations = listSheetIntegrationsOverview();
    return res.status(200).json({
      integrations,
      credentialsConfigured: integrations.some((i) => i.configured),
    });
  } catch (error) {
    return next(error);
  }
};

const getSheetPreview = async (req, res, next) => {
  try {
    const kind = String(req.params.kind || '').trim().toLowerCase();
    const maxRows = Math.min(Math.max(parseInt(req.query.limit, 10) || 40, 5), 200);
    const result = await previewIntegrationSheet(kind, maxRows);
    if (!result.ok) {
      const msg = result.error || 'Failed to load sheet preview';
      const status =
        msg.includes('Unknown integration') ? 404 : msg.includes('not configured') || msg.includes('credentials') ? 400 : 502;
      return res.status(status).json({ message: msg });
    }
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getSheetsOverview,
  getSheetPreview,
};
