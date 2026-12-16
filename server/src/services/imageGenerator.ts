import type { GenerationErrorCode } from '../../../shared/types';
import { GenerationError, type ImageGenerator } from './ports';

export interface FakeGeneratorOptions {
  minMs: number;
  maxMs: number;
  failRate: number;
  rng?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const FAKE_ERRORS: GenerationErrorCode[] = ['overloaded', 'content_filter', 'timeout'];

export function createFakeGenerator(opts: FakeGeneratorOptions): ImageGenerator {
  const rng = opts.rng ?? Math.random;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  return {
    async generate({ seed }) {
      await sleep(opts.minMs + rng() * (opts.maxMs - opts.minMs));
      if (rng() < opts.failRate) {
        throw new GenerationError(FAKE_ERRORS[Math.floor(rng() * FAKE_ERRORS.length)] ?? 'unknown');
      }
      return { imageUrl: `https://picsum.photos/seed/${encodeURIComponent(seed)}/360/640` };
    },
  };
}
