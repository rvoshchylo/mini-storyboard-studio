# AGENT_LOG

> Compiled by the assistant from the history of our session, at my request.

## Assistant

Claude Code (Sonnet 5.5 at the start, then Opus 5.5). It wrote the code, the tests and the documents. I set the direction, asked for changes and checked the result against the task.

## Main prompts

Translated from Ukrainian and shortened.

1. "What about the architecture, patterns and conventions? I don't need code just for the sake of it. Create a file with the best practices and choose an architecture that fits this project." Result: `ARCHITECTURE.md`, a list of 7 places where the first version did not follow it, and a refactoring by that list.
2. "Read the task again, every point, skip nothing. What was required, and what really works and is tested?" Result: a requirement-by-requirement check instead of "everything is done". I repeated it before submitting, and the second pass found a lost scene text after a reload, a long word that broke the page width and an error after a double click.
3. "Use TanStack Query, two languages with i18n, a dark and a light theme. Move all server errors into one place, like an exception filter in NestJS." Result: `web/src/queries/board.ts`, `web/src/i18n/` and `server/src/http/exceptionFilter.ts`.

## Where the assistant was wrong

### 1. It improved the validation and damaged the script

Gemini Flash Lite miscounted words, and some answers failed the "words ≤ duration × 2.5" rule even after the corrections. The assistant added "aim for 10 words or fewer per shot" to the prompt. After that 8 runs of 8 passed validation, but in 3 of them the model had shortened Claire's long speech instead of splitting it. All the rules were green and the script was wrong.

It was noticed by comparing the spoken lines with the original text. What changed:

- the prompt now says to cut a speech into pieces and never to shorten it;
- a correction request names the exact fix ("set the duration to 6", "move the last 3 words into a new shot") instead of only reporting the error;
- a line that is not in the script is marked on its card.

In the next 10 runs, 9 answers were valid and word for word. One run got no answer because Gemini was overloaded.

### 2. It put business logic into the HTTP routes

In the first version, creating a scene and editing a shot were written inside the route handlers, the number 2.5 was repeated in the editor, and generation had no tests. The code worked, so the assistant did not mention it until I asked about the architecture. The logic moved to `BoardService` and `shared/rules.ts`, the tests were added, and ESLint now fails if a layer imports what it should not.

### 3. It chose models without checking them

The default was `gemini-2.5-flash`, which is closed for new keys, so the first call with a real key returned 404. The assistant switched to Flash and nearly used up its daily quota with tests. I sent a screenshot of the limits from AI Studio: 20 requests a day for Flash, 500 for Flash Lite. Now Flash Lite is the default, with two spare models for overloads.

### 4. Frames disappeared after a reload

The assistant added a fade-in that kept an image transparent until `onLoad`. After a page reload the finished frames stayed empty. Types and tests passed, and only the browser showed it. The animation was removed.
