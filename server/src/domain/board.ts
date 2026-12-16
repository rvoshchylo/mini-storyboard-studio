import { isActive } from '../../../shared/rules';
import type { Scene, Shot, Take } from '../../../shared/types';

export interface BoardData {
  scene: Scene | null;
  shots: Shot[];
  seq: number;
}

export const emptyBoard = (): BoardData => ({ scene: null, shots: [], seq: 0 });

export const hasActiveTake = (shot: Shot): boolean => shot.takes.some(isActive);

export const findShot = (board: BoardData, id: string): Shot | undefined =>
  board.shots.find((s) => s.id === id);

export const findTake = (board: BoardData, takeId: string): Take | undefined =>
  board.shots.flatMap((s) => s.takes).find((t) => t.id === takeId);
