const mammoth = require('mammoth');
const {
  fetchGoogleDocHtml,
  extractGoogleDocId,
  parseGoogleDocWriteup,
  htmlToWriteupText,
} = require('../lib/parseGoogleDocWriteup');
const { mergeProjectFaqsForImport } = require('../lib/mergeProjectFaqs');
const {
  extractWriteupWithClaude,
  mergeParserAndClaude,
} = require('../lib/extractWriteupWithClaude');

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const isDocxUpload = (file) => {
  if (!file) return false;
  return file.mimetype === DOCX_MIME || /\.docx$/i.test(file.originalname || '');
};

const parseProjectBody = (project) => {
  let projectObj = project;
  if (typeof project === 'string' && project.trim()) {
    try {
      projectObj = JSON.parse(project);
    } catch {
      projectObj = null;
    }
  }
  return projectObj && typeof projectObj === 'object' ? projectObj : null;
};

/**
 * Import a Propz write-up from a Google Doc URL or uploaded DOCX/HTML.
 * Heuristic parse + Claude structured extract → form payload (no Mongo write).
 */
exports.importProjectWriteup = async (req, res) => {
  try {
    let html = '';
    let source = 'file';
    let filename;
    let docId;

    if (req.file) {
      if (isDocxUpload(req.file)) {
        const converted = await mammoth.convertToHtml({ buffer: req.file.buffer });
        html = converted.value || '';
      } else {
        html = req.file.buffer.toString('utf8');
      }
      if (!String(html).trim()) {
        return res.status(400).json({
          success: false,
          message:
            'Could not read content from the uploaded file. Use a .docx export of the Propz write-up template.',
        });
      }
      filename = req.file.originalname;
      source = 'file';
    } else {
      const url = String(req.body?.url || req.body?.docUrl || req.body?.googleDocUrl || '').trim();
      if (!url) {
        return res.status(400).json({
          success: false,
          message: 'Paste a Google Docs link or upload a .docx write-up',
        });
      }
      docId = extractGoogleDocId(url);
      if (!docId) {
        return res.status(400).json({
          success: false,
          message:
            'Invalid Google Docs URL. Paste a link like https://docs.google.com/document/d/DOC_ID/edit',
        });
      }
      html = await fetchGoogleDocHtml(docId);
      source = 'googleDoc';
    }

    const parsed = parseGoogleDocWriteup(html);
    const parserData = {
      ...(docId ? { docId } : {}),
      ...parsed,
      source,
      ...(filename ? { filename } : {}),
    };

    const writeupText = htmlToWriteupText(html);
    let claudeData = null;
    let aiUsed = false;
    let aiError;

    const apiKey = String(process.env.ANTHROPIC_API_KEY || '').trim();
    if (!apiKey) {
      aiError =
        'AI extract is not configured — SEO/sections from template parser only; unit pricing cards and amenity chips may be empty.';
    } else {
      const claudeResult = await extractWriteupWithClaude(writeupText);
      if (claudeResult.ok) {
        claudeData = claudeResult.data;
        aiUsed = true;
      } else {
        console.error('[googleDocController] Claude extract failed:', claudeResult.error);
        aiError =
          'AI extract unavailable — falling back to template parser (SEO/sections only; unit cards may be empty).';
      }
    }

    const { data, meta } = mergeParserAndClaude(parserData, claudeData, { aiUsed, aiError });
    data.source = source;
    if (filename) data.filename = filename;
    if (docId) data.docId = docId;

    const projectObj = parseProjectBody(req.body?.project);
    const addonFaqs = Array.isArray(data.faqs) ? data.faqs : [];
    if (projectObj) {
      data.mergedFaqs = mergeProjectFaqsForImport(projectObj, addonFaqs);
      data.faqAddonCount = addonFaqs.length;
    }

    return res.json({
      success: true,
      data,
      meta: {
        ...meta,
        source,
        writeupChars: writeupText.length,
      },
    });
  } catch (err) {
    const { GENERIC_SERVER_MESSAGE, safeImportClientMessage, looksSensitive, redactForLog } = require('../utils/safeClientError');
    console.error('[googleDocController] import failed:', redactForLog(err));
    const raw = err?.message || '';
    const isClientIssue = /invalid|could not|share|read any content|reach google|upload a \.docx/i.test(raw)
      && !looksSensitive(raw);
    if (isClientIssue) {
      return res.status(400).json({
        success: false,
        message: safeImportClientMessage(err, 'Invalid request'),
      });
    }
    return res.status(500).json({ success: false, message: GENERIC_SERVER_MESSAGE });
  }
};
