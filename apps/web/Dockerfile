# syntax=docker/dockerfile:1
# CarStatus web image. Build from the repository root:
#   docker build -f apps/web/Dockerfile -t carstatus-web .
#
# NEXT_PUBLIC_API_URL is inlined into the browser bundle at build time. The default, /api,
# expects the API behind the same domain (see docker/Caddyfile), so one image serves any domain.
# APP_VERSION (YYYY.MM.DD.N+sha7, set by docker/deploy-local.sh) is inlined the same way, as
# NEXT_PUBLIC_APP_VERSION, for the footer of every screen.
# NEXT_PUBLIC_HUB_ORIGIN is the core-platform hub that frames the staff screens and hands
# them the session; it defaults to the dev hub that pairs with the develop deploy.
# NEXT_PUBLIC_POSTHOG_KEY turns on product analytics (src/lib/analytics.ts); empty, it is off.
# It is a PostHog project key, public by design: it only lets a browser send events.

ARG NODE_VERSION=22-alpine

# ─── Base: Node + the pnpm version pinned in package.json ───
FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# ─── Prune: only @app/web and the workspace packages it depends on ───
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2 prune @app/web --docker

# ─── Build: install from the pruned lockfile, build tokens, packages and the app ───
FROM base AS builder
ARG NEXT_PUBLIC_API_URL=/api
ARG APP_VERSION=dev
ARG NEXT_PUBLIC_HUB_ORIGIN=https://dev.corehub.guay.pro
ARG NEXT_PUBLIC_POSTHOG_KEY=
ARG NEXT_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_HUB_ORIGIN=$NEXT_PUBLIC_HUB_ORIGIN
ENV NEXT_PUBLIC_POSTHOG_KEY=$NEXT_PUBLIC_POSTHOG_KEY
ENV NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_APP_VERSION=$APP_VERSION
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
RUN pnpm turbo build --filter=@app/web

# ─── Runtime: Next.js standalone server, no node_modules beyond what it traced ───
FROM node:${NODE_VERSION} AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3021
WORKDIR /app
# outputFileTracingRoot is the repository root, so the server sits under apps/web.
COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3021
CMD ["node", "apps/web/server.js"]
