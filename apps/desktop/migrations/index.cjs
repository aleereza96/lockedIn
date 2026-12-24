const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const migrations = [
  db => db.exec(readFileSync(join(__dirname, '001.sql'), 'utf8')),
  require('./002-sync.cjs'),
  db => db.exec(readFileSync(join(__dirname, "003-library.sql"), "utf8")),
]

module.exports = function migrate(db) {
  db.transaction(() => {
    const version = db.pragma('user_version', { simple: true })
    if (version < 0 || version > migrations.length) throw new Error('Unsupported lockedIn database version')
    for (const apply of migrations.slice(version)) apply(db)
    if (version !== migrations.length) db.pragma('user_version = ' + migrations.length)
  }).immediate()
}
