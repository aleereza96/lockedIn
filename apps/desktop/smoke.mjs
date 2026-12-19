import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { once } from 'node:events'

const dir = mkdtempSync(join(tmpdir(), 'lockedin-test-'))
async function launch(test) {
  const cwd = new URL(process.env.LOCKEDIN_TEST_RUNTIME ?? './src-tauri/runtime/', import.meta.url)
  const child = spawn('./node', ['sidecar.cjs', dir], { cwd, stdio: ['pipe','pipe','inherit'], timeout: 30000 })
  const exit = once(child, 'exit')
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  async function api(path, body, query, expected) {
    child.stdin.write(JSON.stringify({ path, method: body ? 'POST' : 'GET', body, query }) + '\n')
    for (;;) {
      const { value, done } = await lines.next()
      assert(!done, 'Sidecar terminated at ' + path)
      if (!value.startsWith('LOCKEDIN ')) { console.error(value); continue }
      const { status, data } = JSON.parse(value.slice(9))
      assert(expected ? status === expected : status >= 200 && status < 300, path + ' ' + status + ' ' + JSON.stringify(data))
      assert(!data?.payload?.token)
      return data?.payload
    }
  }
  try { await test(api) } finally { child.stdin.end(); assert.equal((await exit)[0], 0) }
}
const login = { username: 'demo', password: 'Testing!123' }
try {
  await launch(async api => {
    await api('/health')
    await api('/auth/register', { ...login, email: 'demo@example.com', confirmPassword: login.password })
    await api('/auth/me')
    await api('/plans/1', {})
    await api('/topics', { label: 'Math' })
    await api('/sessions/start', { topicId: 1, targetSecs: 600 })
    for (const action of ['pause','resume','stop']) await api('/sessions/' + action, { sessionId: 1 })
    await api('/sessions/activity', undefined, { timeZone: 'Asia/Tehran' })
    await api('/auth/logout', {})
    await api('/auth/me', undefined, undefined, 401)
  })
  await launch(async api => {
    await api('/auth/login', login)
    const topics = await api('/topics', undefined, { keyword: 'math' })
    assert(JSON.stringify(topics).includes('Math'))
    await api('/sessions/1')
  })
  console.log('Desktop smoke test passed')
} finally { rmSync(dir, { recursive: true, force: true }) }
