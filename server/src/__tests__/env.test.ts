import { describe, expect, it } from 'vitest';
import { parseEnv } from '../env';

describe('parseEnv', () => {
  it('empty values mean defaults', () => {
    expect(parseEnv({ PORT: '', GEMINI_API_KEY: '', DATA_FILE: '' })).toMatchObject({
      PORT: 3001,
      GEMINI_API_KEY: undefined,
      MAX_CONCURRENT: 3,
      DATA_FILE: './data/db.json',
    });
  });

  it.each([
    [{ NODE_ENV: 'prod' }, /NODE_ENV/],
    [{ MAX_CONCURRENT: '0' }, /MAX_CONCURRENT/],
    [{ FAKE_GEN_FAIL_RATE: '20' }, /FAKE_GEN_FAIL_RATE/],
    [{ FAKE_GEN_MIN_S: '30' }, /FAKE_GEN_MIN_S/],
    [{ LLM_PROVIDER: 'gemini' }, /GEMINI_API_KEY/],
    [{ GROQ_API_KEY: 'key' }, /GROQ_API_KEY/],
  ])('%o stops the start and names the variable', (env, message) => {
    expect(() => parseEnv(env)).toThrow(message);
  });
});
