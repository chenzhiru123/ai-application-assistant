import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MaterialFormatError,
  extractJsonObject,
  normalizeMaterial,
} from '../normalize.mjs';
import { input, validRaw } from './fixtures.mjs';

test('extracts JSON from code fences and surrounding prose', () => {
  const fenced = '```json\n{"ok":true}\n```';
  assert.deepEqual(extractJsonObject(fenced), { ok: true });

  const prose = '以下是结果：\n{"ok":true}\n希望有帮助。';
  assert.deepEqual(extractJsonObject(prose), { ok: true });
});

test('throws a typed error on empty or invalid content', () => {
  assert.throws(() => extractJsonObject(''), MaterialFormatError);
  assert.throws(() => extractJsonObject('not json'), MaterialFormatError);
  assert.throws(() => extractJsonObject('[1,2,3]'), MaterialFormatError);
});

test('normalises the five sections into canonical order', () => {
  const raw = {
    ...validRaw,
    sections: [...validRaw.sections].reverse(),
  };
  const result = normalizeMaterial(raw, input);
  assert.deepEqual(
    result.sections.map((section) => section.heading),
    ['项目背景', '核心技术与优势', '市场与商业化', '团队情况', '申报建议'],
  );
  assert.equal(result.sections[0].summary.length > 0, true);
  assert.equal(result.title, validRaw.title);
});

test('accepts sections keyed by section id', () => {
  const sections = Object.fromEntries(validRaw.sections.map((section) => [section.key, section]));
  const result = normalizeMaterial({ ...validRaw, sections }, input);
  assert.equal(result.sections.length, 5);
});

test('accepts points as objects and deduplicates them', () => {
  const raw = {
    ...validRaw,
    sections: validRaw.sections.map((section, index) =>
      index === 0
        ? {
            ...section,
            points: [
              { title: '产业需求', detail: '精密制造需要更稳定的在线检测能力。' },
              '产业需求：精密制造需要更稳定的在线检测能力。',
            ],
          }
        : section,
    ),
  };
  const result = normalizeMaterial(raw, input);
  assert.equal(result.sections[0].points.length, 1);
  assert.match(result.sections[0].points[0], /产业需求：/);
});

test('rejects a response missing a required section', () => {
  const raw = { ...validRaw, sections: validRaw.sections.slice(0, 4) };
  assert.throws(() => normalizeMaterial(raw, input), /申报建议/);
});

test('fills safe fallbacks for title and positioning', () => {
  const raw = { ...validRaw, title: '', positioning: '' };
  const result = normalizeMaterial(raw, input);
  assert.match(result.title, /示例智能装备有限公司/);
  assert.ok(result.positioning.length > 0);
});
