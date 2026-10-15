# syntax=docker/dockerfile:1
# CarStatus API image. Build from the repository root:
#   docker build -f apps/api/Dockerfile -t carstatus-api .
#
# APP_VERSION (YYYY.MM.DD.N+sha7, set by docker/deploy-local.sh) is what /health reports.

ARG NODE_VERSION=22-alpine

# ─── Base: Node + the pnpm version pinned in package.json ───
FROM node:${NODE_VERSION} AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

# ─── Prune: only @app/api and the workspace packages it depends on ───
FROM base AS pruner
COPY . .
RUN pnpm dlx turbo@2 prune @app/api --docker

# ─── Build: install from the pruned lockfile, generate Prisma, compile ───
FROM base AS builder
COPY --from=pruner /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ .
# prisma generate only reads the schema; the URL is required by prisma.config.ts but never used here.
RUN CARSTATUS_DATABASE_URL=postgresql://build:build@localhost:5432/build \
    pnpm --filter @app/api db:generate \
 && pnpm --filter @app/api build

# ─── Runtime ───
FROM node:${NODE_VERSION} AS runner
ARG APP_VERSION=dev
ENV NODE_ENV=production
ENV APP_VERSION=$APP_VERSION
WORKDIR /app
# The whole workspace is kept, devDependencies included, so the Prisma CLI is available to
# run `./node_modules/.bin/prisma migrate deploy` as the release step before the server starts.
COPY --from=builder --chown=node:node /app .
USER node
EXPOSE 3011
WORKDIR /app/apps/api
CMD ["node", "dist/index.js"]
