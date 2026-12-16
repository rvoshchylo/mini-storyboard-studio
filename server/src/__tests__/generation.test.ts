import { describe, expect, it } from 'vitest';
import type { Take } from '../../../shared/types';
import { GenerationService } from '../services/generationService';
import { createFakeGenerator } from '../services/imageGenerator';
import { createLimiter } from '../services/limiter';
import { GenerationError } from '../services/ports';
import { characters, flush, makeShot, manualGenerator, memoryStore } from './helpers';

function setup(shots = Array.from({ length: 9 }, (_, i) => makeShot(i + 1))) {
  const store = memoryStore(shots);
  const { generator, calls } = manualGenerator();
  const service = new GenerationService(store, generator, createLimiter(3), characters);
  const statuses = () => store.data.shots.flatMap((s) => s.takes.map((t) => t.status));
  return { store, calls, service, statuses };
}

describe('GenerationService', () => {
  it('9 shots: 3 generate, 6 wait; a failed one frees its slot and does not affect the rest', async () => {
    const { store, calls, service, statuses } = setup();
    store.data.shots.forEach((s) => service.enqueue(s));
    await flush();
    expect(calls).toHaveLength(3);
    expect(statuses().filter((s) => s === 'queued')).toHaveLength(6);

    calls[0]!.fail(new GenerationError('timeout'));
    calls[1]!.succeed();
    await flush();
    expect(calls).toHaveLength(5);
    expect(statuses().slice(0, 6)).toEqual([
      'error',
      'done',
      'generating',
      'generating',
      'generating',
      'queued',
    ]);
    expect(store.data.shots[0]!.takes[0]!.errorCode).toBe('timeout');
  });

  it('after a restart unfinished takes run again in queue order, finished ones are left alone', async () => {
    const take = (id: string, status: Take['status'], seq: number): Take => ({
      id,
      status,
      seq,
      prompt: '',
      createdAt: '',
    });
    const { calls, service, statuses } = setup([
      makeShot(1, [take('second', 'queued', 2)]),
      makeShot(2, [take('first', 'generating', 1)]),
      makeShot(3, [take('finished', 'done', 0)]),
    ]);
    expect(await service.resumeInterrupted()).toBe(2);
    await flush();
    expect(calls.map((c) => c.seed)).toEqual(['first', 'second']);
    expect(statuses()).toEqual(['generating', 'generating', 'done']);
  });

  it('replaced scene: takes still queued for the old one never start', async () => {
    const { store, calls, service } = setup();
    store.data.shots.forEach((s) => service.enqueue(s));
    await flush();
    store.data.shots = [];
    calls.forEach((c) => c.succeed());
    await flush();
    expect(calls).toHaveLength(3);
  });
});

describe('createFakeGenerator', () => {
  const withRng = (value: number) => {
    const slept: number[] = [];
    const generator = createFakeGenerator({
      minMs: 5000,
      maxMs: 20000,
      failRate: 0.2,
      rng: () => value,
      sleep: (ms) => {
        slept.push(ms);
        return Promise.resolve();
      },
    });
    return { generator, slept };
  };

  it('below the fail rate it throws a coded error', async () => {
    const { generator } = withRng(0.1);
    await expect(generator.generate({ seed: 'x', prompt: '' })).rejects.toBeInstanceOf(GenerationError);
  });

  it('above the fail rate it waits 5–20 s and returns a placeholder', async () => {
    const { generator, slept } = withRng(0.5);
    const { imageUrl } = await generator.generate({ seed: 'x', prompt: '' });
    expect(imageUrl).toBe('https://picsum.photos/seed/x/360/640');
    expect(slept).toEqual([12500]);
  });
});
