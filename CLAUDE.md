# Proyecto: Core Monorepo Template

> Este repo es un **template**. Cuando lo uses como base de un proyecto real,
> reescribí este archivo para describir ESE proyecto — no lo dejes hablando del
> template. Las secciones de convenciones y arquitectura sí se conservan.
>
> Guía de arranque: `docs/CREATING-A-PROJECT.md`.

## Qué es esto

Base de monorepo con packages compartidos, un CLI generador y un contrato de
arquitectura verificable por CI. No trae ninguna app de producto: `apps/` está
vacío a propósito, y ahí es donde vive tu proyecto.

1. **Packages compartidos** — `@core/ui`, `@core/core`, `@core/database`, `@core/payments`, `@core/shared`, `@core/config`
2. **CLI Generador** — `pnpm core` — scaffolding de APIs y webapps desde `templates/`
3. **Apps de referencia** — `internal/*` — el patrón canónico que valida el CI
4. **Documentación viva** — `internal/docs` — portal en Next.js 15

## Fuente de verdad de `packages/`

Este repo es la **fuente de verdad de `packages/`**. Un fix en `@core/ui` se hace
acá primero y se baja a los proyectos derivados vía git remote + merge — nunca al
revés. Si arreglás un package directamente en un proyecto derivado, portalo acá
en el mismo día o el template queda muerto.

## Tipo de proyecto

Monorepo — Turborepo 2.x + pnpm 9.15.4 workspaces.

## Estructura

```
├── apps/                  # 🚀 Tu proyecto va acá (vacío en el template)
├── products/              # 📦 Opcional: products/{name}/{api,web} vía `pnpm core`
├── internal/              # 🔧 Apps de SOPORTE (no productivas)
│   ├── api-example/       # @internal/api-example — API REST de referencia (Hono 4.x, puerto 3005)
│   ├── webapp-example/    # @internal/webapp-example — Webapp de referencia (Next.js 15, puerto 3004)
│   └── docs/              # @internal/docs — Portal de documentación (Next.js 15, puerto 3002)
├── packages/              # 📚 Paquetes compartidos
│   ├── cli/               # @core/cli — CLI generador (commander + prompts)
│   ├── core/              # @core/core — HTTP client, auth, CrudService, ServiceExtender, mocks, Zustand store
│   ├── ui/                # @core/ui — Design system (CVA, atomic design, shadcn/ui)
│   ├── shared/            # @core/shared — ThemeProvider, tipos, utilidades
│   ├── database/          # @core/database — Prisma ORM (PostgreSQL, base app_development)
│   ├── payments/          # @core/payments — Módulo de pagos (ports & adapters, base app_payments)
│   └── config/            # @core/config — ESLint, TypeScript, Tailwind, design tokens
└── templates/             # 📋 Templates para el CLI (api/ y webapp/)
```

## Stack tecnológico

- **Runtime**: Node.js >=22.0.0 | **Package manager**: pnpm 9.15.4 | **Build**: Turborepo 2.x
- **Lenguaje**: TypeScript 5.7+ (strict, ESM nativo, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`)
- **API**: Hono 4.x + `@hono/zod-openapi` | **Web**: Next.js 15 App Router + React 19 + Turbopack
- **Estilos**: Tailwind CSS v4 | **ORM**: Prisma 7.x (PostgreSQL) | **Validación**: Zod 3.x (api) / 4.x (ui devDep)
- **State**: Zustand 5.x | **HTTP**: Axios 1.x
- **Testing**: Vitest 3 (unit), preset compartido en `@core/config/vitest`. Sin E2E
- **Linting**: ESLint 9.x + Prettier 3.x
- **Design tokens**: Style Dictionary 4.x

## Contexto de arquitectura

> Leer SIEMPRE antes de cualquier tarea en este proyecto.

- `.claude/context/ARCHITECTURE.md` — mapa completo de arquitectura y módulos
- `.claude/context/PATTERNS.md` — patrones de código y convenciones reales (con ejemplos)
- `.claude/context/STACK.md` — stack completo, dependencias, versiones y scripts

## Arquitectura obligatoria de webapps

> **Lee SIEMPRE `.atl/webapp-architecture.md` antes de crear o modificar cualquier archivo bajo `apps/**` o `internal/webapp-example/**`.**

Toda webapp del monorepo debe seguir el patrón canónico de `internal/webapp-example/`:
`createCoreServices` + `getDomainServices` + `ServicesProvider` con guard module-level + `ThemeProvider` de `@core/shared` + Screaming Architecture. Las divergencias legítimas (auth distinta, sites de marketing) viven en `.atl/webapp-architecture-exemptions.json` con razón y `reviewBy`.

Compliance mecánico: `pnpm check:architecture` (acepta `--app apps/foo` y `--json`). Devuelve `0` si todo pasa, `1` si hay CRITICAL. Corre en CI vía `.github/workflows/webapp-architecture.yml`.

## Estándar de código obligatorio

> **Lee SIEMPRE `.atl/code-standard.md` antes de escribir o modificar cualquier archivo
> de código.** Es el contrato: si un cambio lo viola, el cambio está mal.

`.atl/webapp-architecture.md` define **qué debe existir** (estructura, verificable por
`pnpm check:architecture`). `.atl/code-standard.md` define **cómo se escribe**: SRP y
container/presentational, DRY, naming, TypeScript, errores por código estable, acciones
irreversibles, y el Definition of Done que un cambio cumple antes de decir "listo".

Un hook `PreToolUse` en `.claude/settings.json` inyecta el contrato al escribir cualquier
`.ts/.tsx/.js/.jsx` del repo. El doc manda; el hook solo evita que se olvide.

## Convenciones de código

> Resumen siempre en contexto. La versión completa y autoritativa es `.atl/code-standard.md`;
> ante cualquier discrepancia, gana ese archivo. Ejemplos reales en `.claude/context/PATTERNS.md`.

- **Archivos**: `kebab-case` — `crud-service.ts`. Clases y componentes: `PascalCase`.
- **Factories**: prefijo `create` — `createCoreServices()`, `createMockAdapter()`, `createRepositories()`
- **Getters de singletons**: prefijo `get` — `getDomainServices()`
- **Hooks**: prefijo `use` — `useServices()`, `useColorTheme()`, `useServicesStore()`, `useCrudPage()`
- **`import type`** obligatorio para imports de solo tipos (`verbatimModuleSyntax` + ESLint)
- **Barrel files** (`index.ts`) en cada carpeta — nunca importar rutas internas de packages externos
- **Errors**: services lanzan errores, nunca try/catch internos — el consumidor gestiona
  - API: `AppError` → `NotFoundError`, `ConflictError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `InternalError`
  - Core/webapp: `ServiceError` de `@core/core/errors`
- **`CrudService<T>`** — base de todos los servicios. Nunca reimplementar CRUD.
- **`ServiceExtender`** — extensiones custom como mixin (Object.assign), sin herencia de clases. Usar `type`, no `interface`.
- **Atoms de UI**: CVA + `forwardRef` + `cn()` — exportar también `variants` y el tipo. Solo en `@core/ui`, no en apps.
- **Tests co-locados**: `Token.ts` → `Token.test.ts`.
- **`exactOptionalPropertyTypes: true`** — campos opcionales siempre `T | undefined`.
- **ESM nativo**: extensión `.js` en imports relativos en packages Node.js (cli, api-example). En Next.js no.
- **Theming**: dark/light (`next-themes`, clase `dark`) y color-theme (`ColorThemeContext`, clase `theme-{name}`) son **ortogonales** en `@core/shared/providers`.
- **Mock system**: `createMockAdapter()` opera a nivel Axios adapter — NO intercepta headers (auth, cookies). Para flujos con auth/cookies usar MSW.
- **API response envelope**: `{ success: true, data }` en éxito, `{ success: false, error: { code, message, details? } }` en error. El httpClient de `@core/core` desenvuelve el envelope automáticamente.
- **`ServicesProvider` retorna `null`** hasta inicialización (no spinner). Guard module-level para evitar doble init en React Strict Mode.
- **Design tokens**: `pnpm tokens:build` antes de cualquier build. Turborepo lo hace vía pipeline.

## La regla que mantiene esto reutilizable

**`packages/` nunca importa de `apps/` ni de `products/`.** La flecha apunta solo
hacia arriba. Romper esto es lo que convierte un template en un proyecto de una
sola vez.

## Lo que el template NO trae

Decisiones conscientes, no olvidos:

- **Auth de servidor.** `@core/core` trae auth de cliente (`ApiAuthStrategy`, `OAuthStrategy`, `Token`), pero `internal/api-example/src/middleware/` solo tiene `error-handler.ts` y `request-id.ts`. La emisión de JWT, sesiones y refresh se escriben en el proyecto. Se promueve al template recién cuando un segundo proyecto necesite lo mismo.
- **Multi-tenancy y entitlements.** Fuera de alcance a propósito.
- **Deployment.** Sin `vercel.json` ni workflow de deploy — es per-proyecto.
- **E2E.** Ni runner ni task: una task que matchea cero packages sale en verde sin probar nada. Instalás el runner, su script y la task de Turborepo en tu app, en el mismo PR.

## Reglas de desarrollo

- Antes de modificar un módulo existente, leer su `CLAUDE.md` local si existe
- Tras cambios arquitectónicos, actualizar `.claude/context/`
- Usar `pnpm` — nunca `npm` ni `yarn`
- Scripts raíz delegan a Turborepo: `pnpm dev`, `pnpm build`, `pnpm test`
- Para añadir componentes shadcn: `pnpm ui:add <componente>`
- Base de datos: `pnpm infra:up` primero, después `pnpm db:generate`, `pnpm db:push`, `pnpm db:studio`
- **Dos bases, dos `.env`.** `@core/database` usa `DATABASE_URL` → `app_development` con `db:push`; `@core/payments` usa `PAYMENTS_DATABASE_URL` → `app_payments` con **migraciones versionadas** (`db:migrate`/`db:deploy`/`db:status`), nunca `db:push`. Las crea `docker/init-db.sql` al inicializar el volumen; si el tuyo ya existía, `pnpm infra:reset`
- Al modificar `templates/`, `packages/cli/` o `packages/config/`, correr `pnpm verify:generator`. Genera una app por template y le corre el gate real (install, arquitectura, type-check, lint). **Leer el template no alcanza**: el scope roto y los configs de lint faltantes eran invisibles en review y solo aparecieron generando. Corre en CI vía `.github/workflows/generator.yml`
