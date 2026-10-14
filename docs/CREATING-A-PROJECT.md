# Crear un proyecto desde este template

De repo vacío a proyecto corriendo. Seguí el orden — cada paso asume el anterior.

---

## 1. Crear el repo

```bash
gh repo create mi-proyecto --private --template accarbonell1987/core-template --clone
```

Desde la web: botón **Use this template** → _Create a new repository_.

> No uses `git clone` del template. Un clone arrastra el historial del template
> y te deja `origin` apuntando a él — vas a pushear tu proyecto encima del
> template. Usá la vía de arriba.

---

## 2. Renombrar los placeholders

El template usa `app` / `app_development` como valores neutros. Cambiálos antes
de escribir código, no después — una vez que hay `.env` en varias máquinas,
renombrar la base de datos deja de ser gratis.

| Archivo                          | Qué cambiar                                                                                         |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `package.json`                   | `"name": "core-template"` → el nombre de tu proyecto                                                |
| `docker-compose.yml`             | `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, nombres de contenedor, red y volumen           |
| `packages/database/.env.example` | `DATABASE_URL` acorde                                                                               |
| `packages/payments/.env.example` | `PAYMENTS_DATABASE_URL` acorde                                                                      |
| `docker/init-db.sql`             | El nombre de la base de payments, si cambiaste el prefijo                                           |
| `.github/workflows/ci.yml`       | `POSTGRES_*` y `DATABASE_URL` del service container                                                 |
| `README.md`                      | Reescribir — describe tu proyecto, no el template                                                   |
| `CLAUDE.md`                      | Reescribir el encabezado y "Qué es esto". Las secciones de convenciones y arquitectura se conservan |

Un solo comando cubre los valores mecánicos (revisá el diff antes de commitear):

```bash
sd 'app_' 'miproyecto_' docker-compose.yml docker/init-db.sql packages/*/.env.example .github/workflows/ci.yml
```

**El nombre del paquete raíz es libre.** El CLI localiza la raíz del monorepo por
`pnpm-workspace.yaml`, no por el nombre — podés renombrar sin romper `pnpm core`.

---

## 3. Arrancar

```bash
pnpm install
```

```bash
pnpm infra:up
```

Cada package con base de datos tiene su propio `.env`. Son **dos**, y `db:generate`
falla si falta cualquiera:

```bash
cp packages/database/.env.example packages/database/.env
cp packages/payments/.env.example packages/payments/.env
```

```bash
pnpm db:generate && pnpm db:push && pnpm db:migrate
```

`db:generate` no es opcional: el cliente de Prisma **no está versionado** (es
output derivado). Sin ese paso, `pnpm type-check` falla con "Cannot find module
'./generated/prisma/client.js'".

`@core/payments` usa migraciones versionadas en vez de `db:push`, y vive en su
propia base (`app_payments`). La crea `docker/init-db.sql` cuando `pnpm infra:up`
inicializa el volumen por primera vez. Si tu volumen ya existía antes de que ese
archivo apareciera, corré `pnpm infra:reset` — el entrypoint de Postgres solo
ejecuta los scripts de init sobre un directorio de datos vacío.

```bash
pnpm dev
```

Verificá que todo esté verde antes de escribir una línea:

```bash
pnpm type-check && pnpm lint && pnpm test && pnpm check:architecture
```

Y si tocás `templates/`, `packages/cli/` o `packages/config/`, sumá este — genera
una app por template y le corre el gate entero, sin dejar nada atrás:

```bash
pnpm verify:generator
```

---

## 4. Generar la primera app

```bash
pnpm core
```

| Elegís        | Genera                              | Dónde                          |
| ------------- | ----------------------------------- | ------------------------------ |
| `new api`     | Hono 4 + zod-openapi + Swagger      | `apps/{nombre}/`               |
| `new webapp`  | Next.js 15 + App Router + `@core/*` | `apps/{nombre}/`               |
| `new product` | api + web acoplados                 | `products/{nombre}/{api,web}/` |

Después de generar una webapp, corré el gate:

```bash
pnpm check:architecture
```

Toda webapp bajo `apps/**` debe seguir el patrón de `internal/webapp-example`:
`createCoreServices` → `getDomainServices` → `ServicesProvider` (con guard
module-level) → `ThemeProvider`, y Screaming Architecture en `src/features/`.
El contrato completo está en `.atl/webapp-architecture.md` y el gate corre en
cada PR.

Si tu app diverge por una razón legítima (auth distinta, site de marketing),
declarálo en `.atl/webapp-architecture-exemptions.json` con `reason` y `reviewBy`.
No lo silencies: una exención con fecha de revisión es deuda declarada; una
regla borrada es deuda invisible.

---

## 5. Lo que tenés que escribir vos

El template **no trae** estas cuatro cosas. No son olvidos:

| Falta                | Por qué                                                  | Dónde empezar                                                                                                              |
| -------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Auth de servidor** | Emisión de JWT, sesiones y refresh dependen del proyecto | `apps/{tu-api}/src/middleware/`. La auth de _cliente_ sí está: `ApiAuthStrategy`, `OAuthStrategy`, `Token` en `@core/core` |
| **Deployment**       | Los IDs de proyecto y el target son tuyos                | Agregá `vercel.json` o el workflow que corresponda, y hacelo depender de un `ci.yml` verde                                 |
| **Suite E2E**        | Los specs pertenecen a una app real                      | Instalá Playwright en `apps/{tu-app}/`, agregá su script `test:e2e` y la task en `turbo.json`                              |
| **Multi-tenancy**    | Fuera de alcance a propósito                             | —                                                                                                                          |

---

## 6. Bajar mejoras del template

Este template es la **fuente de verdad de `packages/`**. Conectalo una vez:

```bash
git remote add template git@github.com:accarbonell1987/core-template.git
```

Y cada vez que quieras traer mejoras:

```bash
git fetch template && git merge template/main --allow-unrelated-histories
```

El primer merge pide `--allow-unrelated-histories` porque un repo creado desde
template no comparte historia con él. Los siguientes ya no.

**La regla que hace que esto funcione:** un fix en `@core/ui` se hace en el
template primero. Si lo arreglás acá porque tenías el fuego encendido, portalo
el mismo día. Si no, en seis meses tenés tres versiones distintas del mismo
package y ningún merge te va a salvar.

---

## 7. Antes de entregar el código al cliente

Checklist para un handoff limpio:

- [ ] `pnpm install && pnpm type-check && pnpm lint && pnpm test && pnpm build` — verde en un clone fresco, no en tu máquina con caché
- [ ] `README.md` describe el proyecto y sus pasos reales de arranque
- [ ] Ningún `.env` commiteado. Solo `.env.example` con valores de desarrollo
- [ ] Sin secretos en `docker-compose.yml` ni en workflows (usá GitHub Secrets)
- [ ] `.claude/context/ARCHITECTURE.md` refleja lo que existe, no lo que planeaste
- [ ] `.atl/webapp-architecture-exemptions.json` — cada exención con `reason` y `reviewBy` vigente
- [ ] `git remote -v` sin el remote `template` si no querés que lo vean

**Nota sobre Windows:** `.claude/skills/*` son symlinks relativos a
`.agents/skills/`. Un clone en Windows sin _developer mode_ ni
`git config core.symlinks true` los materializa como archivos de texto con la
ruta adentro. Si entregás a un equipo Windows, avisá — o reemplazá los symlinks
por copias antes del handoff.

---

## 8. El entorno de IA — funciona al clonar

No hace falta configurar nada a mano. Abrí Claude Code en la raíz del repo y ya tenés
agentes, skills, permisos y el contrato de código activo.

### Lo que viene en el repo

| Elemento                               | Qué es                                                                                                                                          |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `CLAUDE.md`                            | Instrucciones de proyecto — lo primero que lee un agente                                                                                        |
| `.atl/code-standard.md`                | **Contrato de cómo se escribe código.** Lectura obligatoria antes de tocar código                                                               |
| `.atl/webapp-architecture.md`          | Contrato de estructura, **con enforcement**: `pnpm check:architecture` + gate de CI                                                             |
| `.claude/agents/`                      | 6 agentes: `architecture-oracle`, `analysis-specialist`, `architect-reviewer`, `qa-tester`, `devops-specialist`, `uiux-designer`                |
| `.claude/context/`                     | `ARCHITECTURE.md`, `PATTERNS.md`, `STACK.md` (~1.700 líneas)                                                                                    |
| `.agents/skills/`                      | 8 skills vendored (accessibility, vitest, zod, prisma-client-api, react-best-practices, react-hook-form, frontend-design, composition-patterns) |
| `.claude/skills/`                      | Symlinks relativos a `.agents/skills/` — misma fuente, dos rutas de descubrimiento                                                              |
| `skills-lock.json`                     | Procedencia y hash de cada skill                                                                                                                |
| `.claude/settings.json`                | Permisos, plugins declarados y el hook del estándar de código                                                                                   |
| `scripts/claude-code-standard-hook.sh` | Inyecta `.atl/code-standard.md` al escribir cualquier `.ts/.tsx/.js/.jsx`                                                                       |
| `.claude/launch.json`                  | Dev servers para el panel del IDE                                                                                                               |

Machine-local, **no se versiona**: `.claude/settings.local.json`, `.claude/agent-memory/`,
`.atl/skill-registry.md`.

### Lo que se instala solo

`.claude/settings.json` declara los marketplaces y plugins. Claude Code los baja la primera
vez que abrís el proyecto:

| Plugin                 | Para qué                                                |
| ---------------------- | ------------------------------------------------------- |
| `engram`               | Memoria persistente entre sesiones. Prerequisito de SDD |
| `ponytail`             | Disciplina de código: el diff más corto que funciona    |
| `code-review`          | Review de PRs                                           |
| `commit-commands`      | `/commit`, `/commit-push-pr`                            |
| `claude-md-management` | Mantenimiento del `CLAUDE.md`                           |

Si tu organización bloquea marketplaces externos, borrá esas dos claves del
`settings.json`: el resto del entorno funciona igual, solo perdés esos plugins.

### SDD — opt-in, no viene incluido

El flujo Spec-Driven Development (`/sdd-new`, `/sdd-continue`, `/sdd-ff`) **no está en el
template a propósito**. Sus agentes y skills viven en `~/.claude/` del autor y hardcodean
rutas de ese home: vendorizarlos acá los dejaría apuntando a carpetas que en tu máquina no
existen. Un agente que declara herramientas inexistentes es peor que no tener el agente.

Para habilitarlo instalá SDD en tu `~/.claude/` (agentes `sdd-*` + skills `sdd-*` +
`skills/_shared/`) y corré `/sdd-init` en el repo. Necesita `engram` activo, que ya se
declara arriba.

### TDD

El harness está cableado en todos los packages con código testeable:

```bash
pnpm test
```

| Package                                  | Entorno |
| ---------------------------------------- | ------- |
| `@core/core`, `@core/ui`, `@core/shared` | jsdom   |
| `@core/cli`, `@internal/api-example`     | node    |

La config es **una sola** y vive en `@core/config/vitest`. Un package nuevo la consume así:

```ts
import { createVitestConfig } from '@core/config/vitest';

export default createVitestConfig({ environment: 'node' });
```

Los thresholds de coverage (80% statements/functions/lines, 75% branches) están en ese
preset. Si los bajás, bajalos ahí y que se note en el diff — no por package a escondidas.

Ciclo: escribí el test al lado del código (`token.ts` → `token.test.ts`), miralo fallar,
implementá, `pnpm test`. El agente `qa-tester` te diseña la suite si arrancás de cero.

**E2E no viene, ni cableado.** No hay task `test:e2e` ni Playwright: una task que pasa en
verde sin ejecutar nada miente peor que una que no existe. Cuando tu app necesite E2E,
agregás Playwright, el script y la task de Turborepo en el mismo PR — son tres líneas.

Mantené `.claude/context/` al día: es lo que un agente lee antes de tocar nada.
Un `ARCHITECTURE.md` desactualizado es peor que no tenerlo — el agente le cree.
