import { describe, expect, it, vi } from 'vitest';
import { MAX_SCENE_LENGTH } from '../../../shared/rules';
import type { ApiErrorBody, BoardState } from '../../../shared/types';
import { buildApp } from '../http/app';
import { BoardService } from '../services/boardService';
import { GenerationService } from '../services/generationService';
import { createLimiter } from '../services/limiter';
import { GenerationError } from '../services/ports';
import { LlmError } from '../services/llm/types';
import { characters, flush, manualGenerator, memoryStore } from './helpers';

const SCENE = 'INT. ROOFTOP RESTAURANT — EVENING. Maya waits.';
const reply = (duration: number) =>
  JSON.stringify({ shots: [{ n: 1, duration, characters: ['maya'], action: 'Maya waits', line: null }] });

function setup(complete: () => Promise<string> = () => Promise.resolve(reply(4))) {
  const store = memoryStore();
  const { generator, calls } = manualGenerator();
  const generation = new GenerationService(store, generator, createLimiter(3), characters);
  const app = buildApp(
    new BoardService({
      store,
      characters,
      llm: { complete },
      generation,
      meta: { llmProvider: 'mock', maxConcurrent: 3, generationSeconds: { min: 5, max: 20 } },
    }),
  );
  const call = async (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: object) => {
    const res = await app.inject({ method, url, payload });
    return { status: res.statusCode, body: res.json<BoardState & ApiErrorBody>() };
  };
  return { app, call, calls, store };
}

describe('API', () => {
  it('full path: scene → generation → approval → approval removed', async () => {
    const { call, calls } = setup();
    const { body: created } = await call('POST', '/api/scene', { text: SCENE });
    const shotUrl = `/api/shots/${created.shots[0]!.id}`;

    const { body: started } = await call('POST', `${shotUrl}/generate`);
    const take = started.shots[0]!.takes[0]!;
    expect(take.status).toBe('generating');
    expect((await call('POST', `${shotUrl}/takes/${take.id}/approve`)).status).toBe(409);
    expect((await call('POST', `${shotUrl}/generate`)).status).toBe(409);
    expect((await call('PATCH', shotUrl, { action: 'x' })).status).toBe(409);

    calls[0]!.succeed();
    await flush();
    const approved = await call('POST', `${shotUrl}/takes/${take.id}/approve`);
    expect(approved.body.shots[0]!.approvedTakeId).toBe(take.id);
    expect((await call('DELETE', `${shotUrl}/approval`)).body.shots[0]!.approvedTakeId).toBeNull();

    expect((await call('POST', `${shotUrl}/generate`)).body.shots[0]!.takes).toHaveLength(2);
  });

  it('model never fixes its answer → 422 with the issues, the old board is untouched', async () => {
    let duration = 4;
    const { call, store } = setup(() => Promise.resolve(reply(duration)));
    await call('POST', '/api/scene', { text: SCENE });
    const before = store.data.shots;

    duration = 9;
    const { status, body } = await call('POST', '/api/scene', { text: SCENE });
    expect(status).toBe(422);
    expect(body.error).toMatchObject({ code: 'LLM_INVALID', attempts: 3 });
    expect(body.error.issues?.[0]).toMatchObject({ code: 'duration', shot: 1, duration: 9 });
    expect(store.data.shots).toBe(before);
  });

  it('LLM unavailable → 502, and the next attempt is not blocked', async () => {
    const { call } = setup(() => Promise.reject(new LlmError('rate_limit')));
    const { status, body } = await call('POST', '/api/scene', { text: SCENE });
    expect(status).toBe(502);
    expect(body.error).toEqual({ code: 'LLM_UNAVAILABLE', reason: 'rate_limit' });
    expect((await call('POST', '/api/scene', { text: SCENE })).status).toBe(502);
  });

  it('editing obeys the same rules and puts the speaker in the shot', async () => {
    const { call } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const url = `/api/shots/${body.shots[0]!.id}`;

    const long = { speaker: 'claire', text: 'w '.repeat(11) };
    expect((await call('PATCH', url, { line: long })).status).toBe(422);

    const ok = await call('PATCH', url, { line: { speaker: 'claire', text: 'Hi.' } });
    expect(ok.body.shots[0]!.characters).toEqual(['maya', 'claire']);
  });

  it('a character can be removed from a shot, but not the one who speaks', async () => {
    const { call } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const url = `/api/shots/${body.shots[0]!.id}`;
    const charactersAfter = async (patch: object) =>
      (await call('PATCH', url, patch)).body.shots[0]!.characters;

    expect(await charactersAfter({ characters: ['maya', 'claire'] })).toEqual(['maya', 'claire']);
    expect(await charactersAfter({ characters: ['maya'] })).toEqual(['maya']);
    const line = { speaker: 'maya', text: 'Hi.' };
    expect(await charactersAfter({ characters: ['claire'], line })).toEqual(['claire', 'maya']);
  });

  it('approval is dropped when the picture changes and kept when only the line does', async () => {
    const { call, calls } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const url = `/api/shots/${body.shots[0]!.id}`;
    const takeId = (await call('POST', `${url}/generate`)).body.shots[0]!.takes[0]!.id;
    calls[0]!.succeed();
    await flush();
    await call('POST', `${url}/takes/${takeId}/approve`);

    const lineOnly = await call('PATCH', url, { line: { speaker: 'maya', text: 'Hi.' } });
    expect(lineOnly.body.shots[0]!.approvedTakeId).toBe(takeId);
    const action = await call('PATCH', url, { action: 'Maya leaves' });
    expect(action.body.shots[0]!.approvedTakeId).toBeNull();
    expect(action.body.shots[0]!.takes).toHaveLength(1);
  });

  it('bad requests: 400 and 404', async () => {
    const { call } = setup();
    expect((await call('POST', '/api/scene', { text: 'too short' })).status).toBe(400);
    expect((await call('POST', '/api/shots/nope/generate')).status).toBe(404);
  });

  it('while a scene is being split, its text is in the state and a second one is refused', async () => {
    let answer: ((text: string) => void) | undefined;
    const { call } = setup(() => new Promise((resolve) => (answer = resolve)));
    const first = call('POST', '/api/scene', { text: SCENE });
    await vi.waitFor(() => expect(answer).toBeDefined());
    expect((await call('GET', '/api/state')).body.planning?.text).toBe(SCENE);
    expect((await call('POST', '/api/scene', { text: SCENE })).body.error.code).toBe('PLANNING_IN_PROGRESS');

    answer!(reply(4));
    expect((await first).body).toMatchObject({ planning: null, scene: { text: SCENE } });
  });

  it('a failed split clears the planning state', async () => {
    const { call } = setup(() => Promise.reject(new LlmError('overloaded')));
    await call('POST', '/api/scene', { text: SCENE });
    expect((await call('GET', '/api/state')).body.planning).toBeNull();
  });

  it('generate all starts only shots that were never generated', async () => {
    const shots = Array.from({ length: 9 }, () => ({ duration: 3, characters: ['maya'], action: 'x' }));
    const { call, calls } = setup(() => Promise.resolve(JSON.stringify({ shots })));
    await call('POST', '/api/scene', { text: SCENE });
    await call('POST', '/api/generate-all');
    const { body } = await call('POST', '/api/generate-all');
    expect(body.shots.map((s) => s.takes.length)).toEqual(Array(9).fill(1));
    expect(calls).toHaveLength(3);
  });

  it.each([
    ['empty action', { action: '   ' }],
    ['too short', { duration: 1 }],
    ['too long', { duration: 7 }],
    ['unknown character', { characters: ['waiter'] }],
    ['unknown speaker', { line: { speaker: 'waiter', text: 'Hi' } }],
  ])('edit with %s → 422 and nothing changes', async (_name, patch) => {
    const { call, store } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const before = JSON.stringify(store.data.shots);
    expect((await call('PATCH', `/api/shots/${body.shots[0]!.id}`, patch)).status).toBe(422);
    expect(JSON.stringify(store.data.shots)).toBe(before);
  });

  it('a blank line is stored as no line', async () => {
    const { call } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const patch = { line: { speaker: 'maya', text: '  ' } };
    expect((await call('PATCH', `/api/shots/${body.shots[0]!.id}`, patch)).body.shots[0]!.line).toBeNull();
  });

  it('a failed take cannot be approved, and the next one is added after it', async () => {
    const { call, calls } = setup();
    const { body } = await call('POST', '/api/scene', { text: SCENE });
    const url = `/api/shots/${body.shots[0]!.id}`;
    const takeId = (await call('POST', `${url}/generate`)).body.shots[0]!.takes[0]!.id;
    calls[0]!.fail(new GenerationError('timeout'));
    await flush();
    expect((await call('POST', `${url}/takes/${takeId}/approve`)).body.error.code).toBe('TAKE_NOT_READY');
    const { takes } = (await call('POST', `${url}/generate`)).body.shots[0]!;
    expect(takes.map((t) => t.status)).toEqual(['error', 'generating']);
  });

  it('too long a scene → 400', async () => {
    const { call } = setup();
    expect((await call('POST', '/api/scene', { text: 'x'.repeat(MAX_SCENE_LENGTH + 1) })).status).toBe(400);
  });

  it('every error has the same format, even outside the board logic', async () => {
    const { app, call, store } = setup();
    const broken = await app.inject({
      method: 'POST',
      url: '/api/scene',
      headers: { 'content-type': 'application/json' },
      payload: '{"text": ',
    });
    expect([broken.statusCode, broken.json()]).toEqual([400, { error: { code: 'BAD_REQUEST' } }]);
    expect(await call('GET', '/api/nope')).toEqual({ status: 404, body: { error: { code: 'NOT_FOUND' } } });

    app.log.error = () => {};
    store.save = () => Promise.reject(new Error('secret path C:/db.json'));
    const crash = await call('POST', '/api/generate-all');
    expect(crash).toEqual({ status: 500, body: { error: { code: 'INTERNAL' } } });
  });

  it('retry failed restarts only shots whose last take failed and that are not approved', async () => {
    const shots = Array.from({ length: 3 }, () => ({ duration: 3, characters: ['maya'], action: 'x' }));
    const { call, calls } = setup(() => Promise.resolve(JSON.stringify({ shots })));
    await call('POST', '/api/scene', { text: SCENE });
    await call('POST', '/api/generate-all');
    calls[0]!.fail(new GenerationError('timeout'));
    calls[1]!.succeed();
    calls[2]!.succeed();
    await flush();
    const { body } = await call('POST', '/api/retry-failed');
    expect(body.shots.map((s) => s.takes.map((t) => t.status))).toEqual([
      ['error', 'generating'],
      ['done'],
      ['done'],
    ]);
  });
});
