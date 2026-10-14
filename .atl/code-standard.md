# Code Standard — how we write code in this monorepo

> **Mandatory read before writing or modifying any code.** This is a contract, not a
> style guide. If a change violates something here, the change is wrong — not the
> document. When it disagrees with older code, this document wins (the old code is the
> debt listed in §6).
>
> Companion documents:
>
> - `.atl/webapp-architecture.md` — the **structural** contract for webapps, mechanically
>   verified by `pnpm check:architecture`. It defines _what must exist_.
> - This file — _how it is written_.
> - `.claude/context/PATTERNS.md` — descriptive: patterns as they exist today, with examples.

---

## 0. The three principles, applied (not in the abstract)

- **KISS** — The simplest thing that works is the correct thing. No speculative
  abstractions. If a component needs a "manager", "factory" or "generic helper" for a
  single case, it does not need it.
- **DRY** — One concept, one place. A pattern written twice is a pattern that belongs in
  a shared hook or in `packages/`. If you copy and paste logic, stop and extract it.
- **SOLID** — In React this reduces to two concrete rules:
  - **SRP** — One file, one reason to change. A component either **renders** or
    **orchestrates data**, never both (§2). Each domain service is its own file.
  - **DIP** — Presentational components receive data and callbacks through props. They
    never import a service, never call `useServices()`. They depend on an interface
    (props), not on an implementation (the fetch).

Rule of thumb: **think big, write small.** Ambition goes in the design; humility in the diff.

---

## 1. Screaming Architecture

The folder tree shouts **the business domain**, not the framework. There are no
`utils/`, `helpers/` or `services/` grab-bags at the root of an app screaming "this is a
React app". There are `users/`, `parties/`, `roles/` — whatever the product is about.

### 1.1 Webapp root

```
apps/<app>/src/
  app/                 # Next.js App Router: thin route wrappers only
  features/            # the domain: one folder per business area (§1.2)
  components/          # shared across features, domain-agnostic
  services/            # domain service composition (§4.1)
  providers/           # ServicesProvider and friends
  hooks/               # cross-feature hooks only
  lib/                 # infrastructure: createCoreServices wiring, pure utils
  shared/              # types and constants shared across features
```

**Dependency rules — unidirectional, non-negotiable:**

1. `features/*` may import from `components/`, `hooks/`, `lib/`, `shared/`, `services/`,
   and any `@core/*` package.
2. `components/` knows **no** feature. It is reusable blindly.
3. `lib/` knows neither features nor components. It is the base.
4. One feature **never** imports from another feature. If two features need the same
   thing, it moves up to `components/`, `shared/` or `packages/`.
5. `packages/` **never** imports from `apps/` or `products/`. The arrow only points up.
   Breaking this is what turns a template into a one-off project.

### 1.2 Anatomy of a feature

```
features/users/
  index.ts               # public API of the feature: named exports others may use
  page.tsx               # CONTAINER: orchestrates data + actions, assembles the screen
  components/            # PRESENTATIONAL: dumb, no data access, props only (§2)
    users-table.tsx
    user-form-dialog.tsx
  hooks/                 # data/state logic for this feature
    use-users.ts
  users.types.ts         # types owned by this feature
  users.constants.ts     # constants owned by this feature
```

Not every feature needs all of it on day one (KISS). A small feature can be a single
`page.tsx`. The rule is: **when a file mixes two responsibilities or passes ~150 lines,
split it along this skeleton** — not before.

### 1.3 Route files are wrappers, nothing else

`app/**/page.tsx` re-exports the feature container. No logic, no fetching, no JSX:

```tsx
/**
 * Users page route.
 * Thin wrapper: all user logic lives in @/features/users.
 */
export { UsersPage as default } from '@/features/users';
```

---

## 2. Container / Presentational

Two kinds of component, never mixed:

|                       | **Container** (`features/*/page.tsx`)                                  | **Presentational** (`components/`)                |
| --------------------- | ---------------------------------------------------------------------- | ------------------------------------------------- |
| Responsibility        | Orchestrates: calls data hooks, builds callbacks, decides what to show | Renders what it receives                          |
| Knows `useServices()` | Yes                                                                    | **Never**                                         |
| Receives data         | From hooks                                                             | Only through **props**                            |
| Irreversible actions  | Fires the mutation                                                     | Only invokes the `onDelete` callback it was given |
| Reusable              | No (it is a screen)                                                    | Yes, blindly                                      |
| Testable              | With mocked hooks                                                      | Pure: props → JSX                                 |

```tsx
// features/users/page.tsx — CONTAINER
export function UsersPage() {
  const { users, isLoading, deleteUser, isDeleting } = useUsers();

  if (isLoading) {
    return <CrudPageSkeleton />;
  }

  // The container does not know how a row looks; it passes data and a callback.
  return <UsersTable users={users} onDelete={deleteUser} isDeleting={isDeleting} />;
}
```

```tsx
// features/users/components/users-table.tsx — PRESENTATIONAL
interface UsersTableProps {
  users: User[];
  onDelete: (id: string) => void;
  isDeleting: boolean;
}

export function UsersTable({ users, onDelete, isDeleting }: UsersTableProps) {
  // No useServices, no toast, no fetch. Everything arrives as props.
  return (/* JSX */);
}
```

---

## 3. Conventions

### 3.1 Language

**Everything in English**: identifiers, comments, commit messages, UI copy, types, file
names. The domain vocabulary is whatever the database and the API call it — never
translate per layer, because translation seams are a bug factory.

If a derived project's domain language is not English (the database and backend speak
Spanish), then the **domain** terms follow the database and the **infrastructure** stays
English. Record that decision in the project's `CLAUDE.md`; do not decide it per file.

### 3.2 Files

- **`kebab-case` for every file**: `crud-service.ts`, `users-table.tsx`, `use-users.ts`.
- The exported identifier is `PascalCase` for components and classes, `camelCase` for
  everything else. A file named `users-table.tsx` exports `UsersTable`.
- **Barrel file (`index.ts`) in every folder.** Never import an internal path of an
  external package — import from its barrel.
- **Co-located tests**: `token.ts` → `token.test.ts`.

### 3.3 React

- Function components with hooks only. No classes.
- **Named exports.** `export default` is allowed **only** where Next.js requires it:
  `app/**/page.tsx`, `layout.tsx`, `error.tsx`, `not-found.tsx`, `loading.tsx`, route
  handlers. Everywhere else it is forbidden.
- Props typed with an explicit `interface <ComponentName>Props`. Never `props: any`.
- **Handlers and callbacks (hard rule):**
  - Functions declared **inside** a component: `handle` + verb → `handleDelete`,
    `handlePageChange`, `handleSubmit`.
  - Props that receive business callbacks: `on` + verb → `onDelete`, `onCreate`, `onCancel`.
  - Passing down: `<UsersTable onDelete={handleDelete} />`.
  - Exempt: `useState` setters (`setPage`) and native DOM/third-party event props
    (`onChange`, `onClick` on `<input>`, `<button>`, Radix/shadcn primitives) — those are
    browser or vendor contracts, not our architecture.
- **UI atoms live in `@core/ui` only**, never in an app: CVA + `forwardRef` + `cn()`,
  exporting the component, its `variants` and its props type.

### 3.4 TypeScript

- `const` by default; `let` only when reassigned. **Never `var`.**
- Arrow functions for inline functions.
- **Braces always** on `if/else/for/while`, even single statements.
- **Single quotes** for strings. **Strict equality `===` always**; `==` is forbidden.
- `async/await` over `.then()`.
- **`import type` is mandatory** for type-only imports (`verbatimModuleSyntax` + ESLint).
- `camelCase` for variables and functions. No abbreviations: `response` not `res`,
  `service` not `svc`, `delete` not `del`. Accepted: `URL`, `HTTP`, `API`, `DTO`, `ID`.
- **Booleans start with `is`, `has` or `are`**: `isActive`, `hasPermission`, `areLoaded`.
- **Methods are verbs**: `getUser`, `validatePayment`, `formatAmount`.
- **`any` is forbidden** without an explicit comment justifying it. Unknown type →
  `unknown` + narrowing.
- `exactOptionalPropertyTypes: true` — optional fields are always `T | undefined`.
- **ESM**: `.js` extension on relative imports inside Node packages (`cli`, `api-example`).
  Not in Next.js.

### 3.5 CSS

Tailwind v4 + shadcn. **Tailwind utilities first.** When custom CSS is genuinely needed:

- Meaningful class names following **BEM**: `card__title--featured`.
- **No styling by `id`.** **No element selectors** (`div`, `p`, `span`).
- `!important` only with a comment explaining why it is unavoidable.
- Never hand-edit `packages/ui/src/components/ui/` — that is shadcn CLI output.
- Colors come from design tokens (`pnpm tokens:build`), never hardcoded hex.

---

## 4. Data, mutations and errors

### 4.1 `@core/core` services are the only data layer

There is no Redux, no TanStack Query, no ad-hoc `fetch`. The chain is fixed by
`.atl/webapp-architecture.md`:

```
lib/services.ts          createCoreServices()      → HTTP client + auth + store
services/domain-services.ts  getDomainServices()   → singleton, one service per resource
providers/ServicesProvider   ServicesProvider      → module-level guard, returns null until ready
features/*/hooks/use-*.ts    useServices()         → the only place a feature touches a service
```

- Every service extends **`CrudService<T>`**. Never reimplement CRUD.
- Custom behaviour is a **`ServiceExtender`** mixin (`Object.assign`), typed with `type`,
  not `interface`. No class inheritance.
- **No `axios.create` or `fetch(` outside `lib/`.** The checker enforces this.

### 4.2 Data hooks per feature

A component never calls a service inline. It goes through a named hook in
`features/<feature>/hooks/`. The screen calls `useUsers()`; it does not assemble the
service call itself. The benefit is DRY: loading state, error mapping and refresh logic
live in **one** place, and the screen stays readable.

### 4.3 Errors are thrown, never swallowed

Services throw. They contain no internal `try/catch`. The consumer decides what to do.

- API side: `AppError` → `NotFoundError`, `ConflictError`, `ValidationError`,
  `UnauthorizedError`, `ForbiddenError`, `InternalError`.
- Core/webapp side: `ServiceError` from `@core/core/errors`.
- The API envelope is `{ success: true, data }` or
  `{ success: false, error: { code, message, details? } }`. The `@core/core` httpClient
  unwraps it automatically — do not unwrap it again.
- **User-facing errors are shown by stable `code`, never by matching the message string.**
  Messages change; codes are the contract.
- The translation from error → user-visible text is written **once**, in a shared helper.
  If you find it copied into a second feature, extract it.

### 4.4 Irreversible actions

Any action that cannot be undone (delete, batch delete, anything with financial or legal
effect) requires:

1. A confirmation dialog stating exactly what will happen and to how many records.
2. The confirm button disabled after the first click.

This is a business rule, not a style preference.

---

## 5. Definition of Done

Before saying "done", a change satisfies:

- [ ] No presentational component imports a service or calls `useServices()` (§2).
- [ ] No file mixes data access and presentation.
- [ ] No `fetch(` / `axios.create` outside `lib/` (§4.1).
- [ ] No duplicated logic: anything repeated was extracted to `hooks/`, `lib/`,
      `components/` or `packages/`.
- [ ] Files `kebab-case`, named exports (default only where Next.js demands it).
- [ ] Comments explain the **why** — the rule they implement — not the what. Purpose
      header on each non-trivial file.
- [ ] `const`/`let` correct, `===`, braces always, single quotes, no unjustified `any`.
- [ ] `import type` used for type-only imports.
- [ ] Irreversible actions: confirmation dialog + button disabled after first click.
- [ ] Business errors surfaced by stable code, not by message.
- [ ] No cross-feature imports; `packages/` imports nothing from `apps/`.
- [ ] `pnpm type-check`, `pnpm lint` and `pnpm check:architecture` pass.

---

## 6. Known debt

Recorded so a refactor knows what it is aiming at. Do not add to this list.

1. `internal/webapp-example/src/providers/ServicesProvider.tsx` — the only PascalCase
   filename in a codebase that is kebab-case everywhere else (§3.2). Rename to
   `services-provider.tsx` when that file is next touched.
2. `.claude/context/PATTERNS.md` is descriptive and predates the current structure.
   Verify against real code before trusting it; this document takes precedence.

Refactors are incremental: **one feature per PR**, without breaking routes. No big bang.
