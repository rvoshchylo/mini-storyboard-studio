import { describe, expect, it } from 'vitest';
import { createLimiter } from '../services/limiter';

describe('createLimiter', () => {
  it('never runs more than 3 tasks at once, and failures do not affect the rest', async () => {
    const limiter = createLimiter(3);
    let running = 0;
    let peak = 0;
    const results: string[] = [];

    const job = (i: number) =>
      limiter.run(async () => {
        running++;
        peak = Math.max(peak, running);
        await new Promise((r) => setTimeout(r, 10));
        running--;
        if (i % 4 === 0) throw new Error(`fail ${i}`);
        return `ok ${i}`;
      });

    const settled = await Promise.allSettled(Array.from({ length: 9 }, (_, i) => job(i)));
    settled.forEach((s) => s.status === 'fulfilled' && results.push(s.value));

    expect(peak).toBe(3);
    expect(settled.filter((s) => s.status === 'rejected')).toHaveLength(3); // 0, 4, 8
    expect(results).toHaveLength(6);
  });
});
