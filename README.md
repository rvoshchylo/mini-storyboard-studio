# Mini Storyboard Studio

A tool for a producer: script scene → shots (LLM) → fake frame generation → takes → approval, all on one board.

## Run

Node.js 22.12+ or 24+ is required.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API runs on http://127.0.0.1:3001.

It starts without any setup in demo mode: a mock LLM ignores the text and returns the shots of the sample scene (the UI says so). To use a real model, get a free key at https://aistudio.google.com/apikey, copy `.env.example` to `.env`, fill in `GEMINI_API_KEY` and restart.

All variables are described in `.env.example`. `MOCK_LLM_FLAKY=true` makes the mock return invalid shots first, which shows the validate-and-correct loop without a key.

`npm run check` runs everything: Prettier, ESLint, types, tests and the build.

## Deploy

`render.yaml` describes a free web service on Render: in production one Fastify process serves both the API and the built frontend (`npm run build`, then `NODE_ENV=production HOST=0.0.0.0 npm start`). There are no accounts, so every visitor sees and changes the same board. The free disk is temporary: the board is reset when the service restarts or wakes up after being idle.

## Architecture

npm workspaces: `server/` (Fastify), `web/` (React + Vite), `shared/` (types and pure rules used by both). Layers and conventions are in [ARCHITECTURE.md](./ARCHITECTURE.md).

```
shared/rules.ts          shot rules (2–6 s, known characters, words ≤ duration × 2.5) in one function, checkShot
shared/imagePrompt.ts    shot → image prompt; tells whether a take was drawn from an old description
server/src/
  domain/                pure logic: LLM answer → validated shots, prompts, errors
  services/
    boardService.ts      every action on the board: scene, edit, generate, approve
    shotPlanner.ts       LLM → validation → up to 2 corrections
    generationService.ts take life cycle: queued → generating → done | error, resume after a restart
    limiter.ts           at most N at once, FIFO queue
    imageGenerator.ts    fake generator: 5–20 s, ~20% failures, picsum.photos
    llm/                 GeminiClient, GroqClient, FallbackLlmClient (spare models), MockLlmClient
  infra/store.ts         state in memory, written to server/data/db.json
  http/                  routes (app.ts) and one exception filter for all errors
web/src/                 queries (TanStack Query: one hook per request), hooks (theme), i18n (uk, en), lib (pure functions), ui (buttons, badges, alerts, fields), components
```

**Scene → shots.** The server sends the scene and the characters to the LLM. The answer goes through `parseLlmShots`: JSON, shape, then `checkShot` for every shot. If something is wrong, the model gets its own answer back with the exact list of issues. "At most 2 attempts" is read as 2 corrections after the first answer, so 3 calls at most. If the answer is still invalid, nothing is saved and the user sees what is wrong. If the text is not a scene at all (random letters), the model says so instead of inventing a story, and the board stays as it was. Besides the fields from the task, a shot has a setting, a camera and `outfits`: frames are drawn separately, so a clothes change in the story (Maya in Claire's jacket after "LATER") has to be stated in each shot.

**Models.** The default is `gemini-flash-lite-latest` because of the free limits (500 requests a day against 20 for Flash, December 2026). If it is overloaded or out of quota, the models from `GEMINI_FALLBACK_MODELS` are asked in order, and then Groq, if `GROQ_API_KEY` is set: it is another company, so an overload at Google does not affect it. If Gemini is overloaded and nobody answered, the whole list is tried once more after 5 seconds.

**Generation.** Every run adds a take to the shot and puts it into a limiter of 3. A failure stays inside its take; failed shots can be restarted one by one or all at once. After a server restart, takes that were queued or generating are queued again.

**Board.** The state lives on the server, so a page reload loses nothing, including a scene that is being split. The page polls it every 1.5 s with `useQuery`; each action is a `useMutation` whose response becomes the new state at once. Frames have a fixed 9:16 box in every state, so results do not move the page.

**Styles.** Tailwind CSS 4. Colors, radii and frame sizes are tokens in `web/src/styles.css`; the default Tailwind palette is switched off, and the dark theme only changes the token values.

**Language and theme.** Ukrainian and English, light and dark. The first choice follows the browser and the system, later ones are kept in `localStorage`. The server returns error codes; the texts are in the frontend.

## Known limitations

- One scene at a time: a new scene replaces the board.
- A running generation cannot be cancelled. After the scene is replaced, it finishes in the background and holds its slot.
- A take drawn from an old description is marked, but it can still be approved.
- Outfits are shown on the card but cannot be edited.
- The prompt demands that spoken lines stay word for word. A line that is not in the script is marked on its card, but a skipped sentence is not detected.
- Free models can be overloaded. If none of them answers, the user sees an explanation and can retry; the text stays in the field.
- If the page is reloaded while a scene is being split and the split then fails, the form comes back without the explanation.
- There are no automated browser tests.

## Decisions and trade-offs

The model is never trusted: code checks every answer, and the same `checkShot` runs in the planner, in the API and in the editor, so the rules cannot drift apart. If the answer is still invalid after two corrections, I save nothing instead of a partly correct board; the producer may have to retry, but never works with a broken shot list. Passing the rules is not enough, because a model can fit the word limit by shortening a speech, so the prompt demands cutting it into pieces and the card marks any line that is not in the script.

The state is one JSON file and the queue is a small in-memory limiter, without a database or a job queue. This is enough for one board and one process, and interrupted takes are queued again after a restart, but it would not scale to several users or servers. I chose polling over WebSocket for the same reason: it is simpler and recovers from a lost connection by itself, at the cost of up to 1.5 s of delay and requests while nothing is happening.

A new generation never overwrites an old one: takes are kept, and approval points to one of them. Changing what the frame should show removes the approval, while changing only the words or the duration keeps it, because the picture is still valid. Takes drawn from an old description are marked but not blocked, since the producer may still prefer one. With more time I would add cancellation, editing of outfits, and browser tests for the main flow.
