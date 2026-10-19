# multi-tenant-core-platform

Objective: CarStatus becomes a core-platform product (phase 2 of the plan): the API trusts the IAM JWT instead of its own sessions, a tenant is a shop, access follows the tenant's CarStatus plan.
Branch: `feat/multi-tenant-core-platform` (from `develop` ed5b63e). Delivery: ask-on-risk. Runner: `pnpm --filter @app/api test` (Vitest). Depends on core-platform PR #38 (`/internal` token, theme message, per-product plans).

## Specs

- S1. Staff requests authenticate with the core-platform IAM JWT (RS256, verified against the IAM JWKS, issuer checked). Claims used: `sub`, `tenant_uuid`, `tenant_id` (slug), `role`, `product_roles`, `jti`. The local sign-in, refresh, password and staff-invite endpoints stop being the way in.
- S2. Decision (L2): "Por ahora solo me importa los que tienen una sucursal" → one tenant = one shop. `Shop.tenantId` (unique) links them. A tenant seen for the first time gets its shop created, named from IAM `/auth/me`; an existing shop whose slug equals the tenant slug is linked instead (keeps the current dev shop and its data).
- S3. A local `User` row (linked by `iamUserId`) and `Membership` keep existing per-shop code (photo `uploadedById`, staff list, `requireRole`) working. Created from IAM `/auth/me` on first sight; an existing user with the same email is linked.
- S4. Role in the shop: `TenantAdmin`/`SuperAdmin` → `owner`; otherwise the first CarStatus product role among `owner | front_desk | mechanic`; otherwise `mechanic` (least privilege, since IAM is fail-open with no role).
- S5. Every staff route requires a live CarStatus entitlement for the tenant (IAM `/internal/tenants/:id/entitlements?productId=carstatus`, 60s cache, fail closed), with `/internal/entitlements/purge` for IAM, both carrying `x-internal-token` when `INTERNAL_API_TOKEN` is set. The customer portal (magic link, QR) is unchanged.
- S6. Decision (L2): "Por ahora nuestro mercado solo será Paraguay" → new shops default to `PYG` and `America/Asuncion`.

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S3, S4 | inline | done | 654ee53 |
| T2 | S2, S6 | inline | done | 654ee53 |
| T3 | S5 | inline | pending | |

## Log

- L1 (2026-10-19, user): "Nuestro trabajo a partir de ahora, lo haremos en una rama aparte, la idea es hacer este sistema multi-tenant. Ya tenemos core-platform que es un proyecto multi-tenant." Integrate as a core-platform product, like InstagramDashboard. User: "OK, vamos" / "Continua con lo siguiente luego".
- L2 (2026-10-19, user): "Por ahora nuestro mercado solo será Paraguay"; "Por ahora solo me importa los que tienen una sucursal"; "mantener nuestro diseño como tenemos en carstatus pero si usemos la configuración de temas del core-platform" (web, phase 3).
- L3: All tasks inline (sequential, shared auth wiring). T1 touches auth (high risk, item 2) → independent verifier at the end. Web sign-in still targets the old endpoints until phase 3; this branch does not deploy.
- L4: T1/T2 rewrote the auth module, so RED was not observable before writing it; the new tests were written against the rewrite (15 auth service tests). Starter catalog applied to shops created on first sign-in (the seed did it before). `apps/api/.env.example` not updated: reading env files is blocked here; it still lists SEED_OWNER_* and lacks IAM_URL, IAM_JWT_ISSUER, INTERNAL_API_TOKEN.

