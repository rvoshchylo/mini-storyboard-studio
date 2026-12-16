import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiClient } from '../services/llm/gemini';
import { GroqClient } from '../services/llm/groq';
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

describe('GroqClient', () => {
  const groq = new GroqClient('groq-key', 'some-model');

  it('sends the key only in a header and returns the text', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ choices: [{ message: { content: '{"a":1}' } }] }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await groq.complete([{ role: 'user', content: 'scene' }])).toBe('{"a":1}');

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).not.toContain('groq-key');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer groq-key');
    expect(JSON.parse(init?.body as string)).toMatchObject({
      model: 'some-model',
      messages: [{ role: 'user', content: 'scene' }],
    });
  });

  it('a request above the free token limit is a rate limit', async () => {
    respond(new Response('{}', { status: 413 }));
    await expect(groq.complete([])).rejects.toMatchObject({ reason: 'rate_limit' });
  });

  it('an answer without text → empty', async () => {
    respond(Response.json({ choices: [] }));
    await expect(groq.complete([])).rejects.toMatchObject({ reason: 'empty' });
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

  it('every model is overloaded → one more round, then it gives up', async () => {
    const complete = vi
      .fn<LlmClient['complete']>()
      .mockRejectedValueOnce(new LlmError('overloaded'))
      .mockResolvedValue('second try');
    expect(await new FallbackLlmClient([{ complete }], 0).complete([])).toBe('second try');

    const down = vi.fn<LlmClient['complete']>().mockRejectedValue(new LlmError('overloaded'));
    await expect(new FallbackLlmClient([{ complete: down }], 0).complete([])).rejects.toMatchObject({
      reason: 'overloaded',
    });
    expect(down).toHaveBeenCalledTimes(2);
  });

  it('a wrong key of the spare provider does not hide why the primary one failed', async () => {
    const both = new FallbackLlmClient([failing('rate_limit'), failing('rejected')]);
    await expect(both.complete([])).rejects.toMatchObject({ reason: 'rate_limit' });
  });

  it('all models failed → reports the reason of the primary one', async () => {
    const all = new FallbackLlmClient([failing('rate_limit'), failing('overloaded')]);
    await expect(all.complete([])).rejects.toMatchObject({ reason: 'rate_limit' });
  });
});
