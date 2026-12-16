import type { GenerationErrorCode } from '../../../shared/types';
import type { BoardData } from '../domain/board';

export interface BoardStore {
  readonly data: BoardData;
  save(): Promise<void>;
}

export interface ImageGenerator {
  generate(req: { seed: string; prompt: string }): Promise<{ imageUrl: string }>;
}

export class GenerationError extends Error {
  constructor(readonly code: GenerationErrorCode) {
    super(`Image generation failed: ${code}`);
  }
}
