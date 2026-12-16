import { MAX_DURATION, WORDS_PER_SECOND } from '../../../shared/rules';
import type { Issue } from '../../../shared/types';

function howToFit(count: number, duration: number, max: number): string {
  const enough = Math.ceil(count / WORDS_PER_SECOND);
  return enough > duration && enough <= MAX_DURATION
    ? `Set its duration to ${enough}.`
    : `Move at least the last ${count - max} words into a new shot right after it (same speaker).`;
}

export function describeIssueForLlm(issue: Issue): string {
  switch (issue.code) {
    case 'bad_json':
      return 'The response is not valid JSON. Reply with a single JSON object {"shots":[...]} and nothing else.';
    case 'bad_shape':
      return `JSON has the wrong shape (${issue.details}). Use exactly the structure from the first message.`;
    case 'no_shots':
      return '"shots" is empty.';
    case 'too_many_shots':
      return `Too many shots (${issue.count}); at most ${issue.max}.`;
    case 'duration':
      return `Shot ${issue.shot}: duration ${issue.duration} is outside the allowed ${issue.min}-${issue.max} seconds.`;
    case 'unknown_characters':
      return `Shot ${issue.shot}: unknown character id(s): ${issue.ids}. Allowed ids: ${issue.known}. Describe extras (e.g. a waiter) only in "action".`;
    case 'empty_action':
      return `Shot ${issue.shot}: "action" is empty.`;
    case 'unknown_speaker':
      return `Shot ${issue.shot}: line speaker "${issue.speaker}" is not a known character id.`;
    case 'speaker_not_in_shot':
      return `Shot ${issue.shot}: line speaker "${issue.speaker}" must also be listed in "characters".`;
    case 'line_too_long':
      return `Shot ${issue.shot}: the line has ${issue.count} words, but a ${issue.duration}s shot fits at most ${issue.max}. ${howToFit(issue.count, issue.duration, issue.max)}`;
  }
}
