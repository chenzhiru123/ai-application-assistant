import {
  MaterialFormatError,
  extractJsonObject,
  normalizeMaterial,
} from './normalize.mjs';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompt.mjs';

const DEFAULT_TIMEOUT_MS = 55_000;
const MAX_SECTION_RETRIES = 1;

export class LLMError extends Error {
  constructor(message, { code = 'LLM_FAILED', retryable = true, statusCode = 502, cause } = {}) {
    super(message);
    this.name = 'LLMError';
    this.code = code;
    this.retryable = retryable;
    this.statusCode = statusCode;
    this.cause = cause;
  }
}

function numberFromEnv(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Build the ordered provider list from environment configuration.
 * DeepSeek is preferred when a key exists; Pollinations keeps the demo usable
 * without a key and can be disabled for private enterprise data.
 */
export function providerCandidates(env = process.env) {
  const requested = (env.LLM_PROVIDER || '').trim().toLowerCase();
  const hasDeepSeekKey = Boolean((env.DEEPSEEK_API_KEY || '').trim());
  const fallbackEnabled = (env.LLM_FALLBACK ?? 'on').trim().toLowerCase() !== 'off';

  const deepseek = {
    id: 'deepseek',
    label: 'DeepSeek',
    endpoint:
      (env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com').replace(/\/+$/, '') +
      '/chat/completions',
    apiKey: (env.DEEPSEEK_API_KEY || '').trim(),
    model: (env.LLM_MODEL || 'deepseek-chat').trim(),
  };

  const pollinations = {
    id: 'pollinations',
    label: 'Pollinations',
    endpoint: 'https://text.pollinations.ai/openai',
    apiKey: '',
    model: (env.POLLINATIONS_MODEL || 'openai').trim(),
  };

  if (requested === 'deepseek') return hasDeepSeekKey ? [deepseek] : [];
  if (requested === 'pollinations') return [pollinations];
  if (hasDeepSeekKey) {
    return fallbackEnabled ? [deepseek, pollinations] : [deepseek];
  }
  return fallbackEnabled ? [pollinations] : [];
}

function headersFor(provider) {
  const headers = { 'Content-Type': 'application/json' };
  if (provider.apiKey) headers.Authorization = `Bearer ${provider.apiKey}`;
  return headers;
}

async function defaultCallChat(provider, messages, timeoutMs) {
  let response;
  try {
    response = await fetch(provider.endpoint, {
      method: 'POST',
      headers: headersFor(provider),
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature: 0.45,
        max_tokens: 3600,
        response_format: { type: 'json_object' },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const isTimeout =
      error?.name === 'TimeoutError' || error?.name === 'AbortError';
    throw new LLMError(
      isTimeout ? '大模型请求超时' : '无法连接大模型服务',
      {
        code: isTimeout ? 'LLM_TIMEOUT' : 'LLM_NETWORK_ERROR',
        retryable: true,
        statusCode: 502,
        cause: error,
      },
    );
  }

  if (!response.ok) {
    throw new LLMError(`大模型服务返回 HTTP ${response.status}`, {
      code: 'LLM_UPSTREAM_ERROR',
      retryable: response.status === 429 || response.status >= 500,
      statusCode: 502,
    });
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new LLMError('大模型服务返回了无法解析的响应', {
      code: 'LLM_BAD_RESPONSE',
      retryable: true,
      statusCode: 502,
      cause: error,
    });
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new LLMError('大模型没有返回有效内容', {
      code: 'LLM_EMPTY_RESPONSE',
      retryable: true,
      statusCode: 502,
    });
  }

  return {
    content,
    model: typeof payload.model === 'string' ? payload.model : provider.model,
  };
}

function retryMessages(messages, previousOutput) {
  return [
    ...messages,
    { role: 'assistant', content: previousOutput.slice(0, 6000) },
    {
      role: 'user',
      content:
        '你上一条输出未通过格式校验。请重新输出一个合法 JSON 对象：只包含 title、positioning、sections、keywords、nextSteps 五个字段，sections 必须且只能按顺序包含 background、technology、market、team、suggestions 五项，每项都要有 summary 与 points。不要输出 Markdown、代码块或任何解释文字。',
    },
  ];
}

async function callProviderWithRetry(provider, messages, timeoutMs, callChat) {
  let workingMessages = messages;
  let lastFormatError;

  for (let attempt = 0; attempt <= MAX_SECTION_RETRIES; attempt += 1) {
    let rawContent = '';
    try {
      const response = await callChat(provider, workingMessages, timeoutMs);
      rawContent = response.content;
      const parsed = extractJsonObject(rawContent);
      return { raw: parsed, model: response.model };
    } catch (error) {
      if (error instanceof MaterialFormatError) {
        lastFormatError = error;
        workingMessages = retryMessages(messages, rawContent || '（空内容）');
        continue;
      }
      throw error;
    }
  }

  throw lastFormatError ?? new MaterialFormatError('大模型输出格式不符合要求');
}

/**
 * Generate a structured application outline using the configured providers.
 * A failed primary provider falls through to the next candidate.
 */
export async function generateMaterial(
  input,
  {
    env = process.env,
    callChat = defaultCallChat,
    logger = console,
  } = {},
) {
  const candidates = providerCandidates(env);
  if (candidates.length === 0) {
    throw new LLMError('服务端尚未配置大模型密钥', {
      code: 'LLM_NOT_CONFIGURED',
      retryable: false,
      statusCode: 503,
    });
  }

  const timeoutMs = numberFromEnv(env.LLM_TIMEOUT_MS, DEFAULT_TIMEOUT_MS);
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: buildUserPrompt(input) },
  ];

  const failures = [];
  for (const provider of candidates) {
    const startedAt = Date.now();
    try {
      const { raw, model } = await callProviderWithRetry(
        provider,
        messages,
        timeoutMs,
        callChat,
      );
      const result = normalizeMaterial(raw, input);
      logger.info?.(
        `[llm] generated provider=${provider.id} model=${model} in ${Date.now() - startedAt}ms`,
      );
      return { provider: provider.label, model, result };
    } catch (error) {
      failures.push(`${provider.id}: ${error?.code || error?.message || 'unknown'}`);
      logger.warn?.(
        `[llm] provider=${provider.id} failed after ${Date.now() - startedAt}ms code=${error?.code || 'UNKNOWN'}`,
      );
    }
  }

  const hasConfigFailure = failures.some((failure) =>
    failure.startsWith('deepseek: LLM_NOT_CONFIGURED'),
  );
  const error = new LLMError('申报顾问暂时繁忙，请稍后再试', {
    code: hasConfigFailure ? 'LLM_NOT_CONFIGURED' : 'LLM_UNAVAILABLE',
    retryable: true,
    statusCode: hasConfigFailure ? 503 : 502,
  });
  error.failures = failures;
  throw error;
}
