import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import type { Character } from '../../shared/types';
import { buildApp } from './http/app';
import { config } from './config';
import { JsonStore } from './infra/store';
import { BoardService } from './services/boardService';
import { GenerationService } from './services/generationService';
import { createFakeGenerator } from './services/imageGenerator';
import { createLimiter } from './services/limiter';
import { FallbackLlmClient } from './services/llm/fallback';
import { GeminiClient } from './services/llm/gemini';
import { GroqClient } from './services/llm/groq';
import { MockLlmClient } from './services/llm/mock';

const characters = JSON.parse(fs.readFileSync(config.charactersFile, 'utf8')) as Character[];
const store = await JsonStore.open(config.dataFile);

const { gemini, groq } = config;
const llm = gemini
  ? new FallbackLlmClient([
      ...gemini.models.map((model) => new GeminiClient(gemini.apiKey, model)),
      ...(groq ? [new GroqClient(groq.apiKey, groq.model)] : []),
    ])
  : new MockLlmClient(config.mockLlmFlaky);

const modelNames = gemini ? [...gemini.models, ...(groq ? [groq.model] : [])].join(' → ') : null;

const generation = new GenerationService(
  store,
  createFakeGenerator({
    minMs: config.generationSeconds.min * 1000,
    maxMs: config.generationSeconds.max * 1000,
    failRate: config.generationFailRate,
  }),
  createLimiter(config.maxConcurrent),
  characters,
);
const resumed = await generation.resumeInterrupted();

const app = buildApp(
  new BoardService({
    store,
    characters,
    llm,
    generation,
    meta: {
      llmProvider: gemini ? 'gemini' : 'mock',
      maxConcurrent: config.maxConcurrent,
      generationSeconds: config.generationSeconds,
    },
  }),
);

if (process.env.NODE_ENV === 'production') await app.register(fastifyStatic, { root: config.webDir });

await app.listen({ port: config.port, host: config.host });
console.log(
  `[server] http://${config.host}:${config.port} · LLM: ${modelNames ?? 'mock (demo, no key)'}` +
    (resumed ? ` · resumed takes: ${resumed}` : ''),
);
