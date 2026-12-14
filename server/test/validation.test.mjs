import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInput } from '../validation.mjs';

const valid = {
  companyName: '  示例智能装备有限公司  ',
  industry: '高端装备制造',
  applicationType: '专精特新中小企业',
  advantages: '专注工业质检装备，自研多光谱成像与缺陷识别算法，已服务多家精密制造客户。',
  supplement: '',
};

test('accepts and trims a valid request', () => {
  const result = validateInput(valid);
  assert.equal(result.ok, true);
  assert.equal(result.data.companyName, '示例智能装备有限公司');
  assert.equal(result.data.supplement, '');
  assert.deepEqual(result.fieldErrors, {});
});

test('returns field errors for missing or too-short input', () => {
  const result = validateInput({});
  assert.equal(result.ok, false);
  assert.match(result.fieldErrors.companyName, /企业名称/);
  assert.match(result.fieldErrors.advantages, /核心优势/);
  assert.equal(result.fieldErrors.supplement, undefined);
});

test('rejects oversized fields', () => {
  const result = validateInput({
    ...valid,
    companyName: '企'.repeat(81),
    advantages: '优'.repeat(2001),
  });
  assert.equal(result.ok, false);
  assert.match(result.fieldErrors.companyName, /不能超过 80/);
  assert.match(result.fieldErrors.advantages, /不能超过 2000/);
});

test('handles non-object payloads without throwing', () => {
  const result = validateInput(null);
  assert.equal(result.ok, false);
  assert.ok(Object.keys(result.fieldErrors).length >= 4);
});
