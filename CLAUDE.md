# Proyecto: CarStatus

Historial de mantenimiento y turnos para talleres (autos, motos, camiones). Primero
un taller, después muchos. Diseño y fases: documento de diseño del proyecto.

## Qué es esto

- `apps/api` — API Hono 4 + zod-openapi. Dueña de su esquema Prisma y su base
  (`CARSTATUS_DATABASE_URL` → `carstatus_app`, migraciones versionadas). El login es
  del IAM de core-platform: la API verifica su JWT RS256 contra el JWKS (`IAM_URL`,
  `IAM_JWT_ISSUER`, `lib/iam-client.ts`). Roles `owner` (Dueño) y `front_desk` (Asesor, el encargado de recepción); `mechanic` se sacó el 22/10/2026.
- `apps/web` — Next.js 15 para el personal del taller. Sigue el patrón canónico de
  `internal/webapp-example`. Corre adentro del hub de core-platform (iframe): el hub
  manda el token del IAM y el tema por `postMessage` (`src/lib/api/hub-session.ts`,
  `hub-auth-strategy.ts`, `providers/hub-theme-sync.tsx`) y solo el hub
  (`NEXT_PUBLIC_HUB_ORIGIN`) puede embeberla (`frame-ancestors`). Mantiene su diseño; del
  hub toma color y modo claro/oscuro. Mi cuenta y cerrar sesión son del hub. Si la sesión termina con la app abierta (el hub manda `signOut` o la API responde 401 aunque se pidió otro token), `StaffSessionProvider` muestra "Tu sesión venció" con **Iniciar sesión**, que abre el hub arriba (`target="_top"`). El hub refresca un token vencido antes de pasarlo (`ModuleFrame`, core-platform). El portal
  del cliente (`/portal`) sigue standalone con su link mágico.

## Decisiones del proyecto

- **Multi-taller desde el día uno.** Toda tabla de negocio lleva `shop_id`; el
  token fija el taller y los repositorios filtran por él.
- **CarStatus es un producto de core-platform** (`productId` `carstatus`). Un tenant es
  un taller (`shops.tenant_id`), por ahora de una sola sucursal. El primer login de un
  tenant crea su taller con el nombre que da `/auth/me` del IAM y el catálogo inicial.
  Un taller existente se vincula a su tenant **solo** con `db:seed` y `SEED_TENANT_ID`,
  nunca por slug: el IAM deja elegir el slug al que se registra primero. El primer login
  de cada persona crea su `User` (`iam_user_id`, uno por usuario del IAM; el email no es
  único porque el IAM lo repite entre tenants) y su `Membership`. Email y nombre son del IAM y la copia lo sigue por `iam_user_id`, nunca por email: `GET /api/auth/me` los relee de `/auth/me`, cada request toma el claim `email` del token si cambió (sin frenar el login si falla) y Corehub los manda en `POST /api/internal/users/{iamUserId}/identity` `{ email, fullName }` (`INTERNAL_API_TOKEN`, 404 `USER_NOT_FOUND`); los comentarios ya enviados conservan su copia.
  El rol sale del token en cada request: `TenantAdmin` → `owner`; si no, el primer rol de
  producto `carstatus` entre `owner`/`front_desk`; sin rol (o con el viejo `mechanic`), `front_desk`.
  Cada request exige que el tenant tenga CarStatus (plan, trial o grant) según el IAM
  (`lib/entitlements.ts`, caché de 60 s, falla cerrado → 403 `ENTITLEMENT_REQUIRED`). El
  IAM purga esa caché en `POST /api/internal/entitlements/purge` con `INTERNAL_API_TOKEN`.
- **Planes.** Tres planes a la venta en Corehub (más Piloto y Enterprise, a mano), por funciones y topes: **Básico**
  (`carstatus-basic`), **Taller** (`carstatus-shop`, el de por defecto) y **Pro**
  (`carstatus-pro`). CarStatus se registra solo en el IAM al arrancar: manda su manifiesto
  (`domain/product-manifest.ts`: módulos, roles, ícono y planes iniciales) a
  `PUT /internal/products/carstatus/manifest` con `PORTAL_URL` como dirección
  (`lib/product-registration.ts`). Módulos y roles siguen al archivo en cada arranque; los
  planes se crean solo si faltan, después mandan precio y cuotas desde el backoffice. Cada parte es un módulo
  del IAM (`carstatus-{workshop,portal,maintenance,repairs}`, `domain/plan.ts`): Básico tiene
  `workshop`; Taller suma `portal` (portal, QR, mails al cliente, turnos) y `maintenance`;
  Pro suma `repairs`. El token resuelve los módulos (`AuthContext.modules`, también en
  `/auth/me`) y `requireModule` responde 403 `MODULE_NOT_IN_PLAN`; el portal y los mails,
  que no traen token del personal, preguntan con `ShopPlanService`. Un portal fuera del plan
  rechaza la sesión sin borrarla. En la web, `usePlan` y el `module` de cada sección del menú
  esconden lo que no entra y `PlanUpgradeNotice` ocupa la pantalla. Los **topes** son
  recursos del manifiesto (`PLAN_RESOURCES` en `domain/plan.ts`: `carstatus_users`, `carstatus_orders` y `carstatus_ai_credits`) con una
  cuota por plan en el IAM; un plan sin cuota no tiene tope (Enterprise). `lib/plan-limits.ts`
  los lee (`/internal/tenants/{id}?productId=` y `/plans/{planId}/quotas`, caché de 60 s,
  purga en `POST /api/internal/quotas/purge`) y **falla abierto**: sin IAM no se frena a nadie.
  Personas: la primera vez que alguien entra ocupa un lugar; pasado el tope, `AuthService`
  responde 403 `PLAN_USER_LIMIT` y no crea la membresía. Los administradores de la organización
  entran siempre y nadie que ya entró pierde el lugar. Abrir **Equipo** (`GET /api/team`) borra
  las membresías de quienes ya no están o están suspendidos en el IAM, y así libera lugares.
  **Órdenes por mes** (100/300/800; Piloto 800): `PlanUsageService` cuenta las creadas desde el 1 del
  mes en la zona del taller, canceladas incluidas; `ServiceOrderService.open` responde 403 `PLAN_ORDER_LIMIT`
  pasado el tope (también las de una etapa) y `GET /api/plan/usage` da `{ orders: { used, limit, resetsOn } }`.
  **Créditos de IA por mes** (150/400/1.000; Piloto 400; trial 100, que `lib/plan-limits.ts` da cuando el IAM no tiene
  suscripción del tenant; Enterprise sin cuota, con 2.000 incluidos y el resto facturado a mano): `domain/ai-credits.ts`
  (`AI_CREDIT_COSTS`: recepción 3, dictado de una vista 1, respuesta del chat 1; resúmenes, preguntas, micrófonos y voz no
  gastan). Se cuentan de las tablas que ya guardan cada llamada (`intake_drafts`, `dictation_runs`, `assistant_runs` con
  `task = chat`) desde el 1 del mes en la zona del taller, más los packs del mes (`ai_credit_packs`, que Corehub carga con
  `POST /api/internal/shops/{tenantId}/ai-credit-packs` `{ credits, note }`). `PlanUsageService.assertCanSpendAiCredits`
  frena la llamada antes de hacerla con 403 `PLAN_AI_CREDITS_LIMIT` (`IntakeDraftService`, `DictationService`,
  `AssistantChatService`) y `GET /api/plan/usage` suma `aiCredits` (`used`, `limit`, `included`, `packs`, `calls`).
  Corehub lee el mes de cada taller, con tokens por modelo, en `GET /api/internal/ai-usage?month=YYYY-MM`
  (`AiCreditReportService`, cerrada sin `INTERNAL_API_TOKEN`); de ahí sale la factura de Enterprise.
  En la web, `usePlanUsage` y `PlanUsageBanner` avisan arriba de cada pantalla desde el 80 % de órdenes o créditos (`allowanceStateOf`), y Configuración → Asistente muestra los créditos del mes.
  `maxUsers` del IAM queda solo como texto. Los planes ya creados en Corehub no reciben cuotas
  nuevas del manifiesto: se cargan en el backoffice. **Enterprise** (`carstatus-enterprise`) va
  inactivo y a mano, como Piloto. Un trial de producto abre todos los módulos.
- **Base propia de la app.** `apps/api` tiene su `prisma/schema.prisma`, igual que
  `@core/payments`, para no tocar `packages/` ni mezclar historiales de migración
  con `@core/database`.
- **Idioma.** Código, comentarios, commits, nombres de archivo y términos de dominio
  en inglés (`shop`, `vehicle`, `service record`). **El texto de la UI está en
  español rioplatense** porque los usuarios son talleres de habla hispana; es la
  única excepción a `.atl/code-standard.md` §3.1. Los textos de error se traducen en
  un solo lugar: `apps/web/src/shared/error-messages.ts`, por código estable.
- **Botones.** En formularios y filas de acciones, la acción negativa (cancelar, rechazar)
  va a la izquierda y la positiva (guardar, confirmar) a la derecha: `DialogFooter` en los
  diálogos y `FormActions` (`apps/web/src/shared/components`) en los formularios de página, las dos con ícono.
  El tamaño sale solo de la prop `size`: `default` para la acción principal y los pies de
  formulario, `sm` en encabezados de tarjeta, `icon-sm` para los de ícono (filas, menús `⋯`).
  Nada de `h-*`/`w-*` en `className`: lo rechaza el lint de `apps/web`. Tabla en
  `.claude/context/PATTERNS.md`, "Botones".
- **Menú y acciones globales.** La barra del taller agrupa las secciones por lo que la persona está
  haciendo (`features/shell/shell.constants.ts`): **Taller** (Órdenes, Tablero, Reparaciones,
  Turnos) · **Vehículos** (Vehículos, Historial, Mantenimiento) · **Clientes** ·
  **Configuración** (Taller, Avisos, Asistente, Servicios, Repuestos, Plantillas, Planes de mantenimiento, Equipo); en pantalla ancha las de Configuración comparten una navegación lateral (`ConfigurationFrame`) y usan todo el ancho. Taller, Avisos y Asistente son páginas propias (`/settings`, `/settings/notices`, `/settings/assistant`) y cada tarjeta se pliega con `CollapsibleCard` (`shared/components`), que plegada muestra un resumen. La sección activa es la
  más larga que coincide con la ruta (`getActiveHref`). A la derecha, **Nueva recepción**
  (`routes.newReception` = `/orders/new`, solo con `canWriteRecords`), Buscar, Ayuda y Comentarios como ícono. Todo cuadro de texto libre
  es `DictatedTextarea` o, de un renglón (nombres, títulos, descripciones, buscadores con `SearchInput`), `DictatedInput` (`shared/components`, micrófono con `useDictation`; `DictatedInput` no lo muestra para `type` distinto de `text`/`search`). Email, teléfono, fechas, números, patente, VIN y SKU quedan como `Input`. Los botones miden lo mismo que los inputs (h-9): `Button` sin `size="sm"`, y `icon-sm` solo para íconos dentro de otro control (input, foto, fila de lista); `SegmentedControl` y `FilterChip` también miden h-9. Las personas
  se muestran con `InitialsAvatar` (`getInitials`), nunca con fotos.
- **Colores de estado.** Los estados se pintan con `StatusBadge` y los mapas de
  `apps/web/src/shared/status-tones.ts`, iguales en el taller y en el portal.
  El texto del badge sale de los **nomencladores**: la tabla `nomenclators` de la API (grupo
  de 3 letras, `value` de 3 letras por estado, `code` como lo nombra la API y un texto corto en
  mayúscula; grupos `ORD` órdenes, `RPR` reparaciones, `ETA` etapas, `TUR` turnos, `VEN`
  vencimientos). La API suma al arrancar las filas de `domain/nomenclator.ts` que falten, sin
  pisar un texto editado, y las sirve públicas en `GET /api/nomenclators` (caché de 5 minutos).
  La web las lee una vez con `NomenclatorText`/`useNomenclatorText` y, hasta que contesta, usa
  su copia de `shared/nomenclators.ts`. Las etiquetas largas (`*StatusLabels`) quedan para filtros y frases.
- **Defaults abiertos.** Moneda configurable por taller (PYG y `America/Asuncion` por
  defecto: el mercado es Paraguay), sin
  control de stock en el MVP, deploy en una VPS propia con Docker (`docker-compose.prod.yml`).

## `packages/` viene del template

`packages/` es una copia de `core-template` y **no se modifica en este repo**. Un fix
en `@core/ui` o `@core/core` se hace en el template y se baja **como parche**: este repo
y el template no comparten historia, así que `git merge template/main` se niega
(unrelated histories) y con `--allow-unrelated-histories` choca en todos los archivos.

```bash
git remote add template https://github.com/accarbonell1987/core-template.git  # una vez
git fetch template
# El diff del PR del template (o entre dos commits suyos), solo lo que se comparte:
git diff <sha-base> <sha-nuevo> -- packages/ templates/ internal/ .atl/ | git apply --3way
```

El commit dice de qué PR o commit del template viene (`bring core-template#8 into
packages/`), así el próximo sabe desde dónde diffear. Lo que el parche toque fuera de
esas carpetas (CLAUDE.md, docs) se adapta a mano.

## Tipo de proyecto

Monorepo — Turborepo 2.x + pnpm 9.15.4 workspaces.

## Estructura

```
├── apps/
│   ├── api/               # @app/api — API de CarStatus (Hono 4.x, puerto 3011, base carstatus_app)
│   └── web/               # @app/web — Web del taller (Next.js 15, puerto 3021)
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
│   ├── database/          # @core/database — Prisma ORM (PostgreSQL, base carstatus_development)
│   ├── payments/          # @core/payments — Módulo de pagos (ports & adapters, base carstatus_payments)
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

## Lo que todavía no hay

- **E2E.** Ni runner ni task: se suma en `apps/web` cuando haya flujos que lo justifiquen, en el mismo PR que el runner.

## Desarrollo local

**Las pruebas de agentes usan `scripts/evaluar.sh`, no `dev.sh`.** Levanta API, web, un
Postgres descartable y RustFS desde la copia de trabajo, con nombres y puertos propios (dos
copias y `dev.sh` conviven), carga datos de ejemplo e imprime las direcciones. No necesita el
IAM: entra con sesiones de prueba (`apps/api/src/lib/test-sessions.ts`, `TEST_SESSIONS_ENABLED`,
que la API rechaza con `NODE_ENV=production`) por un hub de prueba (`docker/evaluar-hub`), como
`owner-a` y `front-desk-a` de Taller A (con datos) y `owner-b` de Taller B (vacío), para
comprobar que un taller no ve lo del otro. Sin IAM, Equipo falla y los planes no tienen topes.
`scripts/evaluar.sh --token <persona>` da el token para `curl` y `--detener` borra todo lo que
creó (contenedores, volúmenes, red e imagen; las imágenes base bajadas quedan).

`bash dev.sh up` levanta todo en Docker para trabajar a mano, pero el login es del IAM de core-platform: su
`./dev.sh up` va primero. Pasos, puertos y problemas conocidos en `AGENTS.md` y, para el
entorno completo, en `docs/LOCAL-SETUP.md` de core-platform.

## Lecciones de deploy (vienen del template)

Tres lecciones que costaron caro en core-platform y que el template trae desde
`core-template#8`. Ninguna rompe el arranque: rompen después, cuando ya nadie
sospecha de la configuración.

- **Los defaults de desarrollo sobreviven a producción.** Una URL `localhost` en
  un deploy no falla al arrancar: falla en el primer click, en el navegador del
  usuario. Ya hay dos guardas: `createCoreServices` tira `API_URL_UNREACHABLE` si
  la `baseUrl` es localhost y la página no, y la config de la API se niega a
  arrancar con `CORS_ORIGIN` en localhost y `NODE_ENV=production`. En `apps/api`
  esa guarda (`src/config-schema.ts`) cubre `CORS_ORIGIN`, `PORTAL_URL`,
  `PUBLIC_API_URL` y `STORAGE_PUBLIC_ENDPOINT`: con `NODE_ENV=production` y
  cualquiera en localhost, la API no arranca. El Docker local corre la imagen de
  producción en localhost a propósito y se exime con `ALLOW_LOOPBACK_URLS=true`
  (solo en `docker-compose.yml`). Cada URL nueva que vea un navegador (redirects de
  OAuth, links en mails) va a `BROWSER_FACING` en ese archivo, no a otro default silencioso.
- **`tsc` solo compila TypeScript.** Un `.sql`, un `.js` o cualquier asset en
  `src/` no llega a `dist/` si el build no lo copia: anda con `tsx` y se cae con
  `node dist/index.js`. Lo mismo con los packages de `packages/`, que exportan
  `.ts` fuente: una API que importa un **valor** (no un tipo) de uno de ellos y
  corre compilada falla con `ERR_MODULE_NOT_FOUND`. Ese package necesita su
  propio build a `dist/` antes.
- **El build no baja nada de internet.** `next/font/google` descarga las fuentes
  al compilar y un build de Docker en CI sin salida a Google falla entero. Las
  fuentes van empaquetadas con `next/font/local` (`src/app/fonts/`).

## Reglas de desarrollo

- Antes de modificar un módulo existente, leer su `CLAUDE.md` local si existe
- Tras cambios arquitectónicos, actualizar `.claude/context/`
- Usar `pnpm` — nunca `npm` ni `yarn`
- Scripts raíz delegan a Turborepo: `pnpm dev`, `pnpm build`, `pnpm test`
- Para añadir componentes shadcn: `pnpm ui:add <componente>`
- Base de datos: `pnpm infra:up` primero, después `pnpm db:generate`, `pnpm db:push`, `pnpm db:studio`
- **Base de la app.** `apps/api` usa `CARSTATUS_DATABASE_URL` → `carstatus_app` con migraciones versionadas (`pnpm --filter @app/api db:migrate`/`db:deploy`/`db:status`), nunca `db:push`. `db:seed` crea un taller antes que su tenant y lo vincula con `SEED_TENANT_ID`.
- **Producción.** Una VPS con Docker: `docker-compose.prod.yml` levanta Caddy (HTTPS automático), web, API, Postgres y RustFS detrás de un solo dominio (`/api` → API, `/carstatus-photos` → fotos, resto → web). La web compila con `NEXT_PUBLIC_API_URL=/api` y `output: 'standalone'`; la API aplica migraciones al arrancar. Variables en `docker/production.env.example`, pasos en `docker/README.md`. El CI compila las dos imágenes (jobs `api-image` y `web-image`). En una VPS que ya corre otros sistemas se suma `docker-compose.vps.yml` (sin puertos 80/443: escucha en `127.0.0.1:CARSTATUS_PORT` detrás del proxy del servidor, imágenes de GHCR, tope de memoria). carstatus.guay.pro es el ambiente de pruebas y publica `develop` (`main` queda para un ambiente de producción aparte, con otro dominio): `.github/workflows/deploy-develop.yml` desplegaría cada push a `develop` por SSH con una llave atada a `docker/deploy.sh` (lo único que puede correr; se instala a mano en `/opt/carstatus`), pero **hoy GitHub Actions está apagado y un push a `develop` no despliega nada**. Se publica desde la máquina propia con `sh docker/deploy-local.sh`: compila para `linux/amd64`, sube a GHCR y corre el mismo `deploy.sh` por SSH; publica la punta de `origin/develop` (otra rama con `DEPLOY_BRANCH`, otro commit solo con `ALLOW_ANY_COMMIT=1`). Cada deploy lleva una versión `AAAA.MM.DD.N+sha7` (fecha de Asunción, `N` = deploys del día): tag git anotado `vAAAA.MM.DD.N`, build arg `APP_VERSION` de las dos imágenes, `version` en `/health` y en el pie de cada pantalla (`NEXT_PUBLIC_APP_VERSION`, `dev` sin build arg).
- **Métricas de uso.** Dos capas. **Propias** (en la base de la app): `activity_days` guarda una fila por persona por día UTC en que usó CarStatus (personal desde `AuthService.authenticate`, clientes desde `PortalAccessService.authenticate`; `UsageService` recuerda en memoria a quién ya marcó hoy, así cuesta una escritura por persona por día y nunca frena ni rompe el request) y `usage_events` lo que ninguna tabla guarda: `portal_session_opened` con el origen del link (`?src=email|shop_link|qr`, que la web devuelve al abrir la sesión). Solo ids, nada de nombres ni emails. `GET /api/internal/usage` (`x-internal-token`, **cerrada si falta `INTERNAL_API_TOKEN`**, a diferencia del purge) da por taller actividad 7/30 días, clientes con portal, órdenes, turnos y reparaciones (`domain/usage.ts`); la lee el backoffice de Corehub. **PostHog** (`apps/web/src/lib/analytics.ts`): apagado sin `NEXT_PUBLIC_POSTHOG_KEY` (build arg; `POSTHOG_KEY` en `deploy-local.sh`, compose y la variable `vars.POSTHOG_KEY` del workflow), región EU por defecto (`NEXT_PUBLIC_POSTHOG_HOST`). Personal identificado por su id con `shop_id` en cada evento, clientes anónimos, textos y atributos enmascarados, sin grabaciones. Eventos con nombre: `whatsapp_opened`, `history_pdf_downloaded`, `sticker_downloaded`, `plan_upgrade_seen`.
- **Inicio de Corehub.** `GET /api/internal/home-summary?tenantId&userId&role&productRoles&modules` (cerrada sin `INTERNAL_API_TOKEN`) da lo que el inicio del hub muestra de CarStatus para una persona: hasta seis `metrics`, `items` y `shortcuts`, con textos en español y `path` a una pantalla de la web (`domain/home-summary.ts`, `HomeSummaryService`). Respeta rol y plan: lo entregado en la semana es solo del dueño, turnos pide `portal`, llamados `maintenance` y Reparaciones `repairs`. Un tenant que todavía no tiene taller responde 404 y el hub muestra la tarjeta simple. Si cambia una ruta de la web, actualizar los `path`.
- **Comentarios.** Cualquiera manda un comentario sobre CarStatus (no sobre su auto): el personal con **Comentarios** en el header (`POST /api/feedback`, todos los roles) y el cliente con **¿Algo para mejorar? Contanos** al pie de sus vehículos (`POST /api/portal/feedback`). Multipart con tipo (`problem`/`idea`/`praise`), texto de hasta 2000, la pantalla (`page`) y una captura opcional (`shops/{shopId}/feedback/`); el autor se guarda copiado (nombre, email, rol), no como relación, para que sobreviva a una limpieza. Cada uno se manda por mail a `FEEDBACK_EMAIL` (sin ella solo se guarda; si el mail falla, el comentario queda) con `replyTo` al autor, y Corehub los lee en `GET /api/internal/feedback` y les cambia el estado (`new`/`seen`/`resolved`) con `PATCH /api/internal/feedback/{id}`, ambas cerradas sin `INTERNAL_API_TOKEN`. En la web: `useFeedbackDialog` + `FeedbackDialog`.
- **Limpieza de un taller piloto.** `POST /api/internal/shops/{tenantId}/reset` con `{ confirmName }` (el nombre del taller, sin importar mayúsculas) borra en una transacción clientes, vehículos y sus fotos, órdenes, vencimientos, turnos, reparaciones, links y sesiones del portal, y la actividad de uso, y vuelve a 1 la numeración; después borra los archivos. Quedan el taller, su logo, su gente, sus servicios, repuestos, planes y plantillas, y los comentarios (`domain/shop-reset.ts`). **Solo existe con `SHOP_RESET_ENABLED=true`** (la VPS de dev; en cualquier otro lado la ruta da 404) y siempre pide `INTERNAL_API_TOKEN`. La dispara el SuperAdmin desde el backoffice de Corehub.
- **Fotos.** Las fotos de las órdenes (`ServiceOrderPhoto`, hasta 30, opcionales) y de los vehículos (`VehiclePhoto`, de 1 a 12) van a un almacenamiento compatible con S3: RustFS en el compose (`localhost:9000`, bucket `carstatus-photos`, lo crea `storage-init`), bajo `shops/{shopId}/orders/{orderId}/` y `shops/{shopId}/vehicles/{vehicleId}/`. MinIO ya no publica imágenes de Docker. Variables `STORAGE_*` en `apps/api/.env.example`; sin bucket la API arranca igual y las rutas de fotos responden `PHOTO_STORAGE_UNAVAILABLE`. La web las achica a JPEG de 1600 px (calidad 0,78) y les suma una miniatura de 480 px que muestran las grillas; las fotos viejas sin miniatura usan la grande. Los links firmados son estables por ventanas de 6 horas (`stableSigning` en `storage/s3-photo-storage.ts`, válidos la ventana más `STORAGE_URL_TTL_SECONDS`) y piden `Cache-Control` inmutable, así el navegador reusa las miniaturas entre pantallas; la web recuerda las portadas 30 minutos (`vehicles.covers`) y las olvida al cambiar las fotos de ese vehículo. **Un vehículo siempre tiene foto:** `POST /api/vehicles` es multipart (los campos como JSON en `vehicle` más las fotos en `photos`), todo o nada: sin fotos responde `VEHICLE_PHOTO_REQUIRED` y si falla una subida no queda el vehículo; borrar la última foto responde `LAST_VEHICLE_PHOTO`. Los vehículos cargados antes de esta regla pueden no tener fotos. Lo común (tipos, chequeos, rutas, DTO) vive en `domain/photo.ts`, `services/photo-files.ts`, `lib/create-photo-routes.ts` y `lib/photo-schemas.ts` en la API, y en `usePhotoGallery`, `PhotosCard` y `createPhotoMethods` en la web.
- **Datos y logo del taller.** El nombre es el de la organización en Corehub: no se edita acá, se sincroniza al abrir la app (`GET /api/auth/me` lo relee del IAM). El dueño edita el resto en `/settings` (API `/api/shop`): slogan, dirección, teléfono, email, sitio web, ubicación, moneda (`SHOP_CURRENCIES`) y zona horaria. El logo (`POST`/`DELETE /api/shop/logo`) va al mismo bucket que las fotos, bajo `shops/{shopId}/logo/`, con un nombre nuevo por subida; la API lo sirve pública y cacheable en `/api/shop-logos/{shopId}/{archivo}` (solo el logo vigente) y lo enlaza con `PUBLIC_API_URL`, absoluta para que los mails la carguen. Los mails a clientes llevan el logo arriba (o el nombre, sin logo) y los datos de contacto al pie; el encabezado del sistema y el del portal lo muestran con `ShopBrand`.
- **Mail y portal del cliente.** La API manda mails por SMTP (`MAIL_SMTP_URL`, `MAIL_FROM`). Todos los talleres usan la casilla de la plataforma (`MAIL_FROM`), pero cada mail sale con el nombre del taller como remitente y `Reply-To` al email de contacto del taller (Configuración → Taller), así las respuestas le llegan al taller; sin email de contacto, no lleva Reply-To. Cada taller con su propio dominio verificado queda para más adelante: MailDev en el compose (`localhost:1026`, bandeja en `localhost:1081`). Sin `MAIL_SMTP_URL` los mails se escriben en la consola. El portal vive en `apps/web` bajo `/portal` (`PORTAL_URL`): link mágico reutilizable 7 días, sesión de 90 días con su propio header `X-Portal-Token`, y la etiqueta QR de cada vehículo apunta a `/portal/v/{code}`. **Avisos al cliente configurables** (`CustomerNotificationService`, `/api/customer-notices/settings`): el dueño elige en Configuración → **Avisos** (`/settings/notices`, `routes.customerNoticeSettings`) si las órdenes nuevas avisan (`shops.customer_notices_by_default`, el `notifyCustomer` con que arranca cada orden) y qué cambios de estado mandan mail (`customer_notice_statuses`, entre `received`, `in_progress`, `waiting_parts` y `finished`; de entrada los tres últimos). Cada orden se prende o apaga con `notifyCustomer`, y `POST /api/service-orders/{id}/notices` manda a pedido el aviso del estado actual sin mirar esos interruptores. Siempre hace falta email y `notifyOptIn`; cada mail queda en `service_order_notices` (automático o quién lo mandó). Si el mail falla, el cambio de estado queda igual. Al cargar un vehículo, `StaffNotificationService` manda un mail a cada dueño del taller menos al que lo cargó.
- **Recepción de la orden.** Cada orden tiene como máximo una bitácora de recepción (`ServiceOrderIntake`, `GET`/`PUT /api/service-orders/{id}/intake`, owner y front_desk escriben): combustible (`FuelLevel`), testigos encendidos (claves de `WARNING_LIGHTS` en `domain/service-order-intake.ts`), daños previos, lo que deja el cliente y observaciones. El km y "qué pide el cliente" siguen en la orden. Cada `PUT` la reemplaza entera y la firma quien guarda; `POST /api/service-orders` acepta los mismos campos en `intake`. `transcript` y `source` (`manual`/`ai`) quedan para el agente de recepción: lo que escribe una persona nunca pisa el dictado guardado. Los daños previos se marcan por zona (`DAMAGE_ZONES`) sobre una silueta vista desde arriba que sigue al tipo del vehículo (`damageSilhouetteOf`, `silhouetteZones`: auto, utilitario, camión con cabina y caja, moto). En la web: tarjeta **Recepción** en la orden, las cajas de **Nueva recepción** y `shared/intake.ts` (testigos con su gravedad, `warningLightSeverity`).
- **Bitácora de la orden.** La tarjeta **Bitácora** junta lo que guarda el sistema (cambios de estado, fotos, avisos, recepción; `buildActivity` en `features/service-orders/order-activity.ts`) con las notas del equipo (`ServiceOrderLogNote`, `GET`/`POST /api/service-orders/{id}/log-notes`, `PUT`/`DELETE …/log-notes/{noteId}`, owner y front_desk escriben, hasta 2000 caracteres). Cada nota queda firmada; solo su autor o un dueño la edita o la borra (`LOG_NOTE_NOT_YOURS`) y al editarla guarda `editedAt`. Una orden entregada o cancelada cierra la bitácora (`ORDER_LOG_CLOSED`). Las notas de la orden (`notes`, "Notas internas") son otra cosa y siguen en la tarjeta **Notas**.
- **Asistente de recepción (IA).** En todos los planes, sin módulo del IAM. Corre con **las cuentas de CarStatus** (desde el 28/10/2026 no hay BYOK): los talleres no cargan claves ni eligen modelos (ver **Modelos de IA**). En Configuración → **Asistente** (`/settings/assistant`, `GET`/`PUT /api/assistant/settings`, `ShopAiSettings`) el dueño solo escribe las instrucciones y las palabras del taller, y **Probar** (`POST /api/assistant/try`, no guarda nada). Las columnas de claves y proveedores de `ShopAiSettings` ya no se leen; se borran en una migración posterior. `POST /api/intake-drafts` (multipart: `text`, hasta 10 `photos`, `vehicleId` opcional; owner y front_desk) llama a `claude-opus-5-5` (`assistant/claude-structured-model.ts`, `@anthropic-ai/sdk`; el puerto `StructuredModel` recibe instrucciones, herramientas, schema y el error de cada vista) con el prompt en capas de `domain/intake-prompt.ts` (base común y después catálogo, plantillas e instrucciones del taller, las dos con caché), herramientas de solo lectura (`find_vehicle_by_plate`, `get_vehicle_history`, `search_parts`), salida estructurada (`AGENT_DRAFT_JSON_SCHEMA`) y fallbacks del lado del servidor. `resolveProposal` (`domain/intake-draft.ts`) tira los ids que no son del taller y pone los precios del catálogo, nunca del modelo (`unitPrice: null` = nuevo, sin precio). El borrador se guarda (`IntakeDraft`, con tokens) y `POST /api/service-orders` con `intakeDraftId` lo vincula una sola vez (`INTAKE_DRAFT_USED`) y deja la recepción como `ai` con el texto en `transcript`. Errores: `AI_NOT_CONFIGURED` (la plataforma no tiene la clave), `AI_KEY_REJECTED`, `AI_KEY_NOT_IN_WORKSPACE`, `AI_UNAVAILABLE`, `AI_DRAFT_FAILED`; la web los de clave los muestra como "no está disponible por ahora", nunca como algo del taller. En la web: **Nueva recepción** (`/orders/new`, `routes.newReceptionFor(vehicleId)` con el vehículo elegido; `useNewReception` y `features/service-orders/reception.ts`) es la forma completa de abrir una orden (la rápida es **Nueva orden** en Órdenes: `QuickOrderDialog` + `useQuickOrder`, vehículo, km y pedido, sin recepción): en el medio las cajas (relato con **Completar con IA**, pedido y km, combustible, testigos, daños, fotos, lo que deja), a la derecha vehículo, cliente, resumen y **Vista previa**. El borrador llena solo lo que encontró (`mergeDraftForm`) y la IA sugiere **Reparación** cuando trae `repairTemplate` (`suggestReceptionKind`); la persona confirma. **Generar orden** crea la orden con `notifyCustomer`, los ítems elegidos y las fotos (hasta 30, la IA mira 10); **Generar reparación** además abre la reparación con las etapas de la plantilla o una de **Diagnóstico** (`toRepairJobCreate`) y vincula la orden a la primera etapa. Sin plan `repairs`, siempre orden. La web manda también lo ya tipeado (`formState`), que el prompt lee como `<form_state>` y respeta salvo que el dictado lo corrija. Los tests usan `FakeStructuredModel`. **Perfiles de dictado** (`domain/dictation-profiles/`): cada vista con IA define instrucciones, herramientas, schema y la frase de contexto que va en el `prompt` de OpenAI (`/assistant/transcribe` acepta `profile`; sin perfil, contexto genérico de taller). `intake` usa `/api/intake-drafts`; `diagnosis` usa `POST /api/assistant/dictation/{profile}` (`DictationService`, JSON `{ text, orderId }`, todos los roles): devuelve diagnóstico, hallazgos y ítems del catálogo (`kind` `labor`/`part`, ids ajenos afuera, precios del catálogo), guarda los tokens en `DictationRun` (suman en el uso) y falla con `AI_DICTATION_FAILED`. En la web, **Completar con IA** en la pestaña Diagnóstico abre una vista previa editable; nada cambia hasta **Aplicar**. **Notas de voz**: transcribe la plataforma (`AI_TRANSCRIPTION_PROVIDER` `openai`/`deepgram` y `AI_TRANSCRIPTION_MODEL`; sin proveedor, OpenAI si está su clave y si no el navegador; `domain/transcription.ts`). La API acepta `audio` en `POST /api/intake-drafts` (la web ya no lo manda: desde el 28/10/2026 la recepción tiene un solo dictado, el micrófono del cuadro); la API transcribe (`transcription/`, adaptadores con `fetch`, sin SDK) pasando las palabras del taller y los nombres del catálogo como vocabulario, le da a Claude lo dicho más lo escrito, guarda el `transcript` en el borrador y el audio en el bucket (`shops/{shopId}/intakes/{draftId}/`; sin bucket sigue sin audio). La orden lo vuelve a escuchar con `GET /api/service-orders/{id}/intake/voice-note` (link firmado). Los audios se borran a los `INTAKE_AUDIO_RETENTION_DAYS` (90) en un barrido al arrancar y cada día; el texto queda. Sin proveedor, **Dictar** usa el reconocimiento de voz del navegador (`useSpeechDictation`) y escribe en el texto. **Todos los micrófonos** (`useDictation`, en `DictatedTextarea`, `DictatedInput` y las preguntas al historial): con proveedor escriben mientras la persona habla (`useLiveTranscription`: graba en tramos cortados en las pausas con `shouldCloseLiveSegment`, cada 2,5 s manda el tramo en curso para mostrarlo como `interim` y al cerrarlo suma su texto final; los tramos en silencio no se mandan) con `POST /api/assistant/transcribe` (todos los roles), sin guardar nada; cada micrófono vuelve a preguntar si hay proveedor después de un minuto; sin proveedor, y siempre en el portal, usan `useSpeechDictation` (también con `interim`), que en algunos Chrome falla (`network`, `not-allowed`). Mientras dicta, el cuadro muestra lo oído y no se edita. Errores: `TRANSCRIPTION_NOT_CONFIGURED`, `TRANSCRIPTION_KEY_REJECTED`, `TRANSCRIPTION_FAILED`, `AUDIO_TYPE_NOT_ALLOWED`; los tests usan `FakeTranscriber`. **Resumen del historial**: en la pantalla del historial, **Resumir** (`POST /api/vehicles/{id}/summary`, todos los roles; `GET` devuelve el último con `isCurrent`) le pasa a Claude el historial sin precios (`domain/vehicle-summary.ts`) y guarda texto y alertas en `VehicleSummary`, con una huella del historial: no vuelve a llamar mientras no cambie (`NOTHING_TO_SUMMARIZE` sin visitas, `AI_SUMMARY_FAILED`). **Escuchar** lo lee con la voz del celular (`useBrowserSpeech`) o, si la plataforma tiene la clave de OpenAI (voz `coral`), con `POST /api/vehicles/{id}/summary/audio` (`speech/`, `gpt-4o-mini-tts`, MP3 guardado en `shops/{shopId}/vehicles/{vehicleId}/summary/` hasta que cambie el resumen). Errores: `SPEECH_NOT_CONFIGURED`, `SPEECH_KEY_REJECTED`, `SPEECH_FAILED`; tests con `FakeSummaryModel` y `FakeSpeechSynthesizer`. **Preguntale al historial**: `POST /api/vehicles/{id}/questions` (`domain/vehicle-question.ts`, el historial primero y con caché, la pregunta después) responde en pocas líneas y cita las órdenes (`orders`, solo las del vehículo); no guarda nada (`AI_ANSWER_FAILED`). En la web, `VehicleQuestionsCard` con **Dictar**. **Aprende del taller** (`domain/intake-learning.ts`, `IntakeLearningService`): 15 minutos después de abrir una orden desde un borrador la compara con la propuesta (ítems cargados hasta ahí, `findReception`) y guarda en el borrador `confirmed`, `corrections` y `settledAt`; lo hace al pedir un borrador o el uso, nunca en un request de la orden. Las últimas 5 recepciones confirmadas son la capa 4 del prompt (`renderLearnedExamples`, un bloque de sistema más, con caché). El dueño ve **Uso del asistente** en Configuración → Asistente (`GET /api/assistant/usage?days=`, `AssistantUsageCard`): `byTask` cuenta usos y tokens por tarea (`reception` de los borradores, `diagnosis` de `DictationRun`, `summary` y `question` de `AssistantRun`, que `VehicleSummaryService` guarda en cada llamada, aunque la respuesta no sirva) y por modelo, con el proveedor que sale del id (`providerOfModel`, `domain/assistant-usage.ts`); además recepciones, órdenes, sin cambios, mediana hasta abrir la orden y lo que más se corrige. **Evaluación**: `pnpm --filter @app/api eval:export --shop <id>` escribe casos anonimizados (patente, nombre del cliente, teléfonos y emails afuera; sin fotos) y `ANTHROPIC_API_KEY=… pnpm --filter @app/api eval:intake --cases …` (con `--provider openai|deepseek` lee `OPENAI_API_KEY` o `DEEPSEEK_API_KEY`, y `--model` prueba cualquier modelo) los corre con el prompt del código (sin ejemplos aprendidos) y cuenta qué habría que corregir (`domain/intake-eval.ts`); `eval:diagnosis --cases evals/diagnosis-cases.jsonl` corre los casos escritos a mano del diagnóstico (`domain/diagnosis-eval.ts`). Correrla antes de cambiar el prompt o el modelo; los archivos no se suben (`.gitignore`). Plan: documento del proyecto `agente-ia-recepcion/plan.md`.
- **Modelos de IA (de la plataforma).** La recepción y los dictados (`StructuredModel`) y los resúmenes y preguntas (`SummaryModel`) pueden ir a **Claude, OpenAI o DeepSeek**, por separado, pero lo decide el servidor, no el taller: `AI_RECEPTION_MODEL` y `AI_SUMMARY_MODEL` (un id de `LANGUAGE_MODELS` en `domain/language-model.ts`, con si lee fotos; sin variable, el de Claude) y las claves `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` y `DEEPGRAM_API_KEY` (`lib/platform-ai.ts` arma `PlatformAi`, `domain/platform-ai.ts`; al arrancar la API escribe qué tarea queda prendida). Una tarea cuyo proveedor no tiene clave queda apagada para todos los talleres. El SuperAdmin cambia el modelo de la recepción y de los resúmenes para todos desde el backoffice de Corehub (`GET`/`PUT /api/internal/ai-models` `{ reception, summary }`, `null` vuelve al del entorno; `PlatformAiModelService`, tabla `platform_ai_models`, caché de un minuto): solo acepta modelos de `LANGUAGE_MODELS` cuyo proveedor tenga clave. Un modelo nuevo se suma en `LANGUAGE_MODELS` después de correr los evals con `--provider`/`--model`. `AssistantSettingsService.forReception`/`forSummary`/`forTranscription`/`forSpeech` devuelven proveedor, modelo y la clave de la plataforma; los servicios eligen el adaptador con `models[provider]` (`createStructuredModels`, `createSummaryModels`; los tests ponen el mismo fake en los tres y usan `TEST_PLATFORM_AI`). Claude va por `@anthropic-ai/sdk`; OpenAI y DeepSeek comparten los adaptadores `OpenAiCompatibleStructuredModel` y `OpenAiCompatibleSummaryModel` (`assistant/openai-compatible-chat.ts`, `fetch` a `/chat/completions`): el dialecto `openai` usa `json_schema` estricto y herramientas `strict`; `deepseek` usa `json_object` con el schema en las instrucciones, `max_tokens`, `reasoning_effort` `high` en vez de `medium`, y le devuelve su `reasoning_content` entre llamadas a herramientas. Las fotos van como `image_url` en data URL; un modelo con `readsImages: false` recibe solo el texto. DeepSeek procesa en China: antes de usarlo, sumarlo a la política de privacidad (`features/legal/content/privacy.ts`). `AI_PROVIDER_KEY_REJECTED` (con `details.provider`; 401, 402, 403 o `insufficient_quota`); lo demás falla con el error de la vista (`AI_DRAFT_FAILED`, `AI_DICTATION_FAILED`, `AI_SUMMARY_FAILED`, `AI_ANSWER_FAILED`). En la web, Configuración → **Asistente** (`AssistantSettingsPage`, filas de `assistant-overview.ts`) muestra **Qué hace cada tarea** (recepción, resúmenes, dictado y voz, con IA, modelo y si está lista, solo lectura), **Cómo trabaja el taller** (instrucciones, palabras y **Probar**, en un panel lateral `AssistantPanelSheet`) y **Uso del asistente**. Los botones de IA miran `settings.reception.isConfigured` y `settings.summary.isConfigured`.
- **Historial del vehículo.** Pantalla `/history` (menú Vehículos → Historial, feature `vehicle-history`): busca vehículos con `GET /api/vehicles/filter` y sus filtros `type`, `yearMin`/`yearMax`, `odometerMin`/`odometerMax` (km actuales) y `visitedSince` (alguna orden abierta desde entonces). `/history/{id}` muestra `GET /api/vehicles/{id}/timeline`: órdenes sin las canceladas, con ítems y recepción; reparaciones y próximos services solo si el plan los tiene (`null` si no); totales y repuestos sumados (`domain/vehicle-timeline.ts`), que cuentan solo órdenes terminadas o entregadas. Los repuestos se agrupan por `partId`, o por nombre si se escribieron a mano. La pantalla arma en la web un árbol de visitas (`features/vehicle-history/history-tree.ts`: `toHistoryVisits` mete las órdenes de una etapa dentro de su reparación, `groupVisits` agrupa por año, tramos de 10.000 km o tipo, `buildKmRuler` y `summarizeVisits` para la regla de km y el resumen de lo filtrado); el panel derecho muestra el resumen o la visita elegida, y en el celular la visita abre en un `Sheet`. `routes.vehicleHistory` lleva acá: la ficha del vehículo, Ctrl+K, mantenimiento y turnos. El PDF del historial suma la recepción de cada orden y los repuestos usados.
- **Lista de vehículos.** `/vehicles` es lista o grilla de fotos con un panel a la derecha (`CrudPageLayout` con `aside`): sin nada elegido resume la flota y la lista de llamados de mantenimiento (`useFleetSummary`); con un vehículo, su ficha (`VehicleSheetCard`, `useVehicleSheet`), que en el celular es un `Sheet` a pantalla completa. Cada vehículo trae `activity` (`lastVisitAt` sin contar canceladas y `openOrder`, la orden en `received`/`in_progress`/`waiting_parts`/`finished`, `domain/vehicle.ts`), y `GET /api/vehicles/filter` suma `inShop=true`, `idleSince` (sin órdenes abiertas desde esa fecha) y `serviceDue=true` (los vehículos de la lista de llamados de mantenimiento). Las reglas de la web viven en `features/vehicles/vehicle-list.ts`.
- **Lista de clientes.** `/customers` sigue el mismo patrón que Vehículos: lista con filtros rápidos y panel (`CustomerSummaryCard` sin nada elegido, `CustomerSheetCard` con un cliente, `Sheet` en el celular). Cada cliente trae `activity` (`lastVisitAt`, `ordersInShop`, `hasUsedPortal`, `domain/customer.ts`) y `GET /api/customers/filter` suma `kind`, `inShop`, `noEmailNotices` (sin email o sin `notifyOptIn`), `noPortal` y `unreachable` (sin teléfono ni email). Las notas del cliente se editan desde la ficha con `DictatedTextarea`. Reglas de la web en `features/customers/customer-list.ts`.
- **Plan de mantenimiento de un vehículo.** Los planes del taller (`MaintenanceRule` sin `vehicleId`, por tipo o para todos) llegan solos a cada vehículo; la ficha del vehículo (tarjeta **Plan de mantenimiento**, `useVehicleMaintenancePlan`) los muestra con su recordatorio y deja, a dueño y asesor, agregar un service con su intervalo, cambiar el intervalo solo para ese vehículo, cargar la última vez o quitarlo (`/api/maintenance/vehicles/{id}/plan`, `VehicleMaintenancePlanService`, `domain/vehicle-maintenance-plan.ts`). La regla propia es un `MaintenanceRule` con `vehicleId`: gana sobre la del taller, no aparece en **Planes**, y si está inactiva saca el service del vehículo aunque el taller tenga plan. Intervalos iguales a los del taller no crean regla propia. "No sé" la última vez deja el recordatorio `lastDoneAt: null` con vencimiento hoy (Llamar hoy). Cambiar un plan del taller no recalcula recordatorios ya agendados. El panel de Vehículos muestra los más urgentes.
- **Cambiar precios de repuestos.** El dueño sube o baja por un porcentaje los precios de todos los repuestos o de una marca (`POST /api/parts/price-changes/preview` y `/price-changes`, `domain/part-price-change.ts`; **Cambiar precios** en Repuestos). En guaraníes redondea a la centena más cercana y en las demás monedas a su unidad mínima; el redondeo nunca va contra el porcentaje ni deja un precio en 0. La vista previa da un `previewToken` (único por vista previa, más la huella de los cambios) y aplicar lo pide de vuelta: con las filas bloqueadas recalcula y, si la huella no coincide, responde `PRICE_PREVIEW_OUTDATED` sin escribir nada. Cada cambio aplicado queda en `part_price_changes` por su token: repetir el pedido responde `isRepeat: true` sin tocar precios, y `GET /api/parts/price-changes/{previewToken}` dice si se guardó (`changed`, `null` si no). La web guarda en `localStorage` el cambio que mandó hasta tener respuesta; si se perdió, el diálogo solo deja **Comprobar**. El porcentaje acepta punto o coma decimal y rechaza lo ambiguo (`1.000`): no usa `NumberInput`, que descarta los puntos.
- **Marcas y modelos.** El formulario de vehículo sugiere marca y modelo (`<datalist>`, sigue aceptando texto libre) desde `GET /api/vehicle-catalog/makes` y `/models`: un catálogo global (`vehicle_makes`, `vehicle_models`, sin `shop_id`) más lo que el taller ya cargó en sus vehículos, sin duplicar mayúsculas. La lista curada para Paraguay vive en `apps/api/src/domain/vehicle-catalog.data.ts` y la API la suma al arrancar (solo agrega, nunca borra ni renombra); `pnpm --filter @app/api db:catalog:vehicles` hace lo mismo a mano y con `--nhtsa` suma modelos de NHTSA vPIC. La API nunca llama a vPIC en runtime.
- **Turnos.** El cliente pide turno desde el portal (día y mañana/tarde, de mañana a 60 días, hasta 3 abiertos; `RequestAppointmentDialog`: una fila de días sin domingos de `buildAppointmentDays` más **Otra fecha**, y en el celular sube desde abajo); el taller lo confirma con hora o lo rechaza en `/appointments` y el cliente recibe un mail si tiene email. Un turno confirmado que no pasó se baja en el portal con **Agregar al calendario** (`GET /api/portal/appointments/{id}/calendar.ics`, `domain/appointment-calendar.ts`): hora en UTC, una hora de duración, `UID` fijo y `SEQUENCE` que crece con cada cambio para que el calendario actualice el evento; solo lleva taller, dirección, vehículo y servicio, nunca links, personas ni texto libre. El buscador (`search` en `GET /api/appointments`) encuentra dentro de la pestaña por nombre, patente o teléfono; el nombre se compara sin tildes, eñes ni diéresis (`foldAccents`, repetido en el SQL del repositorio) y el teléfono solo por dígitos, sin 0 inicial ni 595, que detrás de `+` o `00` se descarta aunque el número esté a medias (`phoneSearchDigits`, `domain/customer.ts`). Las horas se cargan y se muestran con el reloj del navegador, que se asume en la zona del taller; los mails usan `shops.timezone`.
- **Reparaciones por etapas.** Una reparación larga (`RepairJob`, "cigüeñal fundido") es una lista ordenada de etapas (`RepairStage`), cada una con una orden como máximo, que se abre o se vincula desde la etapa (`POST /api/repair-jobs/{id}/stages/{stageId}/order`). Nada del avance se guarda: el estado de la etapa sale de su orden y el de la reparación de sus etapas (`domain/repair-job.ts`), así mover la orden en el tablero alcanza. Una orden cancelada o una etapa salteada no cuentan para el avance. Pausar es guardar un motivo (`holdReason`); cancelar bloquea los cambios hasta reabrir. En la web viven en `/repairs` (feature `repair-jobs`): la lista es de filas con un panel a la derecha (`RepairJobRows`, `RepairJobPanel`, filtros rápidos de la página en `repair-job-list.ts`) y la reparación se arma como una orden, con la barra de etapas en el encabezado, las etapas en la misma línea de tiempo que el panel (`StageTimeline`, con `StageOrderButtons` para abrir o vincular la orden y el menú ⋯) y a la derecha costos, vehículo (`VehicleBriefCard`, compartida con la orden), cliente y plantilla; la línea de etapas, el avance y la barra de costos son componentes de `shared/components` para que el portal los reuse, y la orden, el tablero y el vehículo las muestran con los hooks de `hooks/use-repair-links.ts`. El cliente la sigue en el portal (`PortalRepair`, sin las canceladas; montos en `null` si `areCostsVisible` es falso), y la orden de una etapa no cuenta como su visita en curso. Al cambiar de estado la orden de una etapa, el mail habla de la reparación (`repairStageMessage`) en lugar del de la orden suelta. Las **plantillas** (`RepairTemplate`, `/api/repair-templates`, pantalla `/repairs/templates`) guardan etapas con nota, monto y "afuera del taller", sin fechas ni órdenes; la reparación las copia al abrirse (la web llena el formulario con `applyTemplate`), así cambiar una plantilla no toca reparaciones abiertas. Plan completo en el documento del proyecto `reparaciones-por-etapas/plan.md`.
- **Equipo y cuentas.** Las cuentas viven en el IAM de core-platform: invitaciones y datos
  personales se manejan en el hub. El rol de CarStatus de cada miembro (Dueño o Asesor) lo
  elige el administrador en `/team` (solo `owner`): `GET /api/team` y
  `PUT /api/team/{memberId}/role` le piden al IAM `/tenants/current/members` y
  `/product-roles` con el token de quien llama, así el IAM sigue decidiendo quién es admin
  (`TEAM_ADMIN_ONLY`). El PUT del IAM reemplaza todos los roles del miembro, así que se
  reenvían los de otros productos. La API no tiene `/api/staff`, `/api/account` ni
  login/refresh/logout propios; solo `GET /api/auth/me`.
- **Ayuda.** El personal tiene `/help` (link "Ayuda" en el header, al lado del menú de usuario: avatar con iniciales que abre Mi cuenta y Cerrar sesión; en el celular el header es un solo renglón fijo y Ayuda, Mi cuenta y Cerrar sesión van al final del menú ☰) y el cliente `/portal/help` (link al pie de todo el portal, sin sesión). El contenido es data tipada: `apps/web/src/features/help/content/*.ts` y `features/portal/portal-help.constants.ts`, con el renderer compartido `shared/components/help-article.tsx`. Describe pantallas, botones y reglas reales: **si cambiás un flujo, un rol o el texto de un botón, actualizá la ayuda en el mismo PR**.
- **Bases del template.** `@core/database` usa `DATABASE_URL` → `carstatus_development` con `db:push`; `@core/payments` usa `PAYMENTS_DATABASE_URL` → `carstatus_payments` con **migraciones versionadas** (`db:migrate`/`db:deploy`/`db:status`), nunca `db:push`. Las crea `docker/init-db.sql` al inicializar el volumen; si el tuyo ya existía, `pnpm infra:reset`
- Al modificar `templates/`, `packages/cli/` o `packages/config/`, correr `pnpm verify:generator`. Genera una app por template y le corre el gate real (install, arquitectura, type-check, lint). **Leer el template no alcanza**: el scope roto y los configs de lint faltantes eran invisibles en review y solo aparecieron generando. Corre en CI vía `.github/workflows/generator.yml`
