import { describe, expect, it } from 'vitest';
import { buildImagePrompt, isStale } from '../../../shared/imagePrompt';
import type { Shot, Take } from '../../../shared/types';
import { parseLlmShots } from '../domain/validation';
import { MockLlmClient } from '../services/llm/mock';
import { characters, makeShot } from './helpers';

describe('buildImagePrompt', () => {
  it('the outfit of the shot overrides the default one', () => {
    expect(buildImagePrompt(makeShot(1), characters)).toContain('red dress');
    const later = buildImagePrompt({ ...makeShot(1), outfits: { maya: 'grey jacket' } }, characters);
    expect(later).toContain('grey jacket');
    expect(later).not.toContain('red dress');
  });

  it('a take is stale only while its picture differs from the shot', () => {
    const shot = makeShot(1);
    const take: Take = {
      id: 't',
      status: 'done',
      seq: 1,
      prompt: buildImagePrompt(shot, characters),
      createdAt: '',
    };
    const line = { speaker: 'maya', text: 'Hi.' };
    expect(isStale(take, { ...shot, line, duration: 2 } as Shot, characters)).toBe(false);
    expect(isStale(take, { ...shot, action: 'Maya leaves' }, characters)).toBe(true);
    expect(isStale(take, { ...shot, characters: ['maya', 'claire'] }, characters)).toBe(true);
    expect(isStale({ ...take, status: 'error', prompt: 'old' }, shot, characters)).toBe(false);
  });

  it('the demo scene passes the same rules and carries the outfit change', async () => {
    const raw = await new MockLlmClient(false, 0).complete([{ role: 'user', content: '' }]);
    const result = parseLlmShots(raw, ['maya', 'claire']);
    expect(result.ok && result.shots.at(-1)?.outfits?.maya).toMatch(/jacket/);
  });
});
