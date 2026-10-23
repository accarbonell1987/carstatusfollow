# order-detail-redesign

Objective: redesign the order detail screen (`apps/web/src/features/service-orders/order-page.tsx`) the way the dashboard was redesigned: the order's stage, its total and its next action always in view, less scrolling, a visual reception.
Branch: `feat/order-detail-redesign` (from `develop` 79f56ee, no upstream: first push with `-u`). Delivery: single-pr (L3: "todo en esta misma rama"). TDD: strict (user global config). Runners: `pnpm --filter @app/web test`, `pnpm --filter @app/api test` (Vitest 3). Checks per task: type-check and lint of the touched app, `pnpm check:architecture`. RDD: on (global) → `gentle-ai review assess` after each work-unit commit.
Design reference: canvas "CarStatus — Detalle de orden" (desktop, visual reception, mobile). Colors come from theme tokens (`--primary`, `--chart-*`, `status-tones.ts`), never the mockup's hex values.

## Specs

- S1. WhatsApp reads Paraguayan phones (595 + mobile without the leading 0); numbers from other countries with `+` stay as typed. Without a usable mobile the button stays active, says "Elegir contacto en WhatsApp" and WhatsApp asks for the contact (the number-less link was intentional, L4).
- S2. The header shows the order's stages (received → in progress → waiting parts → finished → delivered), the current one highlighted, the date each stage was reached, days in the shop, and the primary status action next to it.
- S3. Desktop is two columns: work on the left (items, photos, reception, notes, activity); on the right a rail with the total and primary action, the vehicle (plate chip, km, history link) and the customer (contact warning when there is no phone or mail, portal and WhatsApp).
- S4. Items show a labor vs parts split bar using the dashboard's chart tokens.
- S5. Notes ("Qué pide el cliente", "Diagnóstico", "Notas internas") are tabs with autosave (debounced PATCH, no save button).
- S6. Reception: a fuel gauge and warning-light toggles with icons; once the order is past reception it shows as a read-only summary with an edit action.
- S7. Damage the vehicle already had is marked by zone on a car top view, each mark with a note (structured, stored with the intake; the free-text `priorDamage` stays for older orders).
- S8. Photos can carry a slot (front, rear, left, right, dashboard); the card shows the suggested slots and which are missing.
- S9. Every status change is recorded (from, to, who, when); the stepper dates and the activity list read it.
- S10. An activity list: status changes, items, photos, notices sent, intake updates, with who and when.
- S11. On phones a sticky bottom bar holds the total and the primary action.
- S12. Help content in `features/help/content/*.ts` matches the new labels and flow.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S12 | inline (1 mechanical module + its button) | done | 1c2b8a9 (RDD: medium, under_budget → pending in slice) |
| T2 | S9 (API: status history model, migration, service, endpoint) | delegated (writer) | done | (see git log: `feat(api): record order status history`) |
| T3 | S7 (API: damage zones on intake) | delegated (writer) | done | (see git log: `feat(api): mark prior damage by zone on the intake`) |
| T4 | S8 (API: photo slot) | delegated (writer) | done | (see git log: `feat(api): tag order photos with a slot`) |
| T5 | S2, S3, S4, S11 (web layout, stepper, rail, split bar, mobile bar) | delegated (writer) | done | (see git log: `feat(web): redesign the order header, side rail and mobile bar`) |
| T6 | S5 (notes tabs + autosave) | delegated (writer) | done | (see git log: `feat(web): autosave the order notes in tabs`) |
| T7 | S6, S7 (visual reception web) | delegated (writer) | done | (see git log: `feat(web): visual reception with fuel gauge, warning lights and damage map`) |
| T8 | S8, S10, S12 (photo slots web, activity list, help) | done | (see git log: `feat(web): guided photo slots and an activity list on the order`) |

## Verification evidence

- T1: RED observed (3 of 6 failing in `src/shared/whatsapp.test.ts`), then GREEN 6/6; `pnpm --filter @app/web type-check` and `lint` clean.
- T2: RED observed (4 of 4 failing in `src/routes/service-orders/service-order-status-history.routes.test.ts`, route absent), then GREEN 4/4 (22/22 in `src/routes/service-orders`); api suite 387/387; api `type-check`, `lint`, web `type-check`, `pnpm check:architecture` clean; migration `20261023123422_service_order_status_changes` applied with `migrate deploy` (additive); `/health` answers. API: `GET /service-orders/{id}/status-history` -> `[{ from, to, changedBy: {id,name}|null, at }]` oldest first.
- T3: RED observed (9 failing: 4 in `src/domain/service-order-intake.test.ts`, 5 in the new `damage zones` block of `service-order-intakes.routes.test.ts`), then GREEN 15/15; api suite 396/396; api `type-check`, `lint`, web `type-check`, `pnpm check:architecture` clean; migration `20261023123730_intake_damage_zones` (additive column, default `[]`) applied; `/health` answers. API: intake `damageZones: [{ zone, note }]` on PUT body (optional) and every intake response.
- T4: RED observed (3 failing in the new `slots` block of `service-order-photos.routes.test.ts`), then GREEN 8/8; api suite 399/399; api `type-check`, `lint`, web `type-check`, `pnpm check:architecture` clean; migration `20261023123920_order_photo_slot` (additive nullable column) applied; `/health` answers. API: upload form field `slot` (front|rear|left|right|dashboard, optional); photo DTO `slot: ... | null`. No PATCH: photos have no update route, upload-time only.
- T5: RED observed (4 new test files failed to load, modules absent: `order-stages`, `order-costs`, `order-status-flow`, `order-reception`), then GREEN (stages 12 incl. skipped/reopen/fallback/cancelled, costs 3, status flow 3, reception 2); `pnpm --filter @app/web test` 39 files / 210 tests passed; web `type-check`, `lint`, `pnpm check:architecture` clean; dev server `/` answers 200 and `docker logs carstatus-web-dev` shows only successful compiles. Palette follows L5 (neutrals plus one accent): `StatusBadge` is now a soft tint everywhere, split bar is primary at two strengths, total card is a light surface.
- T6: RED observed (`shared/autosave.test.ts` and `order-details.test.ts` failed to load, modules absent), then GREEN (autosaver 8: debounce 800 ms with fake timers, flush, retry after error, throw as error, queued change during an in-flight save, cancel, status words; reconcile 4); `pnpm --filter @app/web test` 41 files / 222 tests passed; web `type-check`, `lint`, `pnpm check:architecture` clean. Decisions: odometer stays in the notes card and shares the notes autosave (an invalid value pauses it and the status line says so); tax keeps its explicit "Aplicar"; autosave is off when the role cannot write (fields read-only); the form reconciles against the last server version so a save that returns mid-typing does not erase the next words.
- T7: RED observed (10 new tests failing in `shared/intake.test.ts`: zone toggling/numbering/notes/normalization, gauge angles; plus `order-reception.test.ts` new cases), then GREEN (`intake.test.ts` + `order-reception.test.ts` 15/15); `pnpm --filter @app/web test` 41 files / 232 tests passed; web `type-check`, `lint`, `pnpm check:architecture` clean. Decisions: reception autosaves with the same `useAutosave` as T6 (no save button; the form is not reset from the PUT answer so late typing survives); the free-text `priorDamage` shows read-only as "Notas anteriores" only when it has text; warning lights share one primary tint when on (L5, no critical/non-critical split); past `received` the card opens as a summary with "Editar recepción".
- T8: RED observed (`order-photos.test.ts` and `order-activity.test.ts` failed to load, modules absent), then GREEN (10 tests: slot layout/newest-per-slot/count/labels, activity merge+sort+who+stable ties, notify block reasons); `pnpm --filter @app/web test` 43 files / 242 tests passed; web `type-check`, `lint`, `pnpm check:architecture` clean; dev server `/`, `/orders`, `/orders/x` answer 200 and the log shows only successful compiles. Help content updated (stepper, notes autosave, reception, photo slots, activity card). Known gap: the API does not expose an item's `createdAt` nor a photo's uploader, so the activity list has no item entries and photo entries carry no "who"; closing that needs an API change.

## Log

- L1 (2026-10-23, user): approved the canvas mockups ("lo veo muy bien procede") and asked for a branch from `develop`.
- L2: mapping showed stage timestamps exist only for opened/finished/delivered, photos have no label, intake damage is free text and there is no status-history table.
- L3 (user): "todo en esta misma rama" → backend parts (S7, S8, S9) join this branch.
- L4: the number-less WhatsApp link was intentional (WhatsApp asks for the contact); the real bug was the Argentine phone format in a Paraguayan market, so no local mobile ever opened a chat directly. Kept the button active with an explicit label instead of disabling it.
- L5 (user, during T5): the mockup is too colorful. Neutrals carry the screen, one accent (`--primary`) used sparingly, soft tints over solid fills, no red/amber/green blocks beyond real errors. Applies to T5-T8.
- L6 (user, after T8): damage map too loud → empty zones are small muted dots, marks are numbered primary dots, FRENTE/TRASERA moved outside the car. Commit 1896d6f; web 242/242, type-check/lint clean; RDD medium, under_budget.
