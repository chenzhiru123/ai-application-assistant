import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { generateMaterial, providerCandidates } from './llm.mjs';
import { validateInput } from './validation.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STATIC_DIR = path.resolve(__dirname, '..', 'dist');

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

export function createRateLimiter({
  windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 10 * 60 * 1000,
  max = Number(process.env.RATE_LIMIT_MAX) || 10,
} = {}) {
  const buckets = new Map();

  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const recent = (buckets.get(key) || []).filter((time) => time > now - windowMs);

    if (recent.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: '生成次数已达当前时间窗口上限，请稍后再试。',
          retryable: true,
        },
      });
    }

    recent.push(now);
    buckets.set(key, recent);

    if (buckets.size > 5000) {
      for (const [bucketKey, times] of buckets) {
        if (!times.some((time) => time > now - windowMs)) buckets.delete(bucketKey);
      }
    }

    return next();
  };
}

/**
 * Express application factory. Dependencies are injectable so API tests can
 * run without hitting a real model provider.
 */
export function createApp({
  generate = generateMaterial,
  staticDir = DEFAULT_STATIC_DIR,
  logger = console,
  rateLimit = createRateLimiter(),
} = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req, res, next) => {
    const requestId = randomUUID();
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(name, value);
    }
    next();
  });

  app.use(express.json({ limit: '24kb' }));

  app.get('/api/health', (req, res) => {
    const candidates = providerCandidates(process.env);
    res.json({
      ok: true,
      service: 'qishen-ai',
      provider: candidates[0]?.id || 'unconfigured',
      fallback: candidates.length > 1,
      time: new Date().toISOString(),
    });
  });

  app.post('/api/generate', rateLimit || ((req, res, next) => next()), async (req, res) => {
    const validation = validateInput(req.body);
    if (!validation.ok) {
      return res.status(400).json({
        error: {
          code: 'INVALID_INPUT',
          message: '请检查表单内容后再试。',
          fieldErrors: validation.fieldErrors,
          retryable: false,
        },
      });
    }

    try {
      const output = await generate(validation.data);
      return res.json({
        data: {
          id: randomUUID(),
          createdAt: new Date().toISOString(),
          provider: output.provider,
          model: output.model,
          input: validation.data,
          result: output.result,
        },
      });
    } catch (error) {
      const statusCode = Number(error?.statusCode) || 502;
      const code = error?.code || 'GENERATION_FAILED';
      const retryable = error?.retryable !== false;
      logger.error?.(
        `[api] generation failed requestId=${res.locals.requestId} code=${code} status=${statusCode}`,
      );
      return res.status(statusCode).json({
        error: {
          code,
          message:
            statusCode === 503
              ? '生成服务暂时不可用，请稍后重试。'
              : '申报顾问暂时繁忙，请稍后重试。',
          retryable,
          requestId: res.locals.requestId,
        },
      });
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: '接口不存在。',
        retryable: false,
      },
    });
  });

  const indexHtml = staticDir ? path.join(staticDir, 'index.html') : '';
  if (staticDir && fs.existsSync(indexHtml)) {
    app.use(
      express.static(staticDir, {
        index: false,
        setHeaders(res, filePath) {
          if (/[\\/]assets[\\/]/.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(indexHtml);
    });
  }

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: '页面或接口不存在。',
        retryable: false,
      },
    });
  });

  // Express recognises error middleware by its four-argument signature.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error?.type === 'entity.too.large') {
      return res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: '提交的内容过长，请精简后重试。',
          retryable: false,
        },
      });
    }

    if (error instanceof SyntaxError && 'body' in error) {
      return res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: '请求格式不正确。',
          retryable: false,
        },
      });
    }

    logger.error?.(`[api] unhandled error requestId=${res.locals.requestId}`, error);
    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: '服务出现了一点问题，请稍后重试。',
        retryable: true,
        requestId: res.locals.requestId,
      },
    });
  });

  return app;
}
