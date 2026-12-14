import { SECTION_DEFS } from './prompt.mjs';

export class MaterialFormatError extends Error {
  constructor(message) {
    super(message);
    this.name = 'MaterialFormatError';
    this.code = 'LLM_FORMAT_ERROR';
  }
}

function asText(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  return '';
}

function stripFences(text) {
  const trimmed = text.trim().replace(/^\uFEFF/, '');
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return (fenced ? fenced[1] : trimmed).trim();
}

/**
 * Models sometimes wrap JSON in prose or code fences. Extract the object
 * conservatively and throw a typed error when it still is not valid JSON.
 */
export function extractJsonObject(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new MaterialFormatError('大模型返回了空内容');
  }

  const text = stripFences(rawText);
  const candidates = [text];

  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first !== -1 && last > first) {
    candidates.push(text.slice(first, last + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // try the next candidate
    }
  }

  throw new MaterialFormatError('大模型返回的内容不是合法 JSON');
}

function uniqueStrings(values, max) {
  const seen = new Set();
  const result = [];
  for (const value of values) {
    const text = asText(value).replace(/\s+/g, ' ').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    result.push(text);
    if (result.length >= max) break;
  }
  return result;
}

function normalisePoints(value) {
  if (!Array.isArray(value)) return [];
  const texts = value.map((item) => {
    if (typeof item === 'string') return item;
    if (item && typeof item === 'object') {
      const title = asText(item.title ?? item.label);
      const detail = asText(item.detail ?? item.text ?? item.content);
      return [title, detail].filter(Boolean).join('：');
    }
    return '';
  });
  return uniqueStrings(texts, 6);
}

function findSection(raw, def) {
  if (Array.isArray(raw)) {
    const byKey = raw.find((item) => item && item.key === def.key);
    if (byKey) return byKey;
    const byHeading = raw.find(
      (item) =>
        item &&
        (item.heading === def.heading ||
          item.title === def.heading ||
          item.name === def.heading),
    );
    return byHeading;
  }

  if (raw && typeof raw === 'object') {
    return raw[def.key] ?? raw[def.heading];
  }

  return undefined;
}

/**
 * Convert raw model output into the strict shape consumed by the UI.
 * Missing required sections are treated as a model failure so that the
 * caller can retry instead of rendering a half-empty application.
 */
export function normalizeMaterial(raw, input) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new MaterialFormatError('大模型返回的结构不符合要求');
  }

  const rawSections = raw.sections;
  if (!rawSections) {
    throw new MaterialFormatError('大模型返回的结果缺少 sections');
  }

  const sections = SECTION_DEFS.map((def) => {
    const item = findSection(rawSections, def);
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new MaterialFormatError(`大模型返回的结果缺少“${def.heading}”部分`);
    }

    const summary = asText(
      item.summary ?? item.lead ?? item.content ?? item.description,
    );
    const points = normalisePoints(
      item.points ?? item.bullets ?? item.highlights ?? item.items ?? [],
    );

    if (!summary && points.length === 0) {
      throw new MaterialFormatError(`“${def.heading}”部分没有有效内容`);
    }

    return {
      key: def.key,
      heading: def.heading,
      summary,
      points,
    };
  });

  const keywords = uniqueStrings(
    Array.isArray(raw.keywords) ? raw.keywords : [],
    6,
  );

  const nextSteps = Array.isArray(raw.nextSteps)
    ? raw.nextSteps
        .map((item) => {
          if (typeof item === 'string') {
            return { label: '下一步', detail: item.trim() };
          }
          if (!item || typeof item !== 'object') return null;
          return {
            label: asText(item.label ?? item.title),
            detail: asText(item.detail ?? item.description),
          };
        })
        .filter((item) => item && item.label && item.detail)
        .slice(0, 5)
    : [];

  const title =
    asText(raw.title) ||
    `${input.companyName} · ${input.applicationType}申报材料建议`;

  return {
    title,
    positioning:
      asText(raw.positioning) ||
      '以企业真实优势为基础，突出与申报类型匹配的创新能力与成长性。',
    sections,
    keywords,
    nextSteps,
  };
}
