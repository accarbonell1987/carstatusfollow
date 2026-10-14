-- Runs once, the first time the postgres volume is initialized.
--
-- POSTGRES_DB creates carstatus_development and nothing else. Every additional
-- database this monorepo needs must be created here, or the package that owns
-- it fails with "database does not exist" on its first migration.
--
-- Editing this file after the volume exists has no effect — the entrypoint only
-- runs it on an empty data directory. Use `pnpm infra:reset` to start over.

-- @core/payments keeps its own database on purpose: payments is a bounded
-- context, and the boundary should be physical, not nominal.
CREATE DATABASE carstatus_payments;

-- apps/api owns the application schema in its own database (CARSTATUS_DATABASE_URL),
-- for the same reason: its migration history must not share a database with @core/database.
CREATE DATABASE carstatus_app;
