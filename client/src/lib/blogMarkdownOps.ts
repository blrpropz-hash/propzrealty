/**
 * Text transforms for the admin blog authoring toolbar.
 * Output must match the dialect BlogContent.tsx already understands.
 */

export type EditorSelection = {
  start: number;
  end: number;
};

export type EditorSnapshot = {
  value: string;
  selection: EditorSelection;
};

function clampSelection(value: string, selection: EditorSelection): EditorSelection {
  const start = Math.max(0, Math.min(selection.start, value.length));
  const end = Math.max(start, Math.min(selection.end, value.length));
  return { start, end };
}

/** Expand selection to cover the full lines that intersect the caret/selection. */
export function expandToLineBounds(value: string, selection: EditorSelection): EditorSelection {
  const { start, end } = clampSelection(value, selection);
  let lineStart = start;
  while (lineStart > 0 && value[lineStart - 1] !== "\n") lineStart -= 1;
  let lineEnd = end;
  while (lineEnd < value.length && value[lineEnd] !== "\n") lineEnd += 1;
  return { start: lineStart, end: lineEnd };
}

/** Expand selection to the blank-line-delimited block containing the caret. */
export function expandToBlockBounds(value: string, selection: EditorSelection): EditorSelection {
  const { start, end } = clampSelection(value, selection);
  let blockStart = start;
  while (blockStart > 0) {
    if (value[blockStart - 1] === "\n" && (blockStart < 2 || value[blockStart - 2] === "\n")) break;
    blockStart -= 1;
  }
  let blockEnd = end;
  while (blockEnd < value.length) {
    if (value[blockEnd] === "\n" && (blockEnd + 1 >= value.length || value[blockEnd + 1] === "\n")) {
      break;
    }
    blockEnd += 1;
  }
  return { start: blockStart, end: blockEnd };
}

function replaceRange(
  value: string,
  start: number,
  end: number,
  insertion: string,
  selectStart: number,
  selectEnd: number,
): EditorSnapshot {
  const next = value.slice(0, start) + insertion + value.slice(end);
  return {
    value: next,
    selection: clampSelection(next, { start: selectStart, end: selectEnd }),
  };
}

export function wrapBold(value: string, selection: EditorSelection): EditorSnapshot {
  const { start, end } = clampSelection(value, selection);
  const selected = value.slice(start, end) || "bold text";
  const already =
    selected.startsWith("**") && selected.endsWith("**") && selected.length >= 4
      ? selected.slice(2, -2)
      : null;
  if (already !== null) {
    return replaceRange(value, start, end, already, start, start + already.length);
  }
  const wrapped = `**${selected}**`;
  return replaceRange(value, start, end, wrapped, start + 2, start + 2 + selected.length);
}

export function applyHeading(value: string, selection: EditorSelection): EditorSnapshot {
  const block = expandToBlockBounds(value, selection);
  const blockText = value.slice(block.start, block.end);
  const lines = blockText.split("\n");
  const nextLines = lines.map((line) => {
    const trimmed = line.trimStart();
    if (!trimmed) return line;
    if (/^##\s/.test(trimmed)) return line;
    const indent = line.slice(0, line.length - trimmed.length);
    const withoutHash = trimmed.replace(/^#+\s*/, "");
    return `${indent}## ${withoutHash}`;
  });
  const insertion = nextLines.join("\n");
  return replaceRange(value, block.start, block.end, insertion, block.start, block.start + insertion.length);
}

export function applyQuote(value: string, selection: EditorSelection): EditorSnapshot {
  const block = expandToBlockBounds(value, selection);
  const blockText = value.slice(block.start, block.end) || "Quote";
  const lines = blockText.split("\n");
  const nextLines = lines.map((line) => {
    const trimmed = line.trimStart();
    if (!trimmed) return "> ";
    if (trimmed.startsWith("> ")) return line;
    const indent = line.slice(0, line.length - trimmed.length);
    return `${indent}> ${trimmed}`;
  });
  const insertion = nextLines.join("\n");
  return replaceRange(value, block.start, block.end, insertion, block.start, block.start + insertion.length);
}

export function insertDivider(value: string, selection: EditorSelection): EditorSnapshot {
  const { start, end } = clampSelection(value, selection);
  const before = value.slice(0, start);
  const needsLead = before.length > 0 && !before.endsWith("\n\n");
  const lead = needsLead ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
  const insertion = `${lead}---\n\n`;
  const caret = start + insertion.length;
  return replaceRange(value, start, end, insertion, caret, caret);
}

export function applyBulletList(value: string, selection: EditorSelection): EditorSnapshot {
  const linesSel = expandToLineBounds(value, selection);
  const text = value.slice(linesSel.start, linesSel.end) || "List item";
  const lines = text.split("\n");
  const nextLines = lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return "- ";
    if (trimmed.startsWith("- ")) return trimmed;
    const withoutOrdered = trimmed.replace(/^\d+\.\s+/, "");
    return `- ${withoutOrdered}`;
  });
  const insertion = nextLines.join("\n");
  return replaceRange(value, linesSel.start, linesSel.end, insertion, linesSel.start, linesSel.start + insertion.length);
}

export function applyNumberedList(value: string, selection: EditorSelection): EditorSnapshot {
  const linesSel = expandToLineBounds(value, selection);
  const text = value.slice(linesSel.start, linesSel.end) || "List item";
  const lines = text.split("\n").filter((l, i, arr) => !(l === "" && arr.length === 1));
  const source = lines.length ? lines : ["List item"];
  const nextLines = source.map((line, index) => {
    const trimmed = line.trim();
    const body = trimmed.replace(/^(-|\d+\.)\s+/, "") || "List item";
    return `${index + 1}. ${body}`;
  });
  const insertion = nextLines.join("\n");
  return replaceRange(value, linesSel.start, linesSel.end, insertion, linesSel.start, linesSel.start + insertion.length);
}

export function insertLink(
  value: string,
  selection: EditorSelection,
  url: string,
  labelOverride?: string,
): EditorSnapshot {
  const { start, end } = clampSelection(value, selection);
  const selected = value.slice(start, end);
  const label = (labelOverride ?? selected).trim() || "link text";
  const href = url.trim();
  const insertion = `[${label}](${href})`;
  return replaceRange(value, start, end, insertion, start, start + insertion.length);
}

export function insertImage(
  value: string,
  selection: EditorSelection,
  url: string,
  caption: string,
): EditorSnapshot {
  const { start, end } = clampSelection(value, selection);
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
  const trail = after && !after.startsWith("\n") ? "\n\n" : after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const alt = caption.trim();
  const block = `![${alt}](${url.trim()})`;
  const insertion = `${lead}${block}${trail}`;
  const caret = start + insertion.length;
  return replaceRange(value, start, end, insertion, caret, caret);
}

export function estimateSeoScore(input: {
  title: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  featuredImage: string;
  slug: string;
}): { score: number; tips: string[] } {
  let score = 0;
  const tips: string[] = [];

  const title = input.title.trim();
  const excerpt = input.excerpt.trim();
  const content = input.content.trim();
  const seoTitle = (input.seoTitle || title).trim();
  const seoDescription = (input.seoDescription || excerpt).trim();

  if (title.length >= 30 && title.length <= 70) score += 15;
  else tips.push("Aim for a title of 30–70 characters.");

  if (excerpt.length >= 80 && excerpt.length <= 180) score += 15;
  else tips.push("Write an excerpt of roughly 80–180 characters.");

  if (content.length >= 800) score += 20;
  else tips.push("Add more body content (aim for 800+ characters).");

  if (seoTitle.length >= 30 && seoTitle.length <= 60) score += 15;
  else tips.push("SEO title works best around 30–60 characters.");

  if (seoDescription.length >= 120 && seoDescription.length <= 160) score += 15;
  else tips.push("SEO description works best around 120–160 characters.");

  if (input.seoKeywords.trim()) score += 5;
  else tips.push("Add comma-separated SEO keywords.");

  if (input.featuredImage.trim()) score += 10;
  else tips.push("Add a featured/cover image.");

  if (input.slug.trim()) score += 5;
  else tips.push("Set a clean URL slug.");

  return { score: Math.min(100, score), tips: tips.slice(0, 4) };
}
