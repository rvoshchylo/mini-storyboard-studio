import type { LlmFailure } from '../../../../shared/types';

export interface LlmMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmClient {
  complete(messages: LlmMessage[]): Promise<string>;
}

export class LlmError extends Error {
  constructor(readonly reason: LlmFailure) {
    super(`LLM unavailable: ${reason}`);
  }
}
