/**
 * Parse Propz project write-up Google Docs (HTML export).
 * Preserves bold as **markdown** for admin + public FormattedTextBlock.
 */

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#8377;/g, '₹')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&quot;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;/g, "'")
}

/** Google Docs class names for bold vary per document — read them from the export stylesheet. */
function parseBoldClassNames(html) {
  const bold = new Set();
  const style = String(html).match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1] || '';
  for (const match of style.matchAll(/\.(c\d+)\{([^}]+)\}/g)) {
    if (/font-weight:\s*700/.test(match[2])) bold.add(match[1]);
  }
  return bold;
}

function spanIsBold(attrs, boldClasses) {
  const classMatch = String(attrs).match(/class="([^"]*)"/i);
  const classes = (classMatch?.[1] || '').split(/\s+/).filter(Boolean);
  if (classes.some((cls) => boldClasses.has(cls))) return true;
  return /font-weight:\s*700/i.test(attrs);
}

function normalizeBoldSpacing(text) {
  return String(text || '')
    .replace(/\*\*\s+/g, '**')
    .replace(/\s+\*\*/g, '**')
    .replace(/([A-Za-z0-9,])(\*\*)/g, '$1 $2')
    .replace(/\*\*([^*]+)\*\*([A-Za-z0-9])/g, '**$1** $2')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripWrappingBold(text) {
  const t = String(text || '').trim();
  if (t.startsWith('**') && t.endsWith('**')) {
    const inner = t.slice(2, -2).trim();
    if (!inner.includes('**')) return inner;
  }
  return t;
}

/** Remove markdown bold markers — for titles, meta labels, FAQ questions, popup copy. */
function stripMarkdownBold(text) {
  return String(text || '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaValue(text, labelPattern) {
  const raw = String(text || '').trim();
  const withoutLabel = raw.replace(labelPattern, '').trim();
  return stripMarkdownBold(withoutLabel);
}

function isFloorPlanSectionHeading(text) {
  const plain = stripMarkdownBold(text).trim();
  return /^(?:Floor\s*Plans|Floors?\s+and\s+Pricings?|Plans\s+and\s+pricing|Pricing\s+and\s+(?:units|plans))/i.test(
    plain,
  );
}

function isAmenitiesSectionHeading(text) {
  const plain = stripMarkdownBold(text).replace(/:$/, '').trim();
  if (!plain || plain.length > 140) return false;
  if (/^Amenities\s*(?:&|and)\s*Lifestyle/i.test(plain)) return true;
  if (/\bAmenities\s*(?:&|and)\s*Lifestyle\b/i.test(plain)) return true;
  if (/\bAmenities$/i.test(plain) && !/FAQ/i.test(plain)) return true;
  return false;
}

function isLocationSectionHeading(text) {
  const plain = stripMarkdownBold(text).replace(/:$/, '').trim();
  if (!plain || plain.length > 140) return false;
  if (/^Locations?\s*(?:&|and)\s*(?:Neighbourhood|Neighborhood)/i.test(plain)) return true;
  if (/\bLocation\s*(?:&|and)\s*(?:Neighbourhood|Neighborhood)/i.test(plain)) return true;
  return false;
}

function isDeveloperSectionHeading(text) {
  const plain = stripMarkdownBold(text).replace(/:$/, '').trim();
  if (/^About\b/i.test(plain) && /Developer|Group|Builder|Shelters|Homes|Corp/i.test(plain)) {
    return true;
  }
  if (/^[\w][\w\s.'&-]{2,58}\s+Developers$/i.test(plain)) return true;
  return false;
}

function isFaqSectionHeading(text) {
  const plain = stripMarkdownBold(text).replace(/:$/, '').trim();
  return (
    /^FAQs?:?$/i.test(plain) ||
    /^FAQs?\s+on\b/i.test(plain) ||
    /^FAQs?\s*[—–-]/i.test(plain) ||
    /add-on.*faqs?/i.test(plain) ||
    /add\s*on\s*faqs?/i.test(plain) ||
    /more\s+faqs?/i.test(plain)
  );
}

function isLikelySectionLead(text) {
  const plain = stripMarkdownBold(text).trim();
  if (!plain || plain.length > 140) return false;
  // Reject long prose that happens to be short enough, but allow short taglines
  // even if they start with "The …" (e.g. "The Right Life at Mana Skanda").
  if (
    plain.length > 70 &&
    /^(?:The |Located|Merusri|Spread|Families|Gated|Isha|Strategically)/i.test(plain)
  ) {
    return false;
  }
  return plain.length <= 100;
}

function splitTextAtMarker(text, startPattern, endPattern) {
  const raw = String(text || '');
  const startMatch = raw.match(startPattern);
  if (!startMatch || startMatch.index === undefined) {
    return { before: raw.trim(), extracted: '' };
  }
  const afterStart = raw.slice(startMatch.index + startMatch[0].length);
  const endMatch = endPattern ? afterStart.match(endPattern) : null;
  const extracted = (endMatch ? afterStart.slice(0, endMatch.index) : afterStart).trim();
  return {
    before: raw.slice(0, startMatch.index).trim(),
    extracted,
  };
}

function nextNonemptyBlockIndex(blocks, startIdx) {
  for (let j = Math.max(0, startIdx); j < blocks.length; j += 1) {
    const plain = stripMarkdownBold(blocks[j]?.text || '');
    if (plain && plain !== '.' && !/^\*+$/.test(plain)) return j;
  }
  return -1;
}

/** Convert one block's inner HTML to text with **bold** markers. */
function htmlInlineToMarkdown(html, boldClasses) {
  let s = String(html || '');
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/span>\s*<span/gi, ' </span><span');

  s = s.replace(/<span([^>]*)>([\s\S]*?)<\/span>/gi, (_full, attrs, inner) => {
    const innerText = htmlInlineToMarkdown(inner, boldClasses);
    return spanIsBold(attrs, boldClasses) ? `**${innerText}**` : innerText;
  });

  s = s.replace(/<[^>]+>/g, '');
  return normalizeBoldSpacing(decodeHtmlEntities(s));
}

function extractBlocks(html) {
  const boldClasses = parseBoldClassNames(html);
  const blocks = [];
  // Google Docs uses h1 for main about title; h2/h3 for section titles; p for body.
  const re = /<(p|h1|h2|h3)[^>]*>([\s\S]*?)<\/\1>/gi;
  let match = re.exec(html);
  while (match) {
    const tag = match[1].toLowerCase();
    const text = htmlInlineToMarkdown(match[2], boldClasses);
    const plain = stripMarkdownBold(text);
    if (text && plain && !/^\*+$/.test(plain)) {
      blocks.push({ tag, text });
    }
    match = re.exec(html);
  }
  return blocks;
}

function collectBoldPhrases(text) {
  const phrases = [];
  const re = /\*\*([^*]+)\*\*/g;
  let m = re.exec(text);
  while (m) {
    const phrase = m[1].trim();
    if (phrase.length >= 8) phrases.push(phrase);
    m = re.exec(text);
  }
  return phrases;
}

function uniqueKeywords(phrases) {
  const seen = new Set();
  const out = [];
  for (const raw of phrases) {
    const key = raw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(raw);
  }
  return out;
}

/**
 * Google Docs tables export as one <p> per cell. Rebuild into readable bullets:
 * • 3 BHK + 3T — **1,590 sq ft** — **₹1.54 Cr onwards**
 */
function formatUnitPricingBlocks(rawBlocks) {
  const texts = (rawBlocks || []).map((t) => String(t || '').trim()).filter(Boolean);
  if (!texts.length) return '';

  const isHeader = (t) =>
    /^(configuration|size(?:\s*\(sq\s*ft\))?|price|carpet|sba|super\s*built)/i.test(
      stripMarkdownBold(t),
    );
  const isConfig = (t) =>
    /\d+(?:\.\d+)?\s*BHK|\bBHK\b|\bvilla\b|\bplot\b|\bstudio\b/i.test(stripMarkdownBold(t));
  const isSize = (t) =>
    /^\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s*(?:sq\.?\s*ft|sqft))?$/i.test(stripMarkdownBold(t));
  const isPrice = (t) => /₹|rs\.?|lakh|cr\b|onwards|on request/i.test(stripMarkdownBold(t));

  const prose = [];
  const rows = [];
  let i = 0;
  while (i < texts.length) {
    const plain = stripMarkdownBold(texts[i]);
    if (isHeader(plain)) {
      i += 1;
      continue;
    }
    if (isConfig(plain) && i + 2 < texts.length && isSize(texts[i + 1]) && isPrice(texts[i + 2])) {
      const sizePlain = stripMarkdownBold(texts[i + 1]).replace(/\s*(sq\.?\s*ft|sqft)$/i, '');
      rows.push(
        `• **${stripMarkdownBold(texts[i])}** — **${sizePlain} sq ft** — **${stripMarkdownBold(texts[i + 2])}**`,
      );
      i += 3;
      continue;
    }
    if (plain.length > 40) prose.push(texts[i]);
    i += 1;
  }

  return [...prose, ...rows].join('\n\n');
}

function findBlockIndex(blocks, predicate, from = 0) {
  for (let i = from; i < blocks.length; i += 1) {
    if (predicate(blocks[i], i)) return i;
  }
  return -1;
}

function cleanFaqQuestion(text) {
  let question = decodeHtmlEntities(stripMarkdownBold(text))
    .replace(/^[–-]\s*/, '')
    .trim();
  if (question && !question.endsWith('?')) {
    question = `${question.replace(/\.$/, '')}?`;
  }
  return question;
}

function cleanFaqAnswer(text) {
  return decodeHtmlEntities(stripMarkdownBold(text)).trim();
}

function parseFaqs(blocks, startIndex) {
  const faqs = [];
  for (let i = startIndex; i < blocks.length; i += 1) {
    let text = blocks[i].text;
    const plain = stripMarkdownBold(text);
    if (isFaqSectionHeading(plain)) continue;
    if (/^Expert Opinion/i.test(plain)) break;
    if (/^keyword\s+list/i.test(plain) || /image\s+alt\s+text/i.test(plain)) break;
    if (plain === '.' || plain.length < 4 || /^\*+$/.test(plain)) continue;

    const faqColon = plain.match(/^FAQ\s*\d+\s*:\s*[–-]?\s*(.+)$/i);
    if (faqColon) {
      const question = cleanFaqQuestion(faqColon[1]);
      if (i + 1 < blocks.length) {
        const answer = cleanFaqAnswer(blocks[i + 1].text);
        if (question && answer && !/^\*+$/.test(answer)) {
          faqs.push({ question, answer });
          i += 1;
          continue;
        }
      }
    }

    const questionColon = plain.match(/^Question\s*\d+\s*:\s*(.+)$/i);
    if (questionColon) {
      const question = cleanFaqQuestion(questionColon[1]);
      if (i + 1 < blocks.length) {
        const answer = cleanFaqAnswer(blocks[i + 1].text);
        if (question && answer && !/^\*+$/.test(answer)) {
          faqs.push({ question, answer });
          i += 1;
          continue;
        }
      }
    }

    const qColon = plain.match(/^Q\s*\d+\s*:\s*(.+)$/i);
    if (qColon) {
      const question = cleanFaqQuestion(qColon[1]);
      if (i + 1 < blocks.length) {
        const answer = cleanFaqAnswer(blocks[i + 1].text);
        if (question && answer && !/^\*+$/.test(answer)) {
          faqs.push({ question, answer });
          i += 1;
          continue;
        }
      }
    }

    const inlineQa = text.match(/^\*{0,2}Q\d+\.\s*(.+?\?)\s*\*{0,2}\s*Ans?\.?\s*(.+)$/i);
    if (inlineQa) {
      const question = stripMarkdownBold(inlineQa[1]);
      const answer = stripMarkdownBold(inlineQa[2]);
      if (question && answer) {
        faqs.push({ question, answer });
        continue;
      }
    }

    const qLabelOnly = text.match(/^\*{0,2}Q\d+\.\s*(\*{0,2})?\s*(.+?\?)\s*\*{0,2}$/i)
      || text.match(/^Q\d+\.\s*(.+?\?)\s*$/i)
      || text.match(/^\*{0,2}Q\.?\s*(.+?\?)\s*\*{0,2}$/i)
      || text.match(/^\*{0,2}\d+\)\s*(.+?\?)\s*\*{0,2}$/i);
    if (qLabelOnly) {
      const question = stripMarkdownBold(qLabelOnly[qLabelOnly.length - 1]);
      if (
        i + 1 < blocks.length &&
        !/^(\*{0,2})?Q\d+\./i.test(blocks[i + 1].text) &&
        !/^(\*{0,2})?Q\.?\s/i.test(blocks[i + 1].text) &&
        !/^\*{0,2}\d+\)\s/i.test(blocks[i + 1].text)
      ) {
        let answer = blocks[i + 1].text.trim();
        answer = answer
          .replace(/^\*{0,2}Ans\.?\s*\*{0,2}\s*/i, '')
          .replace(/^A\.\s*/i, '')
          .trim();
        if (question && answer) {
          faqs.push({ question, answer });
          i += 1;
          continue;
        }
      }
    }

    const boldQuestionAnswer = text.match(/^\*\*(\d+)\.\s*(.+?\?)\*\*\s*(.+)$/);
    if (boldQuestionAnswer) {
      const question = stripMarkdownBold(boldQuestionAnswer[2]);
      const answer = boldQuestionAnswer[3].trim();
      if (question && answer) faqs.push({ question, answer });
      continue;
    }

    // Same-line FAQ: **Where is X located?** The project is at…
    const boldQSameLine =
      text.match(/^\*\*(.+?\?)\*\*\s+(.+)$/) ||
      plain.match(/^(.+\?)\s{2,}(.+)$/);
    if (boldQSameLine) {
      const question = cleanFaqQuestion(boldQSameLine[1]);
      const answer = cleanFaqAnswer(boldQSameLine[2]);
      if (
        question &&
        answer &&
        question.length >= 12 &&
        answer.length >= 12 &&
        !/^Q\s*\d+/i.test(question) &&
        !/meta\s|slug\s/i.test(question)
      ) {
        faqs.push({ question, answer });
        continue;
      }
    }

    text = stripWrappingBold(text);

    const boldInline = text.match(/^\*{0,2}\s*(\d+)\.\s*(.+?)\s*\*{1,2}\s+(.+)$/);
    if (boldInline) {
      const question = stripMarkdownBold(boldInline[2]);
      const answer = boldInline[3].trim();
      if (question && answer) faqs.push({ question, answer });
      continue;
    }

    const numbered = text.match(/^(\d+)\.\s*(.+)$/) || plain.match(/^(\d+)\.\s*(.+)$/);
    if (!numbered) continue;

    let question = numbered[2].trim();
    let answer = '';

    const qBold = question.match(/^\*\*(.+?)\*\*(.*)$/);
    if (qBold) {
      question = qBold[1].trim();
      answer = qBold[2].trim();
    } else {
      const parts = question.split(/\?\s*/);
      if (parts.length >= 2) {
        question = `${parts[0]}?`.trim();
        answer = parts.slice(1).join('?').trim();
      } else if (question.endsWith('.')) {
        question = question.replace(/\.$/, '').trim();
      }
    }

    if (!answer && i + 1 < blocks.length) {
      const next = blocks[i + 1];
      const nextPlain = stripMarkdownBold(next.text);
      if (
        nextPlain &&
        !/^\d+\./.test(nextPlain.replace(/^\*+/, '')) &&
        !/^FAQ\s*\d+/i.test(nextPlain) &&
        !/^Question\s*\d+/i.test(nextPlain) &&
        !/^Q\s*\d+/i.test(nextPlain) &&
        !/^keyword\s+list/i.test(nextPlain) &&
        !/^\*+$/.test(nextPlain)
      ) {
        answer = next.text;
        i += 1;
      }
    }

    question = cleanFaqQuestion(question);

    if (question && answer) {
      faqs.push({ question, answer: cleanFaqAnswer(answer) });
    }
  }
  return faqs;
}

function parseExpertOpinion(blocks) {
  const startIdx = findBlockIndex(blocks, (b) => /Expert Opinion/i.test(stripMarkdownBold(b.text)));
  if (startIdx < 0) return { title: undefined, body: undefined };

  const title = stripMarkdownBold(blocks[startIdx].text)
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const bodyParts = [];
  for (let i = startIdx + 1; i < blocks.length; i += 1) {
    const plain = stripMarkdownBold(blocks[i].text);
    if (/^From\s+/i.test(plain) || /^-Founder/i.test(plain)) break;
    if (plain === '.' || !plain) continue;
    bodyParts.push(blocks[i].text.trim());
  }

  return {
    title: title || undefined,
    body: bodyParts.length ? bodyParts.join('\n\n') : undefined,
  };
}

/**
 * @param {string} html - Google Doc HTML export
 * @returns {object} Parsed project write-up fields
 */
function parseGoogleDocWriteup(html) {
  const blocks = extractBlocks(html);
  if (!blocks.length) {
    throw new Error('Could not read any content from the Google Doc. Ensure the doc is shared as “Anyone with the link can view”.');
  }

  let slug = '';
  let seoTitle = '';
  let seoDescription = '';

  for (let i = 0; i < blocks.length; i += 1) {
    const { text } = blocks[i];
    const plain = stripMarkdownBold(text);
    if (/^Slug\s*url(?:\s+generator)?\s*[-:]/i.test(plain)) {
      slug = plain.replace(/^Slug\s*url(?:\s+generator)?\s*[-:]\s*/i, '').trim();
      // Some docs put the value on the next line after "Slug url generator"
      if (!slug || /^slug\s*url/i.test(slug)) {
        const nextIdx = nextNonemptyBlockIndex(blocks, i + 1);
        if (nextIdx >= 0) {
          const nextPlain = stripMarkdownBold(blocks[nextIdx].text);
          if (nextPlain && !/^Meta\s/i.test(nextPlain) && !/^Project Details/i.test(nextPlain)) {
            slug = nextPlain.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+|\/+$/g, '');
          }
        }
      }
    } else if (/^Slug\s*url(?:\s+generator)?\s*$/i.test(plain)) {
      const nextIdx = nextNonemptyBlockIndex(blocks, i + 1);
      if (nextIdx >= 0) {
        const nextPlain = stripMarkdownBold(blocks[nextIdx].text);
        if (nextPlain && !/^Meta\s/i.test(nextPlain) && !/^Project Details/i.test(nextPlain)) {
          slug = nextPlain.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+|\/+$/g, '');
        }
      }
    } else if (/^Meta\s*(?:Tile|Title)\b/i.test(plain)) {
      seoTitle = extractMetaValue(
        text,
        /^\*{0,2}\s*Meta\s*(?:Tile|Title)\s*(?:\([^)]*\))?\s*:?\s*\*{0,2}\s*/i,
      );
      // If label was bold-wrapped separately, strip leftover "(N chars):"
      seoTitle = seoTitle.replace(/^\(\d+\s*chars?\)\s*:?\s*/i, '').trim();
      seoTitle = seoTitle
        .replace(/([a-z])(\d)/gi, '$1 $2')
        .replace(/(\d)([A-Za-z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim();
    } else if (/^Meta\s*Description\b/i.test(plain)) {
      seoDescription = extractMetaValue(
        text,
        /^\*{0,2}\s*Meta\s*Description\s*(?:\([^)]*\))?\s*:?\s*\*{0,2}\s*/i,
      );
      seoDescription = seoDescription
        .replace(/^\(\d+\s*chars?\)\s*:?\s*/i, '')
        .replace(/([a-z])(\d)/gi, '$1 $2')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }

  const aboutTitleIdx = findBlockIndex(blocks, (b) =>
    /Project [Dd]etails (?:of|on)/i.test(stripMarkdownBold(b.text)),
  );
  let aboutTitle = aboutTitleIdx >= 0 ? stripMarkdownBold(blocks[aboutTitleIdx].text) : '';
  aboutTitle = aboutTitle
    .replace(/Project Details (?:of|on)\s*/i, 'Project Details on ')
    .replace(/\bin([A-Z])/g, 'in $1')
    .replace(/\bby([A-Z])/g, 'by $1')
    .replace(/(Milestones)(newly)/i, '$1 $2')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  const isNavOrMetaBlock = (text) => {
    const plain = stripMarkdownBold(text);
    if (/^Slug\s*url/i.test(plain)) return true;
    if (/^Meta\s*(?:Tile|Title|Description)\b/i.test(plain)) return true;
    if (/\|/.test(plain) && /Details|Price|Floor Plan|Brochure|Amenities|Location/i.test(plain)) {
      return true;
    }
    return false;
  };

  let cursor = aboutTitleIdx >= 0 ? aboutTitleIdx + 1 : 0;
  let aboutLead = '';
  if (cursor < blocks.length) {
    // Skip leftover meta / nav lines before the real about content.
    while (cursor < blocks.length && isNavOrMetaBlock(blocks[cursor].text)) cursor += 1;
    const leadText = blocks[cursor]?.text || '';
    const leadPlain = stripMarkdownBold(leadText);
    if (
      leadPlain &&
      !/^Project Details/i.test(leadPlain) &&
      !/^Meta\s/i.test(leadPlain) &&
      !/^Slug\s/i.test(leadPlain) &&
      !/Floor\s*Plans|Floors?\s+and\s+Pricings?/i.test(leadPlain)
    ) {
      if (/^introduction\.?$/i.test(leadPlain)) {
        cursor += 1;
        while (cursor < blocks.length && isNavOrMetaBlock(blocks[cursor].text)) cursor += 1;
        if (cursor < blocks.length) {
          aboutLead = stripMarkdownBold(blocks[cursor].text);
          cursor += 1;
        }
      } else {
        aboutLead = stripMarkdownBold(leadText);
        cursor += 1;
      }
    }
  }

  const floorIdx = findBlockIndex(blocks, (b) => isFloorPlanSectionHeading(b.text), cursor);
  const amenitiesStartIdx = findBlockIndex(blocks, (b) => isAmenitiesSectionHeading(b.text), cursor);
  const aboutEnd =
    floorIdx > cursor ? floorIdx : amenitiesStartIdx > cursor ? amenitiesStartIdx : blocks.length;
  const aboutParagraphs =
    aboutEnd > cursor
      ? blocks
          .slice(cursor, aboutEnd)
          .map((b) => b.text)
          .filter((t) => t && !isNavOrMetaBlock(t))
      : [];

  const description = aboutParagraphs.slice(0, 2).join('\n\n');
  const aboutBody = aboutParagraphs.slice(2).join('\n\n');

  const developerIdx = findBlockIndex(blocks, (b) => isDeveloperSectionHeading(b.text));
  const faqSectionIdx = findBlockIndex(blocks, (b) => isFaqSectionHeading(stripMarkdownBold(b.text)));

  let unitTitle = '';
  let unitLead = '';
  let unitBody = '';
  if (floorIdx >= 0) {
    unitTitle = stripMarkdownBold(blocks[floorIdx].text);
    unitLead = stripMarkdownBold(blocks[floorIdx + 1]?.text || '');
    const unitEnd = findBlockIndex(blocks, (b) => isAmenitiesSectionHeading(b.text), floorIdx + 1);
    let end = unitEnd > floorIdx ? unitEnd : blocks.length;
    // Only trim a pre-amenities tagline (short lead), never table cells / prices.
    if (unitEnd > floorIdx) {
      const preAmenities = stripMarkdownBold(blocks[unitEnd - 1]?.text || '');
      if (
        preAmenities &&
        preAmenities.length <= 80 &&
        !/Amenities|Pricing|Plans|Floor|BHK|₹|Cr\b|sq\s*ft|\d{3,}/i.test(preAmenities)
      ) {
        end = unitEnd - 1;
      }
    }
    const unitRaw = blocks
      .slice(floorIdx + 2, end)
      .map((b) => b.text)
      .filter((t) => t && !/^\*+$/.test(stripMarkdownBold(t)));
    unitBody = formatUnitPricingBlocks(unitRaw);
  }

  const locationIdx = findBlockIndex(blocks, (b) => isLocationSectionHeading(b.text));
  let locationLead = '';
  let locationBody = '';
  if (locationIdx >= 0) {
    let locationBodyStart = locationIdx + 1;
    const nextAfterTitle = nextNonemptyBlockIndex(blocks, locationIdx + 1);
    const nextText = nextAfterTitle >= 0 ? blocks[nextAfterTitle].text : '';
    const nextPlain = stripMarkdownBold(nextText);
    // Prefer a short lead line right after the Location heading.
    if (nextPlain && isLikelySectionLead(nextPlain)) {
      locationLead = nextPlain;
      locationBodyStart = nextNonemptyBlockIndex(blocks, nextAfterTitle + 1);
      if (locationBodyStart < 0) locationBodyStart = nextAfterTitle + 1;
    } else {
      const prevBlock = blocks[locationIdx - 1]?.text || '';
      const prevPlain = stripMarkdownBold(prevBlock);

      if (
        locationIdx > 0 &&
        prevBlock.trim() &&
        prevPlain.length <= 100 &&
        !/Location/i.test(prevPlain) &&
        !/Amenities/i.test(prevPlain) &&
        !/specifications|MIVAN|clubhouse/i.test(prevPlain) &&
        !/^\*+$/.test(prevPlain)
      ) {
        locationLead = prevPlain;
        locationBodyStart = locationIdx + 1;
      } else if (nextAfterTitle >= 0) {
        locationLead = nextPlain;
        locationBodyStart = nextNonemptyBlockIndex(blocks, nextAfterTitle + 1);
        if (locationBodyStart < 0) locationBodyStart = nextAfterTitle + 1;
      }
    }

    let end = blocks.length;
    if (developerIdx > locationIdx) end = Math.min(end, developerIdx);
    if (faqSectionIdx > locationIdx) end = Math.min(end, faqSectionIdx);
    locationBody = blocks
      .slice(locationBodyStart >= 0 ? locationBodyStart : locationIdx + 1, end)
      .map((b) => b.text)
      .filter((t) => t && !/^\*+$/.test(stripMarkdownBold(t)))
      .join('\n\n');
  }

  const amenitiesIdx = findBlockIndex(blocks, (b) => isAmenitiesSectionHeading(b.text));
  let amenitiesLead = '';
  let amenitiesBody = '';
  if (amenitiesIdx >= 0) {
    const developerAfterAmenities = findBlockIndex(
      blocks,
      (b) => isDeveloperSectionHeading(b.text),
      amenitiesIdx + 1,
    );
    const locationAfterAmenities = findBlockIndex(
      blocks,
      (b) => isLocationSectionHeading(b.text),
      amenitiesIdx + 1,
    );
    let end = blocks.length;
    if (locationAfterAmenities > amenitiesIdx) end = locationAfterAmenities;
    else if (developerAfterAmenities > amenitiesIdx) end = developerAfterAmenities;
    if (faqSectionIdx > amenitiesIdx) end = Math.min(end, faqSectionIdx);

    const firstAfterTitle = blocks[amenitiesIdx + 1]?.text || '';
    let amenitiesBodyStart = amenitiesIdx + 1;
    if (isLikelySectionLead(firstAfterTitle)) {
      amenitiesLead = stripMarkdownBold(firstAfterTitle);
      amenitiesBodyStart = amenitiesIdx + 2;
    }

    amenitiesBody = blocks
      .slice(amenitiesBodyStart, end)
      .map((b) => b.text)
      .filter((t) => t && !/^\*+$/.test(stripMarkdownBold(t)))
      .join('\n\n');
  }

  let developerTitle = '';
  let developerBody = '';
  if (developerIdx >= 0) {
    developerTitle = stripMarkdownBold(blocks[developerIdx].text);
    const devEnd =
      faqSectionIdx > developerIdx ? faqSectionIdx : blocks.length;
    developerBody = blocks
      .slice(developerIdx + 1, devEnd)
      .map((b) => b.text)
      .filter((t) => t && !/^\*+$/.test(stripMarkdownBold(t)))
      .join('\n\n');
  }

  const faqIntroIdx = findBlockIndex(blocks, (b) => isFaqSectionHeading(stripMarkdownBold(b.text)));
  const faqStart =
    faqIntroIdx >= 0
      ? faqIntroIdx + 1
      : findBlockIndex(
          blocks,
          (b) =>
            /^\*{0,2}Q\d+\./i.test(b.text) ||
            /^Q\d+\./i.test(stripMarkdownBold(b.text)) ||
            /^Q\.?\s/i.test(stripMarkdownBold(b.text)) ||
            /^\*\*\d+\./.test(b.text) ||
            /^\d+\./.test(stripMarkdownBold(b.text)),
        );
  const faqs = faqStart >= 0 ? parseFaqs(blocks, faqStart) : [];
  const faqIntro =
    faqIntroIdx >= 0
      ? stripMarkdownBold(blocks[faqIntroIdx].text)
      : faqs.length
        ? 'Frequently asked questions'
        : '';
  const expertOpinion = parseExpertOpinion(blocks);

  const allText = blocks.map((b) => b.text).join('\n');
  const keywordsSectionIdx = findBlockIndex(blocks, (b) =>
    /keywords?\s+section/i.test(stripMarkdownBold(b.text)),
  );
  const keywordListIdx = findBlockIndex(blocks, (b) =>
    /^keyword\s+list/i.test(stripMarkdownBold(b.text)),
  );
  let docKeywords = [];
  if (keywordsSectionIdx >= 0) {
    const kwBlockIdx = nextNonemptyBlockIndex(blocks, keywordsSectionIdx + 1);
    if (kwBlockIdx >= 0) {
      const kwText = stripMarkdownBold(blocks[kwBlockIdx].text);
      if (kwText.includes(',')) {
        docKeywords = kwText.split(',').map((item) => item.trim()).filter(Boolean);
      }
    }
  }
  if (keywordListIdx >= 0) {
    for (let i = keywordListIdx + 1; i < blocks.length; i += 1) {
      const plain = stripMarkdownBold(blocks[i].text);
      if (!plain || /^Q\.?\s/i.test(plain) || /^FAQ/i.test(plain) || /expert opinion/i.test(plain)) {
        break;
      }
      docKeywords.push(plain);
    }
  }
  const seoKeywords = uniqueKeywords(
    docKeywords.length > 0 ? docKeywords : collectBoldPhrases(allText),
  );

  const shortName = shortNameFromSeoTitle(seoTitle);
  const publicDisplayName = shortName || undefined;

  let finalAboutBody = aboutBody;
  let finalAmenitiesBody = amenitiesBody;
  let finalLocationBody = locationBody;
  let finalDeveloperBody = developerBody;

  if (!finalAmenitiesBody && finalAboutBody) {
    const split = splitTextAtMarker(finalAboutBody, /\bAmenities\b/i, /\bLocation\b/i);
    if (split.extracted) {
      finalAmenitiesBody = split.extracted;
      finalAboutBody = split.before;
    }
  }
  if (!finalLocationBody && finalAboutBody) {
    const split = splitTextAtMarker(
      finalAboutBody,
      /\bLocation\b/i,
      /\b(?:Merusri Developers|About\s+[\w\s]+(?:Developer|Builder|Corp|Homes|Group))/i,
    );
    if (split.extracted) {
      finalLocationBody = split.extracted;
      finalAboutBody = split.before;
    }
  }
  if (finalDeveloperBody) {
    const faqInDev = finalDeveloperBody.search(/\b(?:Add[- ]on|FAQ|Keyword\s+List)/i);
    if (faqInDev > 0) finalDeveloperBody = finalDeveloperBody.slice(0, faqInDev).trim();
  }

  let suggestedSlug = '';
  if (slug) {
    const cleaned = slug.replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+|\/+$/g, '');
    const parts = cleaned.split('/').filter(Boolean);
    suggestedSlug = sanitizeSlugPart(parts[parts.length - 1] || cleaned);
  }

  return {
    slugUrl: slug || undefined,
    slug: suggestedSlug || undefined,
    name: shortName || undefined,
    seoTitle: seoTitle || undefined,
    seoDescription: seoDescription || undefined,
    publicDisplayName: publicDisplayName || undefined,
    seoKeywords,
    description: description || undefined,
    detailSections: {
      about: {
        title: aboutTitle || undefined,
        lead: aboutLead || undefined,
        body: finalAboutBody || undefined,
      },
      unitConfiguration: {
        title: unitTitle || undefined,
        lead: unitLead || undefined,
        body: unitBody || undefined,
      },
      location: {
        title: locationIdx >= 0 ? stripMarkdownBold(blocks[locationIdx].text) : undefined,
        lead: stripMarkdownBold(locationLead) || undefined,
        body: finalLocationBody || undefined,
      },
      amenities: {
        title: amenitiesIdx >= 0 ? stripMarkdownBold(blocks[amenitiesIdx].text) : undefined,
        lead: stripMarkdownBold(amenitiesLead) || undefined,
        body: finalAmenitiesBody || undefined,
      },
      developer: {
        title: developerTitle || undefined,
        body: finalDeveloperBody || undefined,
      },
      faq: {
        intro: faqIntro || undefined,
      },
      expertOpinion,
    },
    faqs,
  };
}

function extractGoogleDocId(urlOrId) {
  const raw = String(urlOrId || '').trim();
  if (!raw) return '';
  if (/^[a-zA-Z0-9_-]{20,}$/.test(raw)) return raw;
  const match = raw.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return match?.[1] || '';
}

function networkErrorHint(err) {
  const cause = err?.cause;
  const code = cause?.code || err?.code || '';
  const detail = cause?.message || err?.message || 'fetch failed';
  if (/ENOTFOUND|EAI_AGAIN/i.test(code) || /getaddrinfo/i.test(detail)) {
    return 'DNS lookup failed reaching docs.google.com from this server.';
  }
  if (/ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|ECONNRESET|ECONNREFUSED/i.test(code)) {
    return 'Outbound connection to Google Docs timed out or was blocked on this host.';
  }
  if (/CERT|SSL|UNABLE_TO_VERIFY/i.test(code) || /certificate/i.test(detail)) {
    return 'TLS/certificate error talking to Google Docs.';
  }
  return detail;
}

async function fetchGoogleDocHtml(docId) {
  const exportUrl = `https://docs.google.com/document/d/${docId}/export?format=html`;
  const headers = {
    // Browser-like UA — some hosts get empty/blocked responses with custom agents
    'User-Agent':
      'Mozilla/5.0 (compatible; PropzAdmin/1.0; +https://propzrealty.in) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml',
  };

  let res;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    res = await fetch(exportUrl, {
      headers,
      redirect: 'follow',
      signal: controller.signal,
    }).finally(() => clearTimeout(timer));
  } catch (err) {
    const hint = networkErrorHint(err);
    throw new Error(
      `Could not reach Google Docs from the API server (${hint}). ` +
        'Share the doc as “Anyone with the link can view”, or use “Upload .docx write-up” instead (File → Download → Microsoft Word on Google Docs).',
    );
  }

  if (!res.ok) {
    throw new Error(
      `Could not fetch Google Doc (HTTP ${res.status}). Share the doc as “Anyone with the link can view” and try again, or upload a .docx export.`,
    );
  }
  return res.text();
}

function sanitizeSlugPart(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Prefer short brand after "|", e.g. "... | Lodha Luxe" → "Lodha Luxe" */
function shortNameFromSeoTitle(seoTitle) {
  const title = String(seoTitle || '').trim();
  if (!title) return '';
  const pipe = title.lastIndexOf('|');
  if (pipe >= 0) {
    const after = title.slice(pipe + 1).trim();
    if (after.length >= 2 && after.length <= 80) return after;
  }
  return '';
}

async function importGoogleDocWriteup(urlOrId) {
  const docId = extractGoogleDocId(urlOrId);
  if (!docId) {
    throw new Error('Invalid Google Docs URL. Paste a link like https://docs.google.com/document/d/DOC_ID/edit');
  }
  const html = await fetchGoogleDocHtml(docId);
  const parsed = parseGoogleDocWriteup(html);
  // Do not attach raw html — scripts map fields into Mongo and must not store the export.
  return { docId, ...parsed };
}

/** Plain/markdown text from Google Doc / DOCX HTML for Claude extract. */
function htmlToWriteupText(html) {
  const blocks = extractBlocks(html);
  if (blocks.length) {
    return blocks
      .map((b) => String(b.text || '').trim())
      .filter(Boolean)
      .join('\n\n');
  }
  return String(html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

module.exports = {
  decodeHtmlEntities,
  htmlInlineToMarkdown,
  extractBlocks,
  parseGoogleDocWriteup,
  extractGoogleDocId,
  fetchGoogleDocHtml,
  importGoogleDocWriteup,
  htmlToWriteupText,
  sanitizeSlugPart,
  shortNameFromSeoTitle,
};
