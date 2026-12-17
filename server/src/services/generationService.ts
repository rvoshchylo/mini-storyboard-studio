import { randomUUID } from 'node:crypto';
import { buildImagePrompt } from '../../../shared/imagePrompt';
import { isActive } from '../../../shared/rules';
import type { Character, GenerationErrorCode, Shot, Take } from '../../../shared/types';
import { findTake } from '../domain/board';
import type { Limiter } from './limiter';
import { GenerationError, type BoardStore, type ImageGenerator } from './ports';

type GenerationOutcome = { imageUrl: string } | { errorCode: GenerationErrorCode };

export class GenerationService {
  constructor(
    private readonly store: BoardStore,
    private readonly generator: ImageGenerator,
    private readonly limiter: Limiter,
    private readonly characters: Character[],
  ) {}

  enqueue(shot: Shot): void {
    const take: Take = {
      id: randomUUID(),
      status: 'queued',
      seq: ++this.store.data.seq,
      prompt: buildImagePrompt(shot, this.characters),
      createdAt: new Date().toISOString(),
    };
    shot.takes.push(take);
    this.schedule(take.id);
  }

  async resumeInterrupted(): Promise<number> {
    const interrupted = this.store.data.shots
      .flatMap((s) => s.takes)
      .filter(isActive)
      .sort((a, b) => a.seq - b.seq);
    for (const take of interrupted) {
      take.status = 'queued';
      delete take.startedAt;
      this.schedule(take.id);
    }
    if (interrupted.length) await this.store.save();
    return interrupted.length;
  }

  private schedule(takeId: string): void {
    this.limiter
      .run(() => this.execute(takeId))
      .catch((e: unknown) => console.error('[generation] unexpected error:', e));
  }

  private async execute(takeId: string): Promise<void> {
    const take = findTake(this.store.data, takeId);
    if (!take) return;

    take.status = 'generating';
    take.startedAt = new Date().toISOString();
    await this.store.save();

    const outcome = await this.tryGenerate(take);

    // The scene may have been replaced while the frame was generating.
    if (!findTake(this.store.data, takeId)) return;
    take.finishedAt = new Date().toISOString();
    if ('imageUrl' in outcome) {
      take.status = 'done';
      take.imageUrl = outcome.imageUrl;
    } else {
      take.status = 'error';
      take.errorCode = outcome.errorCode;
    }
    await this.store.save();
  }

  private async tryGenerate(take: Take): Promise<GenerationOutcome> {
    try {
      return await this.generator.generate({ seed: take.id, prompt: take.prompt });
    } catch (e) {
      if (e instanceof GenerationError) return { errorCode: e.code };
      console.error('[generation] generator threw an unexpected error:', e);
      return { errorCode: 'unknown' };
    }
  }
}
