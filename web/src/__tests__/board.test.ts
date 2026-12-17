import { describe, expect, it } from 'vitest';
import type { Shot, Take, TakeStatus } from '../../../shared/types';
import {
  boardStats,
  isRetrying,
  LATEST,
  nextStepAfterFailure,
  previewTake,
  queuePositions,
} from '../lib/board';

const take = (id: string, status: TakeStatus, seq = 0): Take => ({
  id,
  status,
  seq,
  prompt: '',
  createdAt: '',
});
const shot = (takes: Take[], approvedTakeId: string | null = null): Shot => ({
  id: 's',
  n: 1,
  duration: 3,
  characters: [],
  setting: '',
  camera: '',
  action: '',
  line: null,
  takes,
  approvedTakeId,
});

describe('boardStats', () => {
  it('counts progress; an approved shot whose last take failed is not an error', () => {
    const ready = shot([take('e', 'done')]);
    const stats = boardStats([
      ready,
      shot([]),
      shot([take('a', 'done'), take('b', 'error')], 'a'),
      shot([take('c', 'error')]),
      shot([take('d', 'queued')]),
    ]);
    expect(stats).toEqual({
      total: 5,
      approved: 1,
      generating: 0,
      queued: 1,
      failed: 1,
      notStarted: 1,
      toReview: [ready],
    });
  });
});

describe('queuePositions', () => {
  it('numbers the queue by seq, not by shot order', () => {
    const map = queuePositions([shot([take('late', 'queued', 9)]), shot([take('next', 'queued', 4)])]);
    expect([map.get('next'), map.get('late')]).toEqual([1, 2]);
  });
});

describe('previewTake', () => {
  const s = shot([take('ok', 'done'), take('bad', 'error')]);
  it('a failed take does not hide an earlier good one', () => expect(previewTake(s, null)?.id).toBe('ok'));
  it('the user choice wins', () => expect(previewTake(s, 'bad')?.id).toBe('bad'));
  it('shows the approved take even if a newer one exists; after a new run, the new one', () => {
    const approved = shot([take('a', 'done'), take('b', 'done')], 'a');
    expect(previewTake(approved, null)?.id).toBe('a');
    expect(previewTake(approved, LATEST)?.id).toBe('b');
  });
  it('no takes → nothing', () => expect(previewTake(shot([]), null)).toBeUndefined());
});

describe('isRetrying', () => {
  const bad = take('bad', 'error');
  it.each([
    ['failed and started again', shot([bad, take('b', 'queued')]), true],
    ['failed and not started again', shot([bad]), false],
    ['the first take is running', shot([take('a', 'generating')]), false],
    ['a new take after a good one', shot([take('a', 'done'), take('b', 'generating')]), false],
  ])('%s', (_name, value, expected) => expect(isRetrying(value)).toBe(expected));
});

describe('nextStepAfterFailure', () => {
  const bad = take('bad', 'error');
  it.each([
    ['only failures → retry', shot([bad]), 'retry'],
    ['content filter → edit', shot([{ ...bad, errorCode: 'content_filter' }]), 'editOrRetry'],
    ['a good take exists → it can be approved', shot([take('ok', 'done'), bad]), 'retryOrApprove'],
    ['already approved → nothing to do', shot([take('ok', 'done'), bad], 'ok'), 'nothing'],
  ])('%s', (_name, value, expected) => expect(nextStepAfterFailure(value)).toBe(expected));
});
