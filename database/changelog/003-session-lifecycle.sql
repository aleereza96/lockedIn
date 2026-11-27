--liquibase formatted sql

--changeset lockedin:003-session-lifecycle dbms:postgresql
CREATE UNIQUE INDEX "UQ_sessions_active_owner" ON "sessions" ("userId") WHERE "status" = 'active';
CREATE UNIQUE INDEX "UQ_session_pauses_open" ON "session_pauses" ("sessionId") WHERE "resumed_at" IS NULL AND "duration_secs" IS NULL;
CREATE INDEX "IDX_session_pauses_expiry" ON "session_pauses" ("paused_at", "sessionId") WHERE "resumed_at" IS NULL AND "duration_secs" IS NULL;
CREATE INDEX "IDX_sessions_owner_history" ON "sessions" ("userId", "status", "ended_at");

--rollback DROP INDEX "IDX_sessions_owner_history";
--rollback DROP INDEX "IDX_session_pauses_expiry";
--rollback DROP INDEX "UQ_session_pauses_open";
--rollback DROP INDEX "UQ_sessions_active_owner";
