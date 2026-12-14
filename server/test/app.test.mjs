import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp, createRateLimiter } from '../app.mjs';
import { LLMError } from '../llm.mjs';
import { validRaw } from './fixtures.mjs';

const quietLogger = { info() {}, warn() {}, error() {} };
const payload = {
  companyName: '示例智能装备有限公司',
  industry: '高端装备制造',
  applicationType: '专精特新中小企业',
  advantages: '专注工业质检装备，自研多光谱成像与缺陷识别算法，已服务多家精密制造客户。',
  supplement: '研发人员占比约 35%。',
};

const fakeGenerate = async () => ({
  provider: 'DeepSeek',
  model: 'deepseek-chat',
  result: {
    ...validRaw,
    sections: validRaw.sections.map((section) => ({ ...section })),
  },
});

async function withServer(options, run) {
  const app = createApp({
    generate: fakeGenerate,
    staticDir: '',
    rateLimit: false,
    logger: quietLogger,
    ...options,
  });
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

async function post(baseUrl, body) {
  return fetch(`${baseUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('health endpoint reports service status', async () => {
  await withServer({}, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, 'qishen-ai');
  });
});

test('creates a generation record with input, metadata and five sections', async () => {
  await withServer({}, async (baseUrl) => {
    const response = await post(baseUrl, payload);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('x-request-id'));
    const body = await response.json();
    assert.match(body.data.id, /^[0-9a-f-]{36}$/);
    assert.ok(!Number.isNaN(Date.parse(body.data.createdAt)));
    assert.equal(body.data.provider, 'DeepSeek');
    assert.equal(body.data.input.companyName, payload.companyName);
    assert.equal(body.data.result.sections.length, 5);
    assert.equal(body.data.result.sections[4].heading, '申报建议');
  });
});

test('returns friendly field errors and does not call the model for invalid input', async () => {
  let called = false;
  await withServer(
    {
      generate: async () => {
        called = true;
        return fakeGenerate();
      },
    },
    async (baseUrl) => {
      const response = await post(baseUrl, { companyName: 'A' });
      assert.equal(response.status, 400);
      const body = await response.json();
      assert.equal(body.error.code, 'INVALID_INPUT');
      assert.ok(body.error.fieldErrors.companyName);
      assert.equal(called, false);
    },
  );
});

test('maps model failures to a retryable 502 without leaking internals', async () => {
  await withServer(
    {
      generate: async () => {
        throw new LLMError('internal upstream details', {
          code: 'LLM_UNAVAILABLE',
          statusCode: 502,
          retryable: true,
        });
      },
    },
    async (baseUrl) => {
      const response = await post(baseUrl, payload);
      assert.equal(response.status, 502);
      const body = await response.json();
      assert.equal(body.error.code, 'LLM_UNAVAILABLE');
      assert.equal(body.error.retryable, true);
      assert.ok(!JSON.stringify(body).includes('internal upstream details'));
    },
  );
});

test('rate limits repeated generations from one client', async () => {
  await withServer(
    { rateLimit: createRateLimiter({ max: 2, windowMs: 60_000 }) },
    async (baseUrl) => {
      assert.equal((await post(baseUrl, payload)).status, 200);
      assert.equal((await post(baseUrl, payload)).status, 200);
      const response = await post(baseUrl, payload);
      assert.equal(response.status, 429);
      assert.ok(Number(response.headers.get('retry-after')) >= 1);
      const body = await response.json();
      assert.equal(body.error.code, 'RATE_LIMITED');
    },
  );
});

test('rejects malformed JSON and unknown API paths', async () => {
  await withServer({}, async (baseUrl) => {
    const malformed = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"companyName":',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error.code, 'INVALID_JSON');

    const missing = await fetch(`${baseUrl}/api/nope`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'NOT_FOUND');
  });
});
