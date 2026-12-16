import { z } from 'zod';
import { checkShot } from '../../../shared/rules';
import type { Issue, Shot } from '../../../shared/types';
import { BoardError } from './errors';
import { NOT_A_SCENE_REPLY } from './prompts';

export type ShotDraft = Omit<Shot, 'id' | 'takes' | 'approvedTakeId'>;

const rawShotSchema = z.object({
  duration: z.number(),
  characters: z.array(z.string()),
  outfits: z.record(z.string(), z.string()).nullish(),
  setting: z.string().optional().default(''),
  camera: z.string().optional().default(''),
  action: z.string(),
  line: z.object({ speaker: z.string(), text: z.string() }).nullable().optional(),
});

const notASceneSchema = z.object({ error: z.literal(NOT_A_SCENE_REPLY.error) });

const MAX_SHOTS = 40;

export type ParseResult = { ok: true; shots: ShotDraft[] } | { ok: false; issues: Issue[] };

const fail = (issue: Issue): ParseResult => ({ ok: false, issues: [issue] });

function stripFences(raw: string): string {
  const t = raw.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return m?.[1] ?? t;
}

export function parseLlmShots(raw: string, knownIds: string[]): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(stripFences(raw));
  } catch {
    return fail({ code: 'bad_json' });
  }

  if (notASceneSchema.safeParse(json).success) throw new BoardError('NOT_A_SCENE');

  const wrapped = Array.isArray(json) ? { shots: json } : json;
  const parsed = z.object({ shots: z.array(rawShotSchema) }).safeParse(wrapped);
  if (!parsed.success) {
    const details = parsed.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    return fail({ code: 'bad_shape', details });
  }

  const rawShots = parsed.data.shots;
  if (rawShots.length === 0) return fail({ code: 'no_shots' });
  if (rawShots.length > MAX_SHOTS) {
    return fail({ code: 'too_many_shots', count: rawShots.length, max: MAX_SHOTS });
  }

  const shots: ShotDraft[] = rawShots.map((s, i) => ({
    n: i + 1,
    duration: s.duration,
    characters: [...new Set(s.characters)],
    outfits: s.outfits ?? {},
    setting: s.setting,
    camera: s.camera,
    action: s.action.trim(),
    line: s.line && s.line.text.trim() ? { speaker: s.line.speaker, text: s.line.text.trim() } : null,
  }));

  const issues = shots.flatMap((s) => checkShot(s, knownIds, s.n));
  return issues.length ? { ok: false, issues } : { ok: true, shots };
}
