import type { Issue, Shot, ShotLine, ShotStatus, Take } from './types';

export const MIN_DURATION = 2;
export const MAX_DURATION = 6;
export const WORDS_PER_SECOND = 2.5;
export const MIN_SCENE_LENGTH = 20;
export const MAX_SCENE_LENGTH = 20_000;

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

export function maxWords(duration: number): number {
  return Math.floor(duration * WORDS_PER_SECOND);
}

export function lineFits(text: string, duration: number): boolean {
  return countWords(text) <= duration * WORDS_PER_SECOND;
}

export function withSpeaker(characters: string[], line: ShotLine | null): string[] {
  return line && !characters.includes(line.speaker) ? [...characters, line.speaker] : characters;
}

export interface ShotFields {
  duration: number;
  characters: string[];
  action: string;
  line: ShotLine | null;
}

export function checkShot(shot: ShotFields, knownIds: string[], n: number): Issue[] {
  const { duration, characters, action, line } = shot;
  const issues: Issue[] = [];

  if (!(duration >= MIN_DURATION && duration <= MAX_DURATION)) {
    issues.push({ code: 'duration', shot: n, duration, min: MIN_DURATION, max: MAX_DURATION });
  }
  const unknown = characters.filter((c) => !knownIds.includes(c));
  if (unknown.length) {
    issues.push({
      code: 'unknown_characters',
      shot: n,
      ids: unknown.join(', '),
      known: knownIds.join(', '),
    });
  }
  if (!action.trim()) issues.push({ code: 'empty_action', shot: n });

  if (line) {
    if (!knownIds.includes(line.speaker)) {
      issues.push({ code: 'unknown_speaker', shot: n, speaker: line.speaker });
    } else if (!characters.includes(line.speaker)) {
      issues.push({ code: 'speaker_not_in_shot', shot: n, speaker: line.speaker });
    }
    if (!lineFits(line.text, duration)) {
      issues.push({
        code: 'line_too_long',
        shot: n,
        count: countWords(line.text),
        duration,
        max: maxWords(duration),
      });
    }
  }
  return issues;
}

export const isActive = (take: Take): boolean => take.status === 'queued' || take.status === 'generating';

export function shotStatus(shot: Shot): ShotStatus {
  const status = shot.takes[shot.takes.length - 1]?.status;
  if (!status || status === 'queued') return 'waiting';
  return status === 'error' && shot.approvedTakeId ? 'done' : status;
}

export const hasFailed = (shot: Shot): boolean => shotStatus(shot) === 'error';
