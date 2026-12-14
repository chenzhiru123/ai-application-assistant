import { SECTION_KEYS, type GenerationRecord } from '../types';

const HISTORY_KEY = 'qishen-ai:history:v1';
export const HISTORY_LIMIT = 30;

function isRecord(value: unknown): value is GenerationRecord {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<GenerationRecord>;
  if (
    typeof item.id !== 'string' ||
    typeof item.createdAt !== 'string' ||
    typeof item.provider !== 'string' ||
    !item.input ||
    typeof item.input !== 'object' ||
    !item.result ||
    typeof item.result !== 'object'
  ) {
    return false;
  }

  const result = item.result;
  return (
    typeof result.title === 'string' &&
    typeof result.positioning === 'string' &&
    Array.isArray(result.sections) &&
    result.sections.length === SECTION_KEYS.length &&
    SECTION_KEYS.every(
      (key, index) =>
        result.sections[index]?.key === key &&
        typeof result.sections[index]?.heading === 'string' &&
        typeof result.sections[index]?.summary === 'string' &&
        Array.isArray(result.sections[index]?.points),
    )
  );
}

export function loadHistory(): GenerationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isRecord).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function saveHistory(records: GenerationRecord[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(records.slice(0, HISTORY_LIMIT)),
    );
    return true;
  } catch {
    return false;
  }
}
