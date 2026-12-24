
ALTER TABLE sessions ADD COLUMN note_title text;
CREATE TABLE library_notes (
  sync_id TEXT NOT NULL PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id integer REFERENCES topics(id) ON DELETE SET NULL, title text, body text NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at DATETIME
);
CREATE INDEX library_notes_owner ON library_notes(owner_id,created_at);
CREATE TABLE library_bookmarks (
  sync_id TEXT NOT NULL PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at DATETIME,
  UNIQUE(owner_id,entry_id)
);
CREATE TABLE library_sources (
  sync_id TEXT NOT NULL PRIMARY KEY, owner_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_id TEXT NOT NULL, url text NOT NULL, title text, position integer NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  version integer NOT NULL DEFAULT 0 CHECK(version >= 0), deleted_at DATETIME
);
CREATE INDEX library_sources_entry ON library_sources(owner_id,entry_id);
