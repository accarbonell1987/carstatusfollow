# Core Monorepo Template

Base de monorepo TypeScript: packages compartidos, CLI generador y un contrato de
arquitectura que el CI verifica. `apps/` viene vacío — ahí va tu proyecto.

## Qué trae

| Paquete | Qué es |
| --- | --- |
| `@core/core` | HTTP client (Axios + interceptores), `CrudService<T>`, `ServiceExtender`, auth de cliente, mock adapter, store Zustand |
| `@core/ui` | Design system — atomic design sobre shadcn/ui + Radix + CVA |
| `@core/shared` | `ThemeProvider` (dark/light + color themes ortogonales), tipos y utilidades |
| `@core/database` | Prisma (PostgreSQL) con cliente singleton |
| `@core/config` | ESLint, TypeScript, Tailwind y design tokens (Style Dictionary) |
| `@core/cli` | `pnpm core` — scaffolding de APIs y webapps |

Más `internal/api-example`, `internal/webapp-example` (el patrón canónico que
valida el CI) e `internal/docs` (portal de documentación).

## Empezar un proyecto

> **[docs/CREATING-A-PROJECT.md](docs/CREATING-A-PROJECT.md)** — la guía completa:
> qué renombrar, qué escribís vos, cómo bajar mejoras del template y el checklist
> de entrega. Empezá por ahí.

```bash
gh repo create mi-proyecto --private --template accarbonell1987/core-template --clone
```

## Arranque

```bash
pnpm install
```

```bash
pnpm infra:up
```

```bash
cp packages/database/.env.example packages/database/.env && pnpm db:generate && pnpm db:push
```

```bash
pnpm dev
```

| Servicio | URL |
| --- | --- |
| webapp-example | http://localhost:3004 |
| api-example | http://localhost:3005 |
| docs | http://localhost:3002 |
| Adminer | http://localhost:8081 |
| MailDev | http://localhost:1080 |

## Generar una app

```bash
pnpm core
```

Genera APIs (Hono + zod-openapi) y webapps (Next.js 15) en `apps/`, o productos
completos en `products/{name}/{api,web}`, a partir de `templates/`.

## Contrato de arquitectura

Toda webapp bajo `apps/**` debe seguir el patrón de `internal/webapp-example`.
Se verifica mecánicamente:

```bash
pnpm check:architecture
```

Las divergencias legítimas se declaran en `.atl/webapp-architecture-exemptions.json`
con `reason` y `reviewBy`. El gate corre en cada PR.

## Actualizaciones del template

Este repo es la **fuente de verdad de `packages/`**. Para bajar mejoras a un
proyecto derivado:

```bash
git remote add template git@github.com:<tu-usuario>/core-template.git
```

```bash
git fetch template && git merge template/main --allow-unrelated-histories
```

Un fix en `@core/ui` se hace acá primero. Si lo hacés en un proyecto derivado,
portalo de vuelta el mismo día — si no, el template queda muerto y en seis meses
tenés tres versiones distintas del mismo package.

## Lo que NO trae

Decisiones conscientes: **auth de servidor** (emisión de JWT, sesiones, refresh),
**multi-tenancy**, **deployment** y **suite E2E**. Cada una es per-proyecto. La
auth de cliente sí está en `@core/core`.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Todo en paralelo vía Turborepo |
| `pnpm build` / `test` / `lint` / `type-check` | Pipeline completo |
| `pnpm check:architecture` | Gate de arquitectura de webapps |
| `pnpm infra:up` / `infra:down` / `infra:reset` | Postgres, Adminer, MailDev |
| `pnpm db:generate` / `db:push` / `db:studio` | Prisma |
| `pnpm ui:add <componente>` | Añadir un componente shadcn a `@core/ui` |
| `pnpm core` | CLI generador |

## Licencia

Ver [LICENSE](LICENSE).
