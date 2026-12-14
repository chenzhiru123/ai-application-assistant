import type { ApplicationInput, FormErrors, GenerationRecord } from '../types';

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: FormErrors;
  retryable: boolean;
  requestId?: string;

  constructor(
    message: string,
    options: {
      status?: number;
      code?: string;
      fieldErrors?: FormErrors;
      retryable?: boolean;
      requestId?: string;
    } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status ?? 0;
    this.code = options.code ?? 'UNKNOWN_ERROR';
    this.fieldErrors = options.fieldErrors;
    this.retryable = options.retryable ?? true;
    this.requestId = options.requestId;
  }
}

interface GenerateResponse {
  data?: GenerationRecord;
  error?: {
    code?: string;
    message?: string;
    fieldErrors?: FormErrors;
    retryable?: boolean;
    requestId?: string;
  };
}

const REQUEST_TIMEOUT_MS = 150_000;

export async function requestGeneration(
  input: ApplicationInput,
  { signal }: { signal?: AbortSignal } = {},
): Promise<GenerationRecord> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const abortFromCaller = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', abortFromCaller, { once: true });
  }

  try {
    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    let payload: GenerateResponse | null = null;
    try {
      payload = (await response.json()) as GenerateResponse;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      throw new ApiError(
        payload?.error?.message || '生成失败，请稍后重试。',
        {
          status: response.status,
          code: payload?.error?.code,
          fieldErrors: payload?.error?.fieldErrors,
          retryable: payload?.error?.retryable ?? response.status >= 500,
          requestId: payload?.error?.requestId,
        },
      );
    }

    if (!payload?.data) {
      throw new ApiError('服务返回内容不完整，请稍后重试。', {
        status: response.status,
        code: 'INVALID_RESPONSE',
      });
    }

    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (signal?.aborted) {
      throw new ApiError('生成已取消。', { code: 'ABORTED', retryable: true });
    }

    if (timedOut) {
      throw new ApiError('生成超时了，请稍后重新生成。', {
        code: 'CLIENT_TIMEOUT',
        retryable: true,
      });
    }

    throw new ApiError('网络连接不太稳定，请检查网络后重试。', {
      code: 'NETWORK_ERROR',
      retryable: true,
    });
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', abortFromCaller);
  }
}
