import { expect, it } from 'vitest';
import { describeIssueForLlm } from '../domain/issueText';

const tooLong = (count: number, duration: number, max: number) =>
  describeIssueForLlm({ code: 'line_too_long', shot: 1, count, duration, max });

it('line fits a longer shot → suggests the duration', () => {
  expect(tooLong(13, 5, 12)).toContain('Set its duration to 6');
});

it('line does not fit even the longest shot → says how many words to move', () => {
  expect(tooLong(18, 6, 15)).toContain('last 3 words');
});
