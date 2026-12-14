import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LLMError,
  generateMaterial,
  providerCandidates,
} from '../llm.mjs';
import { input, validRaw } from './fixtures.mjs';

const quietLogger = { info() {}, warn() {}, error() {} };

test('provider selection prefers DeepSeek and enables Pollinations fallback', () => {
  const candidates = providerCandidates({
    DEEPSEEK_API_KEY: 'test-key',
    LLM_FALLBACK: 'on',
  });
  assert.deepEqual(candidates.map((item) => item.id), ['deepseek', 'pollinations']);
  assert.match(candidates[0].endpoint, /api\.deepseek\.com\/chat\/completions$/);
});

test('provider selection works without a key and respects opt-out', () => {
  assert.deepEqual(providerCandidates({}).map((item) => item.id), ['pollinations']);
  assert.deepEqual(providerCandidates({ LLM_FALLBACK: 'off' }), []);
  assert.deepEqual(
    providerCandidates({ DEEPSEEK_API_KEY: 'test-key', LLM_FALLBACK: 'off' }).map(
      (item) => item.id,
    ),
    ['deepseek'],
  );
  assert.deepEqual(
    providerCandidates({ DEEPSEEK_API_KEY: 'test-key', LLM_PROVIDER: 'pollinations' }).map(
      (item) => item.id,
    ),
    ['pollinations'],
  );
});

test('generates a normalised record from a provider', async () => {
  const output = await generateMaterial(input, {
    env: { DEEPSEEK_API_KEY: 'test-key', LLM_FALLBACK: 'off' },
    logger: quietLogger,
    callChat: async () => ({ content: JSON.stringify(validRaw), model: 'deepseek-chat' }),
  });

  assert.equal(output.provider, 'DeepSeek');
  assert.equal(output.model, 'deepseek-chat');
  assert.equal(output.result.sections.length, 5);
});

test('retries once when the first answer is not valid JSON', async () => {
  let calls = 0;
  const output = await generateMaterial(input, {
    env: { DEEPSEEK_API_KEY: 'test-key', LLM_FALLBACK: 'off' },
    logger: quietLogger,
    callChat: async () => {
      calls += 1;
      return calls === 1
        ? { content: '不是 JSON', model: 'deepseek-chat' }
        : { content: JSON.stringify(validRaw), model: 'deepseek-chat' };
    },
  });

  assert.equal(calls, 2);
  assert.equal(output.result.title, validRaw.title);
});

test('falls back to the second provider when the primary fails', async () => {
  const seen = [];
  const output = await generateMaterial(input, {
    env: {
      DEEPSEEK_API_KEY: 'test-key',
      LLM_FALLBACK: 'on',
    },
    logger: quietLogger,
    callChat: async (provider) => {
      seen.push(provider.id);
      if (provider.id === 'deepseek') {
        throw new LLMError('upstream failed', { code: 'LLM_UPSTREAM_ERROR' });
      }
      return { content: JSON.stringify(validRaw), model: 'openai' };
    },
  });

  assert.deepEqual(seen, ['deepseek', 'pollinations']);
  assert.equal(output.provider, 'Pollinations');
});

test('throws a typed error when no provider is configured', async () => {
  await assert.rejects(
    () =>
      generateMaterial(input, {
        env: { LLM_FALLBACK: 'off' },
        logger: quietLogger,
      }),
    (error) => error instanceof LLMError && error.code === 'LLM_NOT_CONFIGURED',
  );
});

test('throws a friendly error when every provider fails', async () => {
  await assert.rejects(
    () =>
      generateMaterial(input, {
        env: { DEEPSEEK_API_KEY: 'test-key', LLM_FALLBACK: 'off' },
        logger: quietLogger,
        callChat: async () => {
          throw new LLMError('upstream failed');
        },
      }),
    (error) =>
      error instanceof LLMError &&
      error.code === 'LLM_UNAVAILABLE' &&
      error.statusCode === 502,
  );
});
