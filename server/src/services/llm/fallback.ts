import type { LlmFailure } from '../../../../shared/types';
import { LlmError, type LlmClient, type LlmMessage } from './types';

const WORTH_SWITCHING: LlmFailure[] = ['overloaded', 'rate_limit', 'network', 'model_not_found'];
const RETRY_DELAY_MS = 5_000;

export class FallbackLlmClient implements LlmClient {
  constructor(
    private readonly clients: LlmClient[],
    private readonly retryDelayMs = RETRY_DELAY_MS,
  ) {}

  /** Overloads are short, so if every model failed, the whole list gets one more try. */
  async complete(messages: LlmMessage[]): Promise<string> {
    try {
      return await this.askInOrder(messages);
    } catch (e) {
      if (!(e instanceof LlmError) || e.reason !== 'overloaded') throw e;
      await new Promise((r) => setTimeout(r, this.retryDelayMs));
      return this.askInOrder(messages);
    }
  }

  private async askInOrder(messages: LlmMessage[]): Promise<string> {
    let failure: LlmError | undefined;
    for (const client of this.clients) {
      try {
        return await client.complete(messages);
      } catch (e) {
        if (!(e instanceof LlmError)) throw e;
        // The primary model's reason is the one worth showing, whatever the spare ones say.
        failure ??= e;
        if (!WORTH_SWITCHING.includes(failure.reason)) throw failure;
      }
    }
    throw failure ?? new Error('FallbackLlmClient needs at least one client');
  }
}
