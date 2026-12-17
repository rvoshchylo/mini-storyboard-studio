import { afterEach, expect, it, vi } from 'vitest';
import { api } from '../api';

const respond = (res: Response) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue(res));
afterEach(() => vi.unstubAllGlobals());

it('server is down (empty 502 from the proxy) → NETWORK', async () => {
  respond(new Response('', { status: 502 }));
  await expect(api.generate('x')).rejects.toMatchObject({ code: 'NETWORK' });
});

it('an error of our server arrives with its details', async () => {
  respond(Response.json({ error: { code: 'LLM_UNAVAILABLE', reason: 'rate_limit' } }, { status: 502 }));
  await expect(api.createScene('x')).rejects.toMatchObject({
    code: 'LLM_UNAVAILABLE',
    details: { reason: 'rate_limit' },
  });
});
