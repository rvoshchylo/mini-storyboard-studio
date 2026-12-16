import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import type { ApiErrorBody } from '../../../shared/types';
import { BoardError, type BoardErrorCode } from '../domain/errors';
import { LlmError } from '../services/llm/types';

interface HttpError {
  status: number;
  error: ApiErrorBody['error'];
}

const BOARD_ERROR_STATUS: Record<BoardErrorCode, number> = {
  NOT_FOUND: 404,
  PLANNING_IN_PROGRESS: 409,
  SHOT_BUSY: 409,
  TAKE_NOT_READY: 409,
  NOT_A_SCENE: 422,
  LLM_INVALID: 422,
  SHOT_INVALID: 422,
};

function toHttpError(err: unknown): HttpError {
  if (err instanceof BoardError) {
    return { status: BOARD_ERROR_STATUS[err.code], error: { code: err.code, ...err.details } };
  }
  if (err instanceof LlmError) {
    return { status: 502, error: { code: 'LLM_UNAVAILABLE', reason: err.reason } };
  }
  if (err instanceof ZodError) return { status: 400, error: { code: 'BAD_REQUEST' } };

  const { statusCode } = err as Partial<FastifyError>;
  if (statusCode && statusCode < 500) return { status: statusCode, error: { code: 'BAD_REQUEST' } };
  return { status: 500, error: { code: 'INTERNAL' } };
}

export function registerExceptionFilter(app: FastifyInstance): void {
  app.setErrorHandler((err, _req, reply) => {
    const { status, error } = toHttpError(err);
    if (status === 500) app.log.error(err);
    return reply.status(status).send({ error } satisfies ApiErrorBody);
  });
  app.setNotFoundHandler((_req, reply) =>
    reply.status(404).send({ error: { code: 'NOT_FOUND' } } satisfies ApiErrorBody),
  );
}
