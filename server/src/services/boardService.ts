import { randomUUID } from 'node:crypto';
import { buildImagePrompt } from '../../../shared/imagePrompt';
import { checkShot, hasFailed, withSpeaker } from '../../../shared/rules';
import type { BoardMeta, BoardState, Character, Scene, Shot, ShotPatch } from '../../../shared/types';
import { findShot, hasActiveTake } from '../domain/board';
import { BoardError } from '../domain/errors';
import type { GenerationService } from './generationService';
import type { LlmClient } from './llm/types';
import type { BoardStore } from './ports';
import { planShots } from './shotPlanner';

export interface BoardServiceDeps {
  store: BoardStore;
  characters: Character[];
  llm: LlmClient;
  generation: GenerationService;
  meta: BoardMeta;
}

export class BoardService {
  private planning: Scene | null = null;

  constructor(private readonly deps: BoardServiceDeps) {}

  state(): BoardState {
    const { store, characters, meta } = this.deps;
    return {
      scene: store.data.scene,
      shots: store.data.shots,
      characters,
      meta,
      planning: this.planning,
    };
  }

  async createScene(text: string): Promise<BoardState> {
    if (this.planning) throw new BoardError('PLANNING_IN_PROGRESS');
    const scene = { text, createdAt: new Date().toISOString() };
    this.planning = scene;
    try {
      const { store, characters, llm } = this.deps;
      const plan = await planShots(text, characters, llm);
      if (!plan.ok) {
        throw new BoardError('LLM_INVALID', { issues: plan.issues, attempts: plan.attempts });
      }
      store.data.scene = scene;
      store.data.shots = plan.shots.map((draft) => ({
        ...draft,
        id: randomUUID(),
        takes: [],
        approvedTakeId: null,
      }));
      this.planning = null;
      return await this.commit();
    } finally {
      this.planning = null;
    }
  }

  async editShot(shotId: string, patch: ShotPatch): Promise<BoardState> {
    const shot = this.idleShot(shotId);
    const line = patch.line === undefined ? shot.line : patch.line;
    const next = {
      duration: patch.duration ?? shot.duration,
      action: (patch.action ?? shot.action).trim(),
      line: line?.text.trim() ? { speaker: line.speaker, text: line.text.trim() } : null,
      characters: [...new Set(patch.characters ?? shot.characters)],
    };
    next.characters = withSpeaker(next.characters, next.line);

    const issues = checkShot(
      next,
      this.deps.characters.map((c) => c.id),
      shot.n,
    );
    if (issues.length) {
      throw new BoardError('SHOT_INVALID', { issues });
    }
    const promptBefore = buildImagePrompt(shot, this.deps.characters);
    Object.assign(shot, next);
    if (buildImagePrompt(shot, this.deps.characters) !== promptBefore) shot.approvedTakeId = null;
    return this.commit();
  }

  async generate(shotId: string): Promise<BoardState> {
    this.deps.generation.enqueue(this.idleShot(shotId));
    return this.commit();
  }

  async generateAllNew(): Promise<BoardState> {
    return this.generateWhere((shot) => shot.takes.length === 0);
  }

  async retryFailed(): Promise<BoardState> {
    return this.generateWhere(hasFailed);
  }

  async approve(shotId: string, takeId: string): Promise<BoardState> {
    const shot = this.shot(shotId);
    const take = shot.takes.find((t) => t.id === takeId);
    if (!take) throw new BoardError('NOT_FOUND');
    if (take.status !== 'done') throw new BoardError('TAKE_NOT_READY');
    shot.approvedTakeId = take.id;
    return this.commit();
  }

  async unapprove(shotId: string): Promise<BoardState> {
    this.shot(shotId).approvedTakeId = null;
    return this.commit();
  }

  private generateWhere(matches: (shot: Shot) => boolean): Promise<BoardState> {
    this.deps.store.data.shots.filter(matches).forEach((shot) => this.deps.generation.enqueue(shot));
    return this.commit();
  }

  private shot(id: string): Shot {
    const shot = findShot(this.deps.store.data, id);
    if (!shot) throw new BoardError('NOT_FOUND');
    return shot;
  }

  private idleShot(id: string): Shot {
    const shot = this.shot(id);
    if (hasActiveTake(shot)) {
      throw new BoardError('SHOT_BUSY');
    }
    return shot;
  }

  private async commit(): Promise<BoardState> {
    await this.deps.store.save();
    return this.state();
  }
}
