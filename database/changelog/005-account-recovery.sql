--liquibase formatted sql
--changeset lockedin:005-account-recovery
ALTER TABLE users ADD COLUMN auth_version integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN email_verified_at timestamptz;
CREATE TABLE auth_action_tokens (
 token_hash varchar(64) PRIMARY KEY,
 user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 purpose varchar(12) NOT NULL CHECK (purpose IN ('reset', 'verify')),
 email varchar(254) NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE INDEX auth_action_tokens_user_idx ON auth_action_tokens(user_id, purpose);
CREATE INDEX auth_action_tokens_expiry_idx ON auth_action_tokens(expires_at);
CREATE TABLE auth_rate_limits (
 key varchar(64) PRIMARY KEY,
 attempts integer NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE INDEX auth_rate_limits_expiry_idx ON auth_rate_limits(expires_at);
--rollback DROP TABLE auth_rate_limits;
--rollback DROP TABLE auth_action_tokens;
--rollback ALTER TABLE users DROP COLUMN email_verified_at;
--rollback ALTER TABLE users DROP COLUMN auth_version;
