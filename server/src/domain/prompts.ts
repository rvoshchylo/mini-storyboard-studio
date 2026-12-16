import { MAX_DURATION, maxWords, MIN_DURATION, WORDS_PER_SECOND } from '../../../shared/rules';
import type { Character, Issue } from '../../../shared/types';
import { describeIssueForLlm } from './issueText';

const SAFE_LINE_WORDS = 10;

export const NOT_A_SCENE_REPLY = { error: 'not_a_scene' };

export function buildPlanPrompt(sceneText: string, characters: Character[]): string {
  const roster = characters
    .map((c) => `- id "${c.id}": ${c.name}; ${c.look}; wearing ${c.outfit}`)
    .join('\n');
  const ids = characters.map((c) => `"${c.id}"`).join(', ');

  const wordLimits = Array.from({ length: MAX_DURATION - MIN_DURATION + 1 }, (_, i) => MIN_DURATION + i)
    .map((sec) => `${sec}s: ${maxWords(sec)}`)
    .join(', ');

  return `You are a storyboard artist. Split the screenplay scene below into short video shots.

Known characters:
${roster}

Hard rules (a program will verify them):
1. Every shot lasts ${MIN_DURATION}-${MAX_DURATION} seconds ("duration", a number).
2. "characters" may contain only these ids: ${ids}. Extras (waiter, crowd) are NOT characters: mention them only in "action".
3. A spoken line must fit the shot: number of words <= duration x ${WORDS_PER_SECOND} (${wordLimits}). The script is final: never shorten, rephrase or skip spoken words. Cut a long speech into consecutive pieces of at most ${SAFE_LINE_WORDS} words, one shot per piece (same speaker), using as many shots as it takes. Joined together, the pieces must repeat the speech word for word.
4. The speaker of a line must also be listed in that shot's "characters".
5. Keep the story order; cover the whole scene. "n" starts at 1 and increases by 1.
6. Clothes continuity: each shot is drawn separately from the default outfits above. If the scene changes what someone wears (puts on, takes off or lends clothes), put the full current outfit into "outfits" for that character in EVERY shot from that moment on, including the person who gave the item away. Otherwise leave "outfits" empty.

Reply with ONE JSON object and nothing else:
{"shots":[{"n":1,"duration":4,"characters":["maya"],"outfits":{},"setting":"rooftop restaurant, evening","camera":"wide shot","action":"what we see, one or two sentences","line":null}]}
"line" is either null or {"speaker":"<character id>","text":"<exact words>"}.

Exception: if the text below describes nothing that can be filmed (random letters, a meaningless set of words), do not invent a story. Reply with ${JSON.stringify(NOT_A_SCENE_REPLY)} instead. A short, rough or unfinished scene in any language is still a scene: split it.

Scene:
"""
${sceneText}
"""`;
}

export function buildFixPrompt(issues: Issue[]): string {
  const list = issues
    .slice(0, 20)
    .map((i) => `- ${describeIssueForLlm(i)}`)
    .join('\n');
  return `Your JSON failed automatic validation:
${list}

Fix ALL of these problems and reply again with the full corrected JSON object only ({"shots":[...]}). Do not shorten or rephrase spoken lines: add shots instead. Keep the rest of the storyboard unchanged.`;
}
