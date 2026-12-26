import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
import { once } from 'node:events'

const root = fileURLToPath(new URL('.', import.meta.url))
const cwd = resolve(root, process.env.LOCKEDIN_TEST_RUNTIME ?? 'src-tauri/runtime')
const suffix = process.platform === 'win32' ? '.exe' : ''
const executable = process.env.LOCKEDIN_TEST_NODE
  ? resolve(root, process.env.LOCKEDIN_TEST_NODE)
  : join(
      root,
      'src-tauri/binaries/intenti-node-' +
        execFileSync('rustc', ['--print', 'host-tuple'], { encoding: 'utf8' }).trim() +
        suffix,
    )
// Match the launcher's minimal environment. Unrelated server credentials or
// a global NODE_PATH must never make a broken desktop package pass.
const env = {}
if (process.platform === 'win32') {
  for (const key of ['SystemRoot', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA']) {
    if (process.env[key]) env[key] = process.env[key]
  }
}
const dir = mkdtempSync(join(tmpdir(), 'intenti test-'))
async function launch(test, dataDir = dir) {
  const child = spawn(executable, ['--require', join(root, 'smoke-offline.cjs'), 'sidecar.cjs', dataDir], {
    cwd,
    env,
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'inherit'],
    timeout: 30000,
  })
  const exit = once(child, 'exit')
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  async function api(path, body, query, expected, method = body ? 'POST' : 'GET') {
    child.stdin.write(JSON.stringify({ path, method, body, query }) + '\n')
    for (;;) {
      const { value, done } = await lines.next()
      assert(!done, 'Sidecar terminated at ' + path)
      if (!value.startsWith('LOCKEDIN ')) {
        console.error(value)
        continue
      }
      const { status, data } = JSON.parse(value.slice(9))
      assert(
        expected ? status === expected : status >= 200 && status < 300,
        path + ' ' + status + ' ' + JSON.stringify(data),
      )
      assert(!data?.payload?.token)
      return data?.payload
    }
  }
  try {
    await test(api)
  } finally {
    child.stdin.end()
    assert.equal((await exit)[0], 0)
  }
}
// Read only after shutdown. Use the same binary and SQLite addon as the package.
function identities(dataDir = dir) {
  return JSON.parse(execFileSync(executable, ['-e', `
    const Database = require('better-sqlite3')
    const db = new Database(process.argv[1], { readonly: true })
    const rows = db.prepare("SELECT sync_id, owner_id, entry_id FROM library_bookmarks WHERE deleted_at IS NULL UNION ALL SELECT sync_id, owner_id, entry_id FROM library_sources WHERE deleted_at IS NULL").all()
    db.close()
    console.log(JSON.stringify(rows))
  `, join(dataDir, 'lockedIn.db')], { cwd, env, encoding: 'utf8' }))
}
let note, linked
// Match the hosted accounts test email but use a different local password.
const email = 'learner@example.com'
const login = { username: 'demo', password: 'Testing!123' }
try {
  await launch(async (api) => {
    await api('/health')
    await api('/auth/register', { ...login, email, confirmPassword: login.password })
    await api('/auth/me')
    assert.deepEqual(await api('/features'), {})
    await api('/features/reflection-count', undefined, undefined, 403)
    await api('/plans/1', {})
    await api('/topics', { label: 'Math' })
    await api('/sessions/start', { topicId: 1, targetSecs: 600 })
    await api('/sessions/notes', { sessionId: 1, notes: 'Integral notes' }, undefined, undefined, 'PUT')
    await api('/dumps', { sessionId: 1, type: 'save', body: 'Review limits' })
    for (const action of ['pause', 'resume', 'stop']) await api('/sessions/' + action, { sessionId: 1 })
    await api('/reflections', { sessionId: 1, body: 'More practice' })
    const calendar = await api('/sessions/activity', undefined, { timeZone: 'Asia/Tehran' })
    assert.ok(calendar.unfinished.every(n => n === 0))
    assert.equal((await api('/sessions', undefined, { status: 'completed' })).count, 1)
    assert.equal((await api('/sessions', undefined, { status: 'saved' })).count, 0)
    const library = await api('/library', undefined, { q: 'Integral' })
    assert.equal(library.total, 1)
    linked = await api('/library/' + library.items[0].id)
    linked = await api('/library/' + linked.id, { revision: linked.revision, body: 'Integral notes', title: 'Calculus', sources: [{ url: 'https://example.org/math' }] }, undefined, undefined, 'PUT')
    note = await api('/library', { body: 'Independent idea', sources: [] })
    await api('/library/' + note.id + '/bookmark', { saved: true }, undefined, undefined, 'PUT')
    await api('/auth/logout', {})
    await api('/auth/me', undefined, undefined, 401)
  })
  const before = identities()
  assert.equal(before.length, 2)
  assert.equal(new Set(before.map(row => row.sync_id)).size, 2)
  for (const row of before) {
    assert.match(row.sync_id, /^[0-9a-f-]{36}$/)
    assert.equal(row.owner_id, 1)
  }
  assert.equal(before[0].entry_id, note.id)
  assert.equal(before[1].entry_id, linked.id)
  assert.equal(before[1].sync_id, linked.sources[0].id)
  await launch(async (api) => {
    await api('/auth/me', undefined, undefined, 401)
    await api('/auth/login', { username: email, password: 'StudyPass123!' }, undefined, 401)
    await api('/auth/login', { username: email, password: login.password })
    const saved = await api('/library', undefined, { saved: '1' })
    assert.equal(saved.items[0].id, note.id)
    assert.equal(saved.items[0].sessionId, null)
    assert.equal((await api('/library/' + linked.id)).sources[0].id, linked.sources[0].id)
    assert.equal((await api('/library', undefined, { q: 'example.org' })).total, 1)
    const topics = await api('/topics', undefined, { keyword: 'math' })
    assert(JSON.stringify(topics).includes('Math'))
    assert.equal((await api('/sessions/1')).notes, 'Integral notes')
    assert.equal((await api('/reflections/session/1')).body, 'More practice')
    assert(JSON.stringify(await api('/dumps/1')).includes('Review limits'))
    for (const saved of [false, true]) {
      await api('/library/' + note.id + '/bookmark', { saved }, undefined, undefined, 'PUT')
    }
    await api('/auth/logout', {})
    await api('/auth/register', { ...login, username: 'other', email: 'other@example.com', confirmPassword: login.password })
    assert.equal((await api('/library', undefined, { saved: '1' })).total, 0)
    for (const id of [note.id, linked.id]) await api('/library/' + id, undefined, undefined, 404)
  })
  assert.deepEqual(identities(), before)
  // Rehearse a cold backup and restore into a new profile, never over live data.
  const recovery = mkdtempSync(join(tmpdir(), 'intenti-recovery-'))
  try {
    const backup = join(recovery, 'backup')
    const restored = join(recovery, 'restored')
    cpSync(dir, backup, { recursive: true })
    cpSync(backup, restored, { recursive: true })
    await launch(async (api) => {
      await api('/auth/login', login)
      assert.equal((await api('/sessions/1')).notes, 'Integral notes')
      assert.equal((await api('/library/' + note.id)).body, 'Independent idea')
      assert.equal((await api('/library/' + linked.id)).sources[0].url, 'https://example.org/math')
      assert.equal((await api('/library', undefined, { saved: '1' })).items[0].id, note.id)
    }, restored)
    assert.deepEqual(identities(restored), before)
  } finally {
    rmSync(recovery, { recursive: true, force: true })
  }
  console.log('Desktop smoke test passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
