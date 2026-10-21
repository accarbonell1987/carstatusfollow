-- Usage metrics started recording on 2026-10-20. Fill in the history the existing tables
-- already prove, so the first weeks do not read as "nobody used it":
--   * a staff member was active the day they signed in with CarStatus's own login (sessions,
--     before sign-in moved to the IAM);
--   * a customer was active the day they opened a portal session;
--   * each portal session opened before recording counts as a portal sign-in of unknown origin.
-- Only rows that do not exist yet are added, so later activity is never touched. Timestamps
-- are stored as UTC wall time, so casting them to date gives the UTC day activity_days uses.

INSERT INTO "activity_days" ("shop_id", "actor_kind", "actor_id", "day")
SELECT DISTINCT "shop_id", 'staff'::"UsageActor", "user_id", "created_at"::date
FROM "sessions"
ON CONFLICT DO NOTHING;

INSERT INTO "activity_days" ("shop_id", "actor_kind", "actor_id", "day")
SELECT DISTINCT "shop_id", 'customer'::"UsageActor", "customer_id", "created_at"::date
FROM "portal_sessions"
ON CONFLICT DO NOTHING;

INSERT INTO "usage_events" ("id", "shop_id", "actor_kind", "actor_id", "name", "source", "created_at")
SELECT 'backfill_' || "id", "shop_id", 'customer'::"UsageActor", "customer_id", 'portal_session_opened', NULL, "created_at"
FROM "portal_sessions"
WHERE "created_at" < COALESCE(
  (SELECT MIN("created_at") FROM "usage_events" WHERE "name" = 'portal_session_opened'),
  CURRENT_TIMESTAMP
);
