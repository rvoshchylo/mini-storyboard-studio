import type { ApiErrorCode, Issue } from '../../../shared/types';

export type BoardErrorCode = Exclude<ApiErrorCode, 'BAD_REQUEST' | 'LLM_UNAVAILABLE' | 'INTERNAL'>;

export class BoardError extends Error {
  constructor(
    readonly code: BoardErrorCode,
    readonly details: { issues?: Issue[]; attempts?: number } = {},
  ) {
    super(code);
  }
}
