import { describe, expect, it } from 'vitest';
import { parseLlmShots } from '../domain/validation';

const ids = ['maya', 'claire'];
const shot = (over: object = {}) => ({
  n: 1,
  duration: 4,
  characters: ['claire'],
  setting: '',
  camera: '',
  action: 'Claire sits down',
  line: null,
  ...over,
});
const wrap = (...shots: object[]) => JSON.stringify({ shots });

describe('parseLlmShots', () => {
  it('accepts valid shots and numbers them itself', () => {
    const r = parseLlmShots(wrap(shot({ n: 7 }), shot({ n: 7 })), ids);
    expect(r.ok && r.shots.map((s) => s.n)).toEqual([1, 2]);
  });

  it('accepts shots without n', () => {
    expect(parseLlmShots(wrap(shot({ n: undefined })), ids).ok).toBe(true);
  });

  it('strips a ```json fence', () => {
    expect(parseLlmShots('```json\n' + wrap(shot()) + '\n```', ids).ok).toBe(true);
  });

  it('rejects non-JSON', () => {
    const r = parseLlmShots('Sure! Here are your shots', ids);
    expect(r.ok).toBe(false);
  });

  it('rejects a wrong shape', () => {
    expect(parseLlmShots(JSON.stringify({ shots: [{ n: 1 }] }), ids).ok).toBe(false);
  });

  it('rejects durations outside 2–6', () => {
    for (const duration of [1, 7]) {
      const r = parseLlmShots(wrap(shot({ duration })), ids);
      expect(r.ok).toBe(false);
    }
    expect(parseLlmShots(wrap(shot({ duration: 2 })), ids).ok).toBe(true);
    expect(parseLlmShots(wrap(shot({ duration: 6 })), ids).ok).toBe(true);
  });

  it('rejects an unknown character', () => {
    const r = parseLlmShots(wrap(shot({ characters: ['waiter'] })), ids);
    expect(!r.ok && r.issues[0]).toMatchObject({ code: 'unknown_characters', ids: 'waiter' });
  });

  it('line limit: words ≤ duration × 2.5', () => {
    const words = (n: number) => Array.from({ length: n }, () => 'w').join(' ');
    const line = (n: number) => ({ speaker: 'claire', text: words(n) });
    expect(parseLlmShots(wrap(shot({ duration: 4, line: line(10) })), ids).ok).toBe(true);
    expect(parseLlmShots(wrap(shot({ duration: 4, line: line(11) })), ids).ok).toBe(false);
    expect(parseLlmShots(wrap(shot({ duration: 3, line: line(7) })), ids).ok).toBe(true); // 7 ≤ 7.5
    expect(parseLlmShots(wrap(shot({ duration: 3, line: line(8) })), ids).ok).toBe(false);
  });

  it('the speaker must be one of the characters of the shot', () => {
    const r = parseLlmShots(
      wrap(shot({ characters: ['maya'], line: { speaker: 'claire', text: 'Hi' } })),
      ids,
    );
    expect(r.ok).toBe(false);
  });

  it('collects the issues of all shots at once', () => {
    const r = parseLlmShots(wrap(shot({ duration: 9 }), shot({ characters: ['bob'] })), ids);
    expect(!r.ok && r.issues).toHaveLength(2);
  });

  it('drops repeated characters', () => {
    const r = parseLlmShots(wrap(shot({ characters: ['maya', 'maya'] })), ids);
    expect(r.ok && r.shots[0]!.characters).toEqual(['maya']);
  });

  it.each([
    ['no shots', [], 'no_shots'],
    ['41 shots', Array.from({ length: 41 }, () => shot()), 'too_many_shots'],
    ['duration as text', [shot({ duration: '4' })], 'bad_shape'],
    ['empty action', [shot({ action: ' ' })], 'empty_action'],
  ])('rejects %s', (_name, shots, code) => {
    const r = parseLlmShots(wrap(...shots), ids);
    expect(!r.ok && r.issues[0]!.code).toBe(code);
  });
});
