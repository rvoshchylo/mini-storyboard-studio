import type { Character, Issue } from '../../../shared/types';
import { buildFixPrompt, buildPlanPrompt } from '../domain/prompts';
import { parseLlmShots, type ShotDraft } from '../domain/validation';
import type { LlmClient, LlmMessage } from './llm/types';

export const MAX_FIX_ATTEMPTS = 2;

export type PlanResult =
  { ok: true; shots: ShotDraft[]; attempts: number } | { ok: false; issues: Issue[]; attempts: number };

export async function planShots(
  sceneText: string,
  characters: Character[],
  llm: LlmClient,
): Promise<PlanResult> {
  const knownIds = characters.map((c) => c.id);
  const messages: LlmMessage[] = [{ role: 'user', content: buildPlanPrompt(sceneText, characters) }];
  let issues: Issue[] = [];

  for (let attempt = 1; attempt <= 1 + MAX_FIX_ATTEMPTS; attempt++) {
    const raw = await llm.complete(messages);
    const result = parseLlmShots(raw, knownIds);
    if (result.ok) return { ok: true, shots: result.shots, attempts: attempt };

    issues = result.issues;
    messages.push({ role: 'assistant', content: raw }, { role: 'user', content: buildFixPrompt(issues) });
  }
  return { ok: false, issues, attempts: 1 + MAX_FIX_ATTEMPTS };
}
