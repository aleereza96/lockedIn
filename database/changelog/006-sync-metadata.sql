--liquibase formatted sql

--changeset lockedin:006-sync-metadata dbms:postgresql splitStatements:false
-- Versions are acknowledged server revisions. Local edits do not advance them.
ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS note_sync_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS note_version integer NOT NULL DEFAULT 0 CHECK (note_version >= 0),
  ADD COLUMN IF NOT EXISTS note_deleted_at timestamptz;

CREATE TABLE IF NOT EXISTS sync_tombstones (
  owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  sync_id uuid NOT NULL,
  version integer NOT NULL CHECK (version >= 0),
  deleted_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (owner_id, entity_type, sync_id)
);

CREATE OR REPLACE FUNCTION guard_sync_identity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.sync_id IS DISTINCT FROM OLD.sync_id THEN
    RAISE EXCEPTION 'Immutable sync identity';
  END IF;
  IF TG_TABLE_NAME = 'sessions' THEN
    IF NEW.note_sync_id IS DISTINCT FROM OLD.note_sync_id THEN
      RAISE EXCEPTION 'Immutable note identity';
    END IF;
    IF NEW.notes IS DISTINCT FROM OLD.notes THEN
      NEW.note_deleted_at := CASE
        WHEN NULLIF(NEW.notes, '') IS NOT NULL THEN NULL
        WHEN NULLIF(OLD.notes, '') IS NOT NULL THEN CURRENT_TIMESTAMP
        ELSE OLD.note_deleted_at END;
    END IF;
  END IF;
  RETURN NEW;
END $$;

-- Record identity only. Capture child pauses before the session FK cascade
-- removes the parent needed to resolve their owner.
CREATE OR REPLACE FUNCTION record_sync_deletion() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE owner integer;
BEGIN
  IF TG_TABLE_NAME = 'session_pauses' THEN
    SELECT "userId" INTO owner FROM sessions WHERE id = OLD."sessionId";
  ELSE
    owner := OLD."userId";
  END IF;
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = owner) THEN RETURN OLD; END IF;
  INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
    VALUES (owner, TG_TABLE_NAME, OLD.sync_id, OLD.version) ON CONFLICT DO NOTHING;
  IF TG_TABLE_NAME = 'sessions' THEN
    INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
      SELECT owner, 'session_pauses', sync_id, version FROM session_pauses
      WHERE "sessionId" = OLD.id ON CONFLICT DO NOTHING;
    INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
      VALUES (owner, 'session_notes', OLD.note_sync_id, OLD.note_version) ON CONFLICT DO NOTHING;
  END IF;
  RETURN OLD;
END $$;

DO $$
DECLARE rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['topics','edges','sessions','session_pauses','dump_items','reflections'] LOOP
    EXECUTE format('ALTER TABLE %I
      ADD COLUMN IF NOT EXISTS sync_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
      ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
      ADD COLUMN IF NOT EXISTS deleted_at timestamptz', rel);
    EXECUTE format('CREATE OR REPLACE TRIGGER sync_identity BEFORE UPDATE ON %I
      FOR EACH ROW EXECUTE FUNCTION guard_sync_identity()', rel);
    EXECUTE format('CREATE OR REPLACE TRIGGER sync_deletion BEFORE DELETE ON %I
      FOR EACH ROW EXECUTE FUNCTION record_sync_deletion()', rel);
  END LOOP;
END $$;

--rollback DROP FUNCTION record_sync_deletion() CASCADE;
--rollback DROP FUNCTION guard_sync_identity() CASCADE;
--rollback DROP TABLE sync_tombstones;
--rollback ALTER TABLE sessions DROP COLUMN note_sync_id, DROP COLUMN note_version, DROP COLUMN note_deleted_at;
--rollback ALTER TABLE topics DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
--rollback ALTER TABLE edges DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
--rollback ALTER TABLE sessions DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
--rollback ALTER TABLE session_pauses DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
--rollback ALTER TABLE dump_items DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
--rollback ALTER TABLE reflections DROP COLUMN sync_id, DROP COLUMN version, DROP COLUMN deleted_at;
