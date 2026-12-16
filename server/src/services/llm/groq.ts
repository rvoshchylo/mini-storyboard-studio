import { postJson } from './http';
import { LlmError, type LlmClient, type LlmMessage } from './types';

interface GroqResponse {
  choices?: { message?: { content?: string | null } }[];
}

export class GroqClient implements LlmClient {
  constructor(
    private readonly apiKey: string,
    private readonly model: string,
  ) {}

  async complete(messages: LlmMessage[]): Promise<string> {
    const data = await postJson<GroqResponse>(
      'https://api.groq.com/openai/v1/chat/completions',
      { authorization: `Bearer ${this.apiKey}` },
      {
        model: this.model,
        messages,
        temperature: 0.3,
        reasoning_effort: 'low',
        response_format: { type: 'json_object' },
      },
    );
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new LlmError('empty');
    return text;
  }
}
