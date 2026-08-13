const { listSheetIntegrationsOverview, previewIntegrationSheet } = require('../utils/googleSheets');
const { GENERIC_SERVER_MESSAGE } = require('../utils/safeClientError');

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
      const code = result.errorCode || '';
      if (code === 'unknown_integration') {
        return res.status(404).json({ message: 'Resource not found' });
      }
      if (code === 'not_configured') {
        return res.status(400).json({ message: 'Spreadsheet not configured or Sheets credentials missing' });
      }
      return res.status(502).json({ message: GENERIC_SERVER_MESSAGE });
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
