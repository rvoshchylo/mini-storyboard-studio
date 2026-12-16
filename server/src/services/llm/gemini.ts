import type { LlmFailure } from '../../../../shared/types';
import { LlmError, type LlmClient, type LlmMessage } from './types';

const TIMEOUT_MS = 45_000;

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  promptFeedback?: { blockReason?: string };
}

function failureFor(status: number): LlmFailure {
  if (status === 429) return 'rate_limit';
  if (status === 404) return 'model_not_found';
  return status >= 500 ? 'overloaded' : 'rejected';
}

export class GeminiClient implements LlmClient {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete(messages: LlmMessage[]): Promise<string> {
    const data = await this.request(messages);
    if (data.promptFeedback?.blockReason) {
      throw new LlmError('blocked');
    }
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
    if (!text) throw new LlmError('empty');
    return text;
  }

  private async request(messages: LlmMessage[]): Promise<GeminiResponse> {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': this.apiKey },
          body: JSON.stringify({
            contents: messages.map((m) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.3,
              thinkingConfig: { thinkingLevel: 'low' },
            },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      if (!res.ok) throw new LlmError(failureFor(res.status));
      return (await res.json()) as GeminiResponse;
    } catch (e) {
      if (e instanceof LlmError) throw e;
      throw new LlmError('network');
    }
  }
}
