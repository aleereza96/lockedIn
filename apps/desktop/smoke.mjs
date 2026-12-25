import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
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
      'src-tauri/binaries/lockedin-node-' +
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
const dir = mkdtempSync(join(tmpdir(), 'lockedIn test-'))
async function launch(test) {
  const child = spawn(executable, ['sidecar.cjs', dir], {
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
let note, linked
const login = { username: 'demo', password: 'Testing!123' }
try {
  await launch(async (api) => {
    await api('/health')
    await api('/auth/register', { ...login, email: 'demo@example.com', confirmPassword: login.password })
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
  await launch(async (api) => {
    await api('/auth/me', undefined, undefined, 401)
    await api('/auth/login', login)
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
  })
  console.log('Desktop smoke test passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
