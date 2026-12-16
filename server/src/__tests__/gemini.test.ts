import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiClient } from '../services/llm/gemini';
import { FallbackLlmClient } from '../services/llm/fallback';
import { LlmError, type LlmClient } from '../services/llm/types';

const client = new GeminiClient('secret-key', 'some-model');
const ask = () =>
  client.complete([
    { role: 'user', content: 'scene' },
    { role: 'assistant', content: 'bad json' },
  ]);
const respond = (res: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res));

afterEach(() => vi.unstubAllGlobals());

describe('GeminiClient', () => {
  it('maps roles, sends the key only in a header and joins the text parts', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ candidates: [{ content: { parts: [{ text: '{"a"' }, { text: ':1}' }] } }] }),
      );
    vi.stubGlobal('fetch', fetchMock);
    expect(await ask()).toBe('{"a":1}');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).not.toContain('secret-key');
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('secret-key');
    const body = JSON.parse(init?.body as string) as { contents: { role: string }[] };
    expect(body.contents.map((c) => c.role)).toEqual(['user', 'model']);
  });

  it.each([
    [404, 'model_not_found'],
    [403, 'rejected'],
    [429, 'rate_limit'],
    [503, 'overloaded'],
  ])('HTTP %i → %s', async (status, reason) => {
    respond(new Response('{}', { status }));
    await expect(ask()).rejects.toMatchObject({ reason });
  });

  it('a truncated body is a connection failure, not an internal error', async () => {
    respond(new Response('{"candidates": [', { status: 200 }));
    await expect(ask()).rejects.toMatchObject({ reason: 'network' });
  });
});

describe('FallbackLlmClient', () => {
  const ok: LlmClient = { complete: () => Promise.resolve('spare') };
  const failing = (reason: LlmError['reason']): LlmClient => ({
    complete: () => Promise.reject(new LlmError(reason)),
  });

  it('overloaded model → the spare one answers', async () => {
    expect(await new FallbackLlmClient([failing('overloaded'), ok]).complete([])).toBe('spare');
  });

  it('a rejected key is not retried on the spare model', async () => {
    await expect(new FallbackLlmClient([failing('rejected'), ok]).complete([])).rejects.toMatchObject({
      reason: 'rejected',
    });
  });

  it('all models failed → reports the reason of the primary one', async () => {
    const all = new FallbackLlmClient([failing('rate_limit'), failing('overloaded')]);
    await expect(all.complete([])).rejects.toMatchObject({ reason: 'rate_limit' });
  });
});
