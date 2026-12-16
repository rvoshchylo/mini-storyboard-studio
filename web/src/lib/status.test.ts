import { expect, it } from 'vitest';
import { shotStatus } from '../../../shared/rules';
import type { Shot, ShotStatus, TakeStatus } from '../../../shared/types';

const shot = (statuses: TakeStatus[], approvedTakeId: string | null = null) =>
  ({ approvedTakeId, takes: statuses.map((status, i) => ({ id: String(i), status })) }) as Shot;

it.each<[string, Shot, ShotStatus]>([
  ['never generated', shot([]), 'waiting'],
  ['in the queue', shot(['queued']), 'waiting'],
  ['generating', shot(['generating']), 'generating'],
  ['done', shot(['done']), 'done'],
  ['failed', shot(['error']), 'error'],
  ['a new take failed after a good one', shot(['done', 'error']), 'error'],
  ['a new take failed, but an older one is approved', shot(['done', 'error'], '0'), 'done'],
  ['approved and generating one more', shot(['done', 'generating'], '0'), 'generating'],
])('%s', (_name, value, expected) => {
  expect(shotStatus(value)).toBe(expected);
});
