--liquibase formatted sql

--changeset lockedin:008-library dbms:postgresql
ALTER TABLE sessions ADD COLUMN note_title text;
CREATE TABLE library_notes (
  sync_id uuid PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id integer REFERENCES topics(id) ON DELETE SET NULL, title text, body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at timestamptz
);
CREATE INDEX library_notes_owner ON library_notes(owner_id,created_at);
CREATE TABLE library_bookmarks (
  sync_id uuid PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at timestamptz,
  UNIQUE(owner_id,entry_id)
);
CREATE TABLE library_sources (
  sync_id uuid PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL, url text NOT NULL, title text, position integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at timestamptz
);
CREATE INDEX library_sources_entry ON library_sources(owner_id,entry_id);
--rollback DROP TABLE library_sources;
--rollback DROP TABLE library_bookmarks;
--rollback DROP TABLE library_notes;
--rollback ALTER TABLE sessions DROP COLUMN note_title;
