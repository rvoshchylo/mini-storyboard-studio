import type { ApiErrorBody, ApiErrorCode, BoardState, ShotPatch } from '../../shared/types';

type ErrorDetails = Omit<ApiErrorBody['error'], 'code'>;

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode | 'NETWORK',
    readonly details: ErrorDetails = {},
  ) {
    super(code);
  }
}

async function request(
  method: string,
  url: string,
  options: { body?: unknown; signal?: AbortSignal } = {},
): Promise<BoardState> {
  const { body, signal } = options;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('NETWORK');
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ApiErrorBody | null;
    if (!data?.error) throw new ApiError('NETWORK');
    const { code, ...details } = data.error;
    throw new ApiError(code, details);
  }
  return (await res.json()) as BoardState;
}

export const api = {
  state: (signal?: AbortSignal) => request('GET', '/api/state', { signal }),
  createScene: (text: string) => request('POST', '/api/scene', { body: { text } }),
  editShot: (id: string, patch: ShotPatch) => request('PATCH', `/api/shots/${id}`, { body: patch }),
  generate: (id: string) => request('POST', `/api/shots/${id}/generate`),
  generateAll: () => request('POST', '/api/generate-all'),
  retryFailed: () => request('POST', '/api/retry-failed'),
  approve: (shotId: string, takeId: string) =>
    request('POST', `/api/shots/${shotId}/takes/${takeId}/approve`),
  unapprove: (shotId: string) => request('DELETE', `/api/shots/${shotId}/approval`),
};
