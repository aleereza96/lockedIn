// Exercise identical data and invariants on PostgreSQL and SQLite.
const assert = require('node:assert/strict')
const tables = ['topics', 'edges', 'sessions', 'session_pauses', 'dump_items', 'reflections']
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const fixture = `
  INSERT INTO users (username,email,password) VALUES ('demo','demo@example.org','hash');
  INSERT INTO topics (label,"userId") VALUES ('Typography',1),('Design',1);
  INSERT INTO edges ("userId",from_topic_id,to_topic_id) VALUES (1,1,2);
  INSERT INTO sessions ("userId","topicId",started_at,target_secs,notes)
    VALUES (1,1,CURRENT_TIMESTAMP,600,'Résumé ✦');
  INSERT INTO session_pauses ("sessionId",paused_at) VALUES (1,CURRENT_TIMESTAMP);
  INSERT INTO dump_items ("userId","sessionId",body,type) VALUES (1,1,'Idea','save');
  INSERT INTO reflections ("userId","sessionId",body) VALUES (1,1,'Reflection');
`

module.exports = async function verify({ exec, rows, upgrade, populated }) {
  const snapshot = async () => Promise.all(tables.map(t => rows('SELECT * FROM ' + t + ' ORDER BY id')))
  if (populated) await exec(fixture)
  const before = populated ? await snapshot() : tables.map(() => [])
  await upgrade()
  if (!populated) await exec(fixture)
  const migrated = await snapshot()
  const seen = new Set()
  function checkId(id) {
    assert.match(id, uuid)
    assert(!seen.has(id))
    seen.add(id)
  }
  for (const [i, records] of migrated.entries()) {
    assert.equal(records.length, i === 0 ? 2 : 1)
    for (const [j, record] of records.entries()) {
      for (const [field, value] of Object.entries(before[i][j] ?? {}))
        assert.deepEqual(record[field], value, tables[i] + '.' + field)
      checkId(record.sync_id)
      assert.equal(record.version, 0)
      assert.equal(record.deleted_at, null)
    }
  }
  const session = migrated[2][0]
  checkId(session.note_sync_id)
  assert.equal(session.note_version, 0)
  assert.equal(session.note_deleted_at, null)
  await upgrade()
  assert.deepEqual(await snapshot(), migrated)
  const reject = sql => assert.rejects(async () => exec(sql))
  await reject("UPDATE topics SET sync_id = '11111111-1111-4111-8111-111111111111'")
  await reject("UPDATE sessions SET note_sync_id = '11111111-1111-4111-8111-111111111111'")
  await reject('UPDATE sessions SET version = -1')
  await reject('UPDATE topics SET sync_id = NULL')
  await reject(`INSERT INTO topics (label,"userId",sync_id) SELECT 'Copy',1,sync_id FROM topics WHERE id=1`)
  await exec(`INSERT INTO topics (label,"userId") VALUES ('New',1)`)
  checkId((await rows("SELECT sync_id FROM topics WHERE label='New'"))[0].sync_id)
  await exec("UPDATE sessions SET notes='', version=3, note_version=2")
  const cleared = (await rows('SELECT note_deleted_at FROM sessions'))[0].note_deleted_at
  assert(cleared)
  await exec('UPDATE sessions SET notes=NULL')
  assert.deepEqual((await rows('SELECT note_deleted_at FROM sessions'))[0].note_deleted_at, cleared)
  await exec("UPDATE sessions SET notes='Edited'")
  await upgrade()
  const [edited] = await rows('SELECT * FROM sessions')
  assert.equal(edited.note_sync_id, session.note_sync_id)
  assert.equal(edited.notes, 'Edited')
  assert.equal(edited.note_deleted_at, null)
  assert.equal(edited.note_version, 2)
  assert.equal(edited.version, 3)
  await exec('DELETE FROM sessions WHERE id=1')
  const deleted = await rows('SELECT * FROM sync_tombstones')
  assert.equal(deleted.length, 5)
  for (const [name, id, version] of [
    ['sessions', session.sync_id, 3], ['session_notes', session.note_sync_id, 2],
    ['session_pauses', migrated[3][0].sync_id, 0], ['dump_items', migrated[4][0].sync_id, 0],
    ['reflections', migrated[5][0].sync_id, 0],
  ]) {
    const marker = deleted.find(row => row.entity_type === name)
    assert.equal(marker.sync_id, id)
    assert.equal(marker.owner_id, 1)
    assert.equal(marker.version, version)
    assert(marker.deleted_at)
  }
  await exec('DELETE FROM edges WHERE id=1; DELETE FROM topics WHERE id=1')
  await upgrade()
  const markers = await rows('SELECT * FROM sync_tombstones')
  assert.equal(markers.length, 7)
  for (const i of [0, 1]) {
    assert.equal(markers.find(row => row.entity_type === tables[i]).sync_id, migrated[i][0].sync_id)
  }
  await exec('DELETE FROM users WHERE id=1')
  assert.equal((await rows('SELECT * FROM sync_tombstones')).length, 0)
}
