import type { Character, Shot, Take } from '../../../shared/types';
import { emptyBoard } from '../domain/board';
import type { BoardStore, ImageGenerator } from '../services/ports';

export const characters: Character[] = [
  { id: 'maya', name: 'Maya', look: 'dark hair', outfit: 'red dress' },
  { id: 'claire', name: 'Claire', look: 'blonde', outfit: 'grey suit' },
];

export const memoryStore = (shots: Shot[] = []): BoardStore => ({
  data: { ...emptyBoard(), shots },
  save: () => Promise.resolve(),
});

export const makeShot = (n: number, takes: Take[] = []): Shot => ({
  id: `shot-${n}`,
  n,
  duration: 4,
  characters: ['maya'],
  setting: '',
  camera: '',
  action: 'Maya waits',
  line: null,
  takes,
  approvedTakeId: null,
});

export function manualGenerator() {
  const calls: { seed: string; succeed: () => void; fail: (e: Error) => void }[] = [];
  const generator: ImageGenerator = {
    generate: ({ seed }) =>
      new Promise((resolve, reject) => {
        calls.push({ seed, succeed: () => resolve({ imageUrl: `img://${seed}` }), fail: reject });
      }),
  };
  return { generator, calls };
}

export const flush = () => new Promise<void>((r) => setImmediate(r));
