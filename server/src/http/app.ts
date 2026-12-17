import Fastify, { type FastifyInstance } from 'fastify';
import { z } from 'zod';
import { MAX_SCENE_LENGTH, MIN_SCENE_LENGTH } from '../../../shared/rules';
import type { BoardService } from '../services/boardService';
import { registerExceptionFilter } from './exceptionFilter';

const sceneBody = z.object({ text: z.string().trim().min(MIN_SCENE_LENGTH).max(MAX_SCENE_LENGTH) });
const shotPatch = z.object({
  duration: z.number().optional(),
  characters: z.array(z.string()).optional(),
  action: z.string().optional(),
  line: z.object({ speaker: z.string(), text: z.string() }).nullable().optional(),
});

type ShotParams = { Params: { id: string } };
type TakeParams = { Params: { id: string; takeId: string } };

export function buildApp(board: BoardService): FastifyInstance {
  const app = Fastify({ logger: { level: 'warn' } });

  registerExceptionFilter(app);

  app.get('/api/state', () => board.state());
  app.post('/api/scene', (req) => board.createScene(sceneBody.parse(req.body).text));
  app.post('/api/generate-all', () => board.generateAllNew());
  app.post('/api/retry-failed', () => board.retryFailed());
  app.patch<ShotParams>('/api/shots/:id', (req) => board.editShot(req.params.id, shotPatch.parse(req.body)));
  app.post<ShotParams>('/api/shots/:id/generate', (req) => board.generate(req.params.id));
  app.delete<ShotParams>('/api/shots/:id/approval', (req) => board.unapprove(req.params.id));
  app.post<TakeParams>('/api/shots/:id/takes/:takeId/approve', (req) =>
    board.approve(req.params.id, req.params.takeId),
  );

  return app;
}
