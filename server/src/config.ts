import { config as loadEnv } from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from './env';

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnv({ path: path.resolve(serverDir, '..', '.env') });

const env = parseEnv(process.env);

export const config = {
  port: env.PORT,
  host: env.HOST,
  /** In development Vite serves the frontend. */
  webDir: env.NODE_ENV === 'production' ? path.resolve(serverDir, '..', 'web', 'dist') : null,
  gemini:
    env.LLM_PROVIDER !== 'mock' && env.GEMINI_API_KEY
      ? { apiKey: env.GEMINI_API_KEY, models: [env.GEMINI_MODEL, ...env.GEMINI_FALLBACK_MODELS] }
      : null,
  groq: env.GROQ_API_KEY ? { apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL } : null,
  mockLlmFlaky: env.MOCK_LLM_FLAKY === 'true',
  maxConcurrent: env.MAX_CONCURRENT,
  generationSeconds: { min: env.FAKE_GEN_MIN_S, max: env.FAKE_GEN_MAX_S },
  generationFailRate: env.FAKE_GEN_FAIL_RATE,
  dataFile: path.resolve(serverDir, env.DATA_FILE),
  charactersFile: path.resolve(serverDir, 'data', 'characters.json'),
};
