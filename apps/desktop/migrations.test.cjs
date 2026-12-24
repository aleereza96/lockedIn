const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync, mkdtempSync, rmSync } = require('node:fs')
const { join } = require('node:path')
const { tmpdir } = require('node:os')
const Database = require('better-sqlite3')
const migrate = require('./migrations/index.cjs')
const verify = require('../../database/sync-contract.cjs')
const initial = readFileSync(join(__dirname, 'migrations/001.sql'), 'utf8')

for (const populated of [false, true]) {
  test(populated ? 'upgrade existing SQLite file' : 'fresh SQLite file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'intenti-migrations-'))
    const path = join(dir, 'test.db')
    let db = new Database(path)
    try {
      if (populated) db.exec(initial + '\nPRAGMA user_version=1;')
      await verify({
        populated,
        exec: sql => db.exec(sql),
        rows: sql => db.prepare(sql).all(),
        upgrade() {
          db.close()
          db = new Database(path)
          migrate(db)
          assert.equal(db.pragma('user_version', { simple: true }), 3)
          assert.deepEqual(db.pragma('foreign_key_check'), [])
        },
      })
    } finally {
      db.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
}

test('failed SQLite upgrades roll back all metadata and the schema version', () => {
  const db = new Database(':memory:')
  try {
    db.exec(initial + '\nPRAGMA user_version=1; ALTER TABLE reflections ADD COLUMN version INTEGER;')
    assert.throws(() => migrate(db), /duplicate column/)
    assert.equal(db.pragma('user_version', { simple: true }), 1)
    assert(!db.pragma('table_info(topics)').some(column => column.name === 'sync_id'))
    db.pragma('user_version=99')
    assert.throws(() => migrate(db), /Unsupported/)
  } finally {
    db.close()
  }
})
