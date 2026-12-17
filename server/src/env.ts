import { z } from 'zod';

const orDefault = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === '' ? undefined : v), schema);

const envSchema = z
  .object({
    NODE_ENV: orDefault(z.enum(['development', 'test', 'production']).default('development')),
    PORT: orDefault(z.coerce.number().int().min(1).max(65535).default(3001)),
    HOST: orDefault(z.string().trim().default('127.0.0.1')),
    LLM_PROVIDER: orDefault(z.enum(['auto', 'gemini', 'mock']).default('auto')),
    GEMINI_API_KEY: orDefault(z.string().trim().optional()),
    GEMINI_MODEL: orDefault(z.string().trim().default('gemini-flash-lite-latest')),
    GEMINI_FALLBACK_MODELS: orDefault(
      z
        .string()
        .default('gemini-3.1-flash-lite,gemini-flash-latest')
        .transform((list) =>
          list
            .split(',')
            .map((m) => m.trim())
            .filter(Boolean),
        ),
    ),
    GROQ_API_KEY: orDefault(z.string().trim().optional()),
    GROQ_MODEL: orDefault(z.string().trim().default('openai/gpt-oss-120b')),
    MOCK_LLM_FLAKY: orDefault(z.enum(['true', 'false']).default('false')),
    MAX_CONCURRENT: orDefault(z.coerce.number().int().min(1).default(3)),
    FAKE_GEN_MIN_S: orDefault(z.coerce.number().min(0).default(5)),
    FAKE_GEN_MAX_S: orDefault(z.coerce.number().min(0).default(20)),
    FAKE_GEN_FAIL_RATE: orDefault(z.coerce.number().min(0).max(1).default(0.2)),
    DATA_FILE: orDefault(z.string().default('./data/db.json')),
  })
  .refine((e) => e.FAKE_GEN_MIN_S <= e.FAKE_GEN_MAX_S, {
    path: ['FAKE_GEN_MIN_S'],
    message: 'must not be greater than FAKE_GEN_MAX_S',
  })
  .refine((e) => e.LLM_PROVIDER !== 'gemini' || e.GEMINI_API_KEY, {
    path: ['GEMINI_API_KEY'],
    message: 'is required when LLM_PROVIDER=gemini',
  })
  .refine((e) => e.LLM_PROVIDER === 'mock' || !e.GROQ_API_KEY || e.GEMINI_API_KEY, {
    path: ['GROQ_API_KEY'],
    message: 'is only a spare key, set GEMINI_API_KEY too',
  });

export function parseEnv(env: Record<string, string | undefined>) {
  const result = envSchema.safeParse(env);
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid settings in .env:\n${details}`);
}
