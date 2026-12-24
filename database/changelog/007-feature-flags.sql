--liquibase formatted sql

--changeset lockedin:007-feature-flags dbms:postgresql
CREATE TABLE feature_flags (
  flag_key text PRIMARY KEY,
  mode text NOT NULL CHECK (mode IN ('off', 'testers', 'everyone'))
);
CREATE TABLE feature_testers (
  flag_key text NOT NULL REFERENCES feature_flags(flag_key) ON DELETE CASCADE,
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (flag_key, user_id)
);
CREATE INDEX feature_testers_user ON feature_testers(user_id);

--rollback DROP TABLE feature_testers;
--rollback DROP TABLE feature_flags;
