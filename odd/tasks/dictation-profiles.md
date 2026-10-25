# dictation-profiles

Objective: every view with dictation gets an AI that knows that view (what data it has, what it must return, the shop's vocabulary), so a dictation lands in the right fields instead of being read as a generic reception.
Problem: only the reception sends dictation to Claude, through one intake-shaped pipeline (`domain/intake-prompt.ts`, `AGENT_DRAFT_JSON_SCHEMA`) that never sees what the form already holds; every other dictation box is speech-to-text only. A Claude HTTP 400 surfaces as `AI_DRAFT_FAILED` ("probá contándolo de otra forma"), so a config or credit problem looks like the user's wording.
Branch: `feat/dictation-profiles` (from `develop` dd90fed, upstream unset: first push with `-u`). Delivery: chained PRs (forecast > 400 authored lines): T1+T2 → T3+T4 → T5+T6 → T7+T8. TDD: strict (user global config). Runners: `pnpm --filter @app/api test`, `pnpm --filter @app/web test` (Vitest 3). Checks per task: type-check and lint of the touched app, `pnpm check:architecture`. RDD: on (global) → `gentle-ai review assess` after each work-unit commit.

## Constraints

- Claude stays the only model (`ASSISTANT_MODEL`), each shop loads its own key: no provider/model configuration in core (user decision, 2026-10-25).
- The AI proposes and the person confirms: a draft never overwrites what is already typed without a preview.
- Per-view instructions live in `.ts` modules, not `.md`: `tsc` does not copy assets to `dist/`.
- Code, comments, commits in English; UI copy in Rioplatense Spanish.

## Tasks

| ID  | Scope                                                                                                                                                                           | Route                                         | Status  | Commit                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------- | ------------------------------------------------------ |
| T1  | Tell a Claude 400 apart: no credit on the key vs a request the server built wrong; log Anthropic's message and request id; web copy per case                                    | inline (3 api files + 1 web file, mechanical) | done    | 2cac5f9 (RDD: medium, under_budget → pending in slice) |
| T2  | Shop vocabulary and catalog names as transcription hints (Deepgram keyterms, OpenAI `prompt`)                                                                                   |                                               | pending |                                                        |
| T3  | Generic structured-model port (schema and tools as parameters); Claude adapter unchanged in behavior                                                                            |                                               | pending |                                                        |
| T4  | Dictation profile registry + `intake` profile migrated (Spanish instructions with glossary, form state as context), `POST /assistant/dictation/:profile`, `/intake-drafts` kept |                                               | pending |                                                        |
| T5  | `diagnosis` profile API: context (vehicle, km, warning lights, complaint, current diagnosis, history) → diagnosis text, findings, suggested catalog items                       |                                               | pending |                                                        |
| T6  | Web: "Completar con IA" in the Diagnóstico tab with preview and accept; suggested items through the existing items flow                                                         |                                               | pending |                                                        |
| T7  | Evals per profile (extend `eval:intake`), diagnosis cases                                                                                                                       |                                               | pending |                                                        |
| T8  | Help content (`features/help/content`)                                                                                                                                          |                                               | pending |                                                        |

## Acceptance criteria

- T1: a 400 with Anthropic's low-credit message answers `AI_KEY_NO_CREDIT` (422); any other 400 answers `AI_REQUEST_INVALID` (502) and logs Anthropic's message and request id; refusals and unusable answers stay `AI_DRAFT_FAILED`; the web shows a specific message for each.

## Verification evidence

- T1: RED observed (3 of 4 failing in the new `src/assistant/claude-errors.test.ts`: `failed is not a function`, codes absent), then GREEN 4/4; api suite 433/433, web suite 302/302; api and web `type-check` and `lint` clean; `pnpm check:architecture` OK; prettier clean. The web already toasted assistant errors (`use-new-reception.ts:195`); the fix is the copy: a 400 no longer says "probá contándolo de otra forma". Pending: the actual cause of the dev 400 lives in the dev API log (`Claude request failed:` line), which needs access to the VPS. Narrowed from the browser on dev (2026.10.24.6+dd90fed, 2026-10-25): `POST /vehicles/{id}/summary` (no tools, effort low) also answers 502 `AI_SUMMARY_FAILED` "Claude rejected the request", so the intake tools/strict schema are ruled out; what both calls share is the shop key (credit), the model id, the `server-side-fallback-2026-07-01` beta with `fallbacks`, adaptive thinking with `effort`, and `output_config.format`.

## Log

- L1 (2026-10-25, user): approved the plan T1–T8 and asked to start with T1.
