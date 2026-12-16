import type { LlmFailure } from '../../../../shared/types';
import { LlmError } from './types';

const TIMEOUT_MS = 45_000;

function failureFor(status: number): LlmFailure {
  // 413: the request is larger than the free tokens-per-minute limit.
  if (status === 429 || status === 413) return 'rate_limit';
  if (status === 404) return 'model_not_found';
  return status >= 500 ? 'overloaded' : 'rejected';
}

/** Every failure, including a timeout or a broken body, becomes an LlmError. */
export async function postJson<T>(url: string, headers: Record<string, string>, body: unknown): Promise<T> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new LlmError(failureFor(res.status));
    return (await res.json()) as T;
  } catch (e) {
    if (e instanceof LlmError) throw e;
    throw new LlmError('network');
  }
}
