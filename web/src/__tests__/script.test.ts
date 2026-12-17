import { expect, it } from 'vitest';
import { SAMPLE_SCENE } from '../lib/sampleScene';
import { isInScript } from '../lib/script';

it.each([
  ['a piece of a speech across line breaks', 'I wanted to tell you myself, before the board meeting,', true],
  ['other punctuation, case and apostrophe', 'you weren’t supposed to find out like this', true],
  ['a shortened speech', 'I know how it looks and what you think of me.', false],
  ['a cut word', 'Then tell me. No', false],
])('%s', (_name, line, expected) => {
  expect(isInScript(line, SAMPLE_SCENE)).toBe(expected);
});

it('ignores remarks in parentheses and works with Cyrillic', () => {
  expect(isInScript('Wait for me.', 'MAYA: Wait (quietly) for me.')).toBe(true);
  expect(isInScript('Ти не спала?', 'КЛЕР: Ти не спала?')).toBe(true);
});
