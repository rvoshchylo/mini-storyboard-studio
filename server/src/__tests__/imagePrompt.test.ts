import { describe, expect, it } from 'vitest';
import { buildImagePrompt } from '../domain/imagePrompt';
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

  it('the demo scene passes the same rules and carries the outfit change', async () => {
    const raw = await new MockLlmClient(false, 0).complete([{ role: 'user', content: '' }]);
    const result = parseLlmShots(raw, ['maya', 'claire']);
    expect(result.ok && result.shots.at(-1)?.outfits?.maya).toMatch(/jacket/);
  });
});
