# Architecture and conventions

The rules of this repository. If the code and this file disagree, fix one of them.

## Layers

A layered architecture with light ports and adapters. The project is one screen, one aggregate and one process, so this is the simplest structure that keeps the logic testable and the external parts replaceable.

```
HTTP (http/) ──► services ──► domain (pure logic)
                     │
                     └──► ports: LlmClient, ImageGenerator, BoardStore
                              ▲
                              └─ adapters: GeminiClient, GroqClient, FallbackLlmClient, MockLlmClient,
                                           fake generator, JsonStore
```

| Layer | May import | Must not |
|---|---|---|
| `shared/` | nothing | Node, DOM, React, fetch |
| `server/src/domain/` | `shared/` | files, network, Fastify, `services`, `infra` |
| `server/src/services/` | `domain`, `shared`, ports | Fastify, files |
| `server/src/infra/` | ports, `domain` types | services, Fastify |
| `server/src/http/` | `services`, `shared`, `domain/errors` | business rules |
| `web/` | `shared` | `server/` |

ESLint checks the limits of `shared`, `domain`, `services` and `web`.

Not used on purpose: full Clean Architecture or DDD (too much ceremony for one aggregate), an external queue (a 30-line limiter is enough for "3 at once"), an ORM, Redux (the client state is the server state), WebSocket (polling is enough for one user).

## Patterns

| Pattern | Where | Why |
|---|---|---|
| Ports and adapters | `LlmClient`, `ImageGenerator`, `BoardStore` | replace Gemini, the generator or the storage; tests without a network |
| Dependency injection, composition root | constructors, `index.ts` | explicit dependencies, one place that creates them |
| Parse, don't validate | `parseLlmShots` | unchecked LLM data never leaves one function |
| Functional core, imperative shell | `shared/rules.ts`, `domain/` | rules are easy to test |
| Semaphore | `limiter.ts` | at most N generations at once |
| State machine | `Take.status` | changes only in `GenerationService` |
| Composite | `FallbackLlmClient` | several models behind one `LlmClient` |
| Domain errors | `BoardError` → `http/exceptionFilter.ts` → text in the frontend | the logic knows neither HTTP nor the language |

## Conventions

**General**
- TypeScript `strict` with `noUncheckedIndexedAccess`, no `any`. `as` only at the edges (JSON, fetch).
- Files `camelCase.ts`, components `PascalCase.tsx`, constants `UPPER_SNAKE`.
- Numbers from the rules have a name and one definition: `shared/rules.ts` or `server/src/env.ts`.
- Code, comments and documents are in English. A comment is written only when the code cannot explain the reason itself.

**Server**
- A route parses the request, calls a service and returns `BoardState`. It never catches errors: `http/exceptionFilter.ts` is the only place that turns them into a response, like an `ExceptionFilter` in NestJS.
- Errors are codes and facts (`ApiErrorCode`, `Issue`), never ready texts. Texts for the LLM are in `domain/issueText.ts`.
- 400 bad request, 404 not found, 409 state conflict, 422 rules broken, 502 LLM unavailable.
- State changes only in services, and every change ends with `store.save()`.
- Secrets come only from `.env` and never appear in URLs or logs. An invalid setting stops the start with an explanation.

**Frontend**
- `api.ts` is the only place with `fetch`. Components never call it: server state goes through TanStack Query hooks in `queries/board.ts`, one hook per request.
- Props are named after the component (`ShotCardProps`) and stay in its file; types used in several places live in `shared/types.ts`.
- `useState` holds only UI state: an open editor, a selected take.
- All texts go through `t()`. Keys are typed, and a test keeps both languages in step.
- Styles are Tailwind classes built on the tokens from `styles.css`. A new color is a new token with a light and a dark value, never a raw value in a component.
- Repeated elements live in `ui/` and take a `variant` or a `tone`, not a class name. `components/` holds the parts of the board.
- Every asynchronous state keeps the same space, so nothing jumps.

**Tests**
- Tests live in `server/src/__tests__/` and `web/src/__tests__/`, one file per module or topic; `shared/` is tested from there.
- Mostly unit tests of pure logic, plus HTTP tests of the API with a controlled generator.
- No network and no real waiting for generation: the delay and the randomness are parameters.

**Git**
- `type(scope): description`, small commits, `npm run check` before a push.

## Deliberate deviations

- LLM clients and the fake generator live in `services/` next to their ports, not in `infra/`: there are few files and they are easier to find.
- The first theme choice is repeated in a small script in `index.html`, because it has to run before the first paint.
