import { describe, expect, it } from 'vitest';
import type { Character } from '../../../shared/types';
import { NOT_A_SCENE_REPLY } from '../domain/prompts';
import type { LlmClient, LlmMessage } from '../services/llm/types';
import { planShots } from '../services/shotPlanner';

const characters: Character[] = [
  { id: 'maya', name: 'Maya', look: '', outfit: '' },
  { id: 'claire', name: 'Claire', look: '', outfit: '' },
];
const good = JSON.stringify({
  shots: [{ n: 1, duration: 3, characters: ['maya'], action: 'Maya waits', line: null }],
});
const bad = JSON.stringify({ shots: [{ n: 1, duration: 9, characters: ['maya'], action: 'x', line: null }] });

function scripted(replies: string[]) {
  const calls: LlmMessage[][] = [];
  const llm: LlmClient = {
    complete(messages) {
      calls.push([...messages]);
      return Promise.resolve(replies[calls.length - 1] ?? replies.at(-1)!);
    },
  };
  return { llm, calls };
}

describe('planShots', () => {
  it('valid at first: one LLM call', async () => {
    const { llm, calls } = scripted([good]);
    const r = await planShots('scene', characters, llm);
    expect(r).toMatchObject({ ok: true, attempts: 1 });
    expect(calls).toHaveLength(1);
  });

  it('invalid → issues go back to the LLM → valid on the second call', async () => {
    const { llm, calls } = scripted([bad, good]);
    const r = await planShots('scene', characters, llm);
    expect(r).toMatchObject({ ok: true, attempts: 2 });
    const fixRequest = calls[1]!;
    expect(fixRequest.map((m) => m.role)).toEqual(['user', 'assistant', 'user']);
    expect(fixRequest[2]!.content).toMatch(/duration 9 is outside/);
  });

  it('not a scene → stops at once, without corrections', async () => {
    const { llm, calls } = scripted([JSON.stringify(NOT_A_SCENE_REPLY)]);
    await expect(planShots('asdfgh', characters, llm)).rejects.toMatchObject({ code: 'NOT_A_SCENE' });
    expect(calls).toHaveLength(1);
  });

  it('at most 2 corrections (3 calls), then returns the issues', async () => {
    const { llm, calls } = scripted([bad]);
    const r = await planShots('scene', characters, llm);
    expect(calls).toHaveLength(3);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues[0]).toMatchObject({ code: 'duration', duration: 9 });
  });
});
