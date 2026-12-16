import type { LlmFailure } from '../../../../shared/types';
import { LlmError, type LlmClient, type LlmMessage } from './types';

const WORTH_SWITCHING: LlmFailure[] = ['overloaded', 'rate_limit', 'network', 'model_not_found'];

export class FallbackLlmClient implements LlmClient {
  constructor(private readonly clients: LlmClient[]) {}

  async complete(messages: LlmMessage[]): Promise<string> {
    let failure: LlmError | undefined;
    for (const client of this.clients) {
      try {
        return await client.complete(messages);
      } catch (e) {
        if (!(e instanceof LlmError) || !WORTH_SWITCHING.includes(e.reason)) throw e;
        failure ??= e;
      }
    }
    throw failure ?? new Error('FallbackLlmClient needs at least one client');
  }
}
