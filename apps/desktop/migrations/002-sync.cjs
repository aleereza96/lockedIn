// SQLite only allows constant defaults when adding a column to populated tables.
// Backfill in the migration transaction and replace the empty sentinel on INSERT.
// This avoids rebuilding tables, cascading deletes and resetting AUTOINCREMENT.
const uuid = `lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' ||
  substr(hex(randomblob(2)), 2) || '-' || substr('89ab', 1 + (random() & 3), 1) ||
  substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6)))`

function addMetadata(db, table, prefix = '') {
  const key = prefix + 'sync_id'
  const version = prefix + 'version'
  const valid = '????????-????-????-????-????????????'
  db.exec(`
    ALTER TABLE ${table} ADD COLUMN ${key} TEXT NOT NULL DEFAULT ''
      CHECK (${key} = '' OR (${key} GLOB '${valid}' AND length(replace(${key}, '-', '')) = 32
        AND replace(${key}, '-', '') NOT GLOB '*[^0-9a-f]*'));
    ALTER TABLE ${table} ADD COLUMN ${version} INTEGER NOT NULL DEFAULT 0
      CHECK (typeof(${version}) = 'integer' AND ${version} >= 0);
    ALTER TABLE ${table} ADD COLUMN ${prefix}deleted_at DATETIME;
    UPDATE ${table} SET ${key} = ${uuid};
    CREATE UNIQUE INDEX uq_${table}_${key} ON ${table} (${key});
    CREATE TRIGGER assign_${table}_${key} AFTER INSERT ON ${table}
      WHEN NEW.${key} = '' BEGIN
        UPDATE ${table} SET ${key} = ${uuid} WHERE id = NEW.id;
      END;
    CREATE TRIGGER guard_${table}_${key} BEFORE UPDATE OF ${key} ON ${table}
      WHEN OLD.${key} <> '' AND NEW.${key} IS NOT OLD.${key} BEGIN
        SELECT RAISE(ABORT, 'Immutable sync identity');
      END;
  `)
}

module.exports = function apply(db) {
  db.exec(`
    CREATE TABLE sync_tombstones (
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      entity_type TEXT NOT NULL,
      sync_id TEXT NOT NULL,
      version INTEGER NOT NULL CHECK (version >= 0),
      deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (owner_id, entity_type, sync_id)
    );
  `)
  for (const table of ['topics', 'edges', 'sessions', 'session_pauses', 'dump_items', 'reflections']) {
    addMetadata(db, table)
    const owner = table === 'session_pauses'
      ? '(SELECT "userId" FROM sessions WHERE id = OLD."sessionId")'
      : 'OLD."userId"'
    db.exec(`
      CREATE TRIGGER delete_${table}_sync BEFORE DELETE ON ${table}
        WHEN EXISTS (SELECT 1 FROM users WHERE id = ${owner}) BEGIN
          INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
            VALUES (${owner}, '${table}', OLD.sync_id, OLD.version) ON CONFLICT DO NOTHING;
        END;
    `)
  }
  addMetadata(db, 'sessions', 'note_')
  db.exec(`
    CREATE TRIGGER clear_session_note AFTER UPDATE OF notes ON sessions
      WHEN OLD.notes IS NOT NEW.notes BEGIN
        UPDATE sessions SET note_deleted_at = CASE
          WHEN NULLIF(NEW.notes, '') IS NOT NULL THEN NULL
          WHEN NULLIF(OLD.notes, '') IS NOT NULL THEN CURRENT_TIMESTAMP
          ELSE OLD.note_deleted_at END WHERE id = NEW.id;
      END;
    CREATE TRIGGER delete_session_children BEFORE DELETE ON sessions
      WHEN EXISTS (SELECT 1 FROM users WHERE id = OLD."userId") BEGIN
        INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
          SELECT OLD."userId", 'session_pauses', sync_id, version FROM session_pauses
          WHERE "sessionId" = OLD.id ON CONFLICT DO NOTHING;
        INSERT INTO sync_tombstones (owner_id, entity_type, sync_id, version)
          VALUES (OLD."userId", 'session_notes', OLD.note_sync_id, OLD.note_version)
          ON CONFLICT DO NOTHING;
      END;
  `)
}
