import { hasFailed, isActive, shotStatus } from '../../../shared/rules';
import type { Shot, Take } from '../../../shared/types';

export interface BoardStats {
  total: number;
  approved: number;
  generating: number;
  queued: number;
  failed: number;
  notStarted: number;
  toReview: Shot[];
}

export function boardStats(shots: Shot[]): BoardStats {
  const takes = shots.flatMap((s) => s.takes);
  return {
    total: shots.length,
    approved: shots.filter((s) => s.approvedTakeId).length,
    generating: takes.filter((t) => t.status === 'generating').length,
    queued: takes.filter((t) => t.status === 'queued').length,
    failed: shots.filter(hasFailed).length,
    notStarted: shots.filter((s) => s.takes.length === 0).length,
    toReview: shots.filter((s) => !s.approvedTakeId && shotStatus(s) === 'done'),
  };
}

export function queuePositions(shots: Shot[]): Map<string, number> {
  const queued = shots
    .flatMap((s) => s.takes)
    .filter((t) => t.status === 'queued')
    .sort((a, b) => a.seq - b.seq);
  return new Map(queued.map((t, i) => [t.id, i + 1]));
}

export type TakeSelection = string | null;
export const LATEST = 'latest';

export function previewTake(shot: Shot, selection: TakeSelection): Take | undefined {
  const byId = (id: string | null) => shot.takes.find((t) => t.id === id);
  const latest = shot.takes.findLast((t) => t.status !== 'error') ?? shot.takes.at(-1);
  if (selection === LATEST) return latest;
  return byId(selection) ?? byId(shot.approvedTakeId) ?? latest;
}

export const isRetrying = (shot: Shot): boolean => {
  const [previous, latest] = shot.takes.slice(-2);
  return previous?.status === 'error' && latest !== undefined && isActive(latest);
};

export type NextStep = 'retry' | 'editOrRetry' | 'retryOrApprove' | 'nothing';

export function nextStepAfterFailure(shot: Shot): NextStep {
  if (shot.approvedTakeId) return 'nothing';
  if (shot.takes.some((t) => t.status === 'done')) return 'retryOrApprove';
  return shot.takes.at(-1)?.errorCode === 'content_filter' ? 'editOrRetry' : 'retry';
}
