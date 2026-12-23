# CarStatus

Historial de mantenimiento y turnos para talleres de autos, motos y camiones. El
taller registra cada servicio con fotos y repuestos; el cliente ve el historial de
su vehículo, recibe recordatorios y reserva turnos.

Arranca para un solo taller y está pensado para muchos: cada tabla de negocio
lleva `shop_id` desde el primer día.

## Estado

**Fase 0 — base.** Login del personal del taller (dueño, recepción, mecánico) con
sesión por token, y la pantalla de inicio que muestra quién entró y en qué taller.
Las fases siguientes están en el documento de diseño.

## Apps

| App                     | Qué es                                                        | Puerto |
| ----------------------- | ------------------------------------------------------------- | ------ |
| `apps/api` (`@app/api`) | API Hono + zod-openapi, Prisma 7, base propia `carstatus_app` | 3011   |
| `apps/web` (`@app/web`) | Web Next.js 15 para el personal del taller                    | 3021   |

Docs de la API en http://localhost:3011/docs.

## Arranque

```bash
pnpm install
```

```bash
pnpm infra:up
```

```bash
cp apps/api/.env.example apps/api/.env && cp apps/web/.env.example apps/web/.env.local
```

```bash
pnpm --filter @app/api db:generate && pnpm --filter @app/api db:deploy && pnpm --filter @app/api db:seed
```

```bash
pnpm dev
```

Entrá a http://localhost:3021 con el dueño que crea el seed
(`owner@example.com` / `change-me-please`, configurable en `apps/api/.env`).

Si tu volumen de Postgres es anterior a la base `carstatus_app`, corré
`pnpm infra:reset` para que `docker/init-db.sql` la cree.

## Docker

`cp apps/api/.env.example apps/api/.env` y `bash dev.sh up` levanta todo en Docker: Postgres, MailDev, Adminer, el almacenamiento de fotos
y la API y la web en modo desarrollo (con tu código montado y recarga en caliente), en su propio
grupo `carstatusfollow`. El login es del IAM de core-platform, así que primero va su `./dev.sh`;
la API lo encuentra en `host.docker.internal:8080`. La web se abre desde el hub
(http://localhost:3001) o en http://localhost:3021.

Guía del entorno completo (core-platform, Instagram y CarStatus): `docs/LOCAL-SETUP.md` en
core-platform. Para asistentes de IA: [`AGENTS.md`](AGENTS.md).

Los puertos por defecto (Postgres 5433, MailDev 1081, SMTP 1026, Adminer 8082) dejan los de
siempre a core-platform. `bash dev.sh down` lo apaga sin tocar los datos.

¿Preferís correr las apps en tu máquina? `bash dev.sh infra` (o `pnpm infra:up`) levanta solo
la infraestructura, y después `pnpm dev`.

Las imágenes de producción (`apps/*/Dockerfile`, las que usa el deploy) se prueban en local con
`docker compose --profile app up --build`, en los mismos puertos que el modo desarrollo.

## Scripts

| Comando                                          | Qué hace                             |
| ------------------------------------------------ | ------------------------------------ |
| `pnpm dev`                                       | Todo en paralelo vía Turborepo       |
| `pnpm build` / `test` / `lint` / `type-check`    | Pipeline completo                    |
| `pnpm check:architecture`                        | Gate de arquitectura de webapps      |
| `pnpm infra:up` / `infra:down` / `infra:reset`   | Postgres, Adminer, MailDev           |
| `pnpm --filter @app/api db:migrate`              | Nueva migración de la base de la app |
| `pnpm --filter @app/api db:deploy` / `db:status` | Aplicar / revisar migraciones        |
| `pnpm --filter @app/api db:seed`                 | Crear el primer taller y su dueño    |

## Base del monorepo

El repo nace de [core-template](https://github.com/accarbonell1987/core-template):
`packages/` (`@core/core`, `@core/ui`, `@core/shared`, `@core/config`, …) viene de
ahí y **no se modifica acá**. Las mejoras se hacen en el template y se bajan:

```bash
git remote add template git@github.com:accarbonell1987/core-template.git
```

Los dos repos no comparten historia, así que no se mergea: se aplica el diff del
template como parche (pasos en `CLAUDE.md`, "`packages/` viene del template").

```bash
git fetch template
git diff <sha-base> <sha-nuevo> -- packages/ templates/ internal/ .atl/ | git apply --3way
```

## Licencia

Ver [LICENSE](LICENSE).
