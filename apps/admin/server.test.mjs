import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { createAdminServer } from './server.mjs'

async function listen(t, server) {
  t.after(() => {
    server.closeAllConnections()
    return new Promise((resolve) => server.close(resolve))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}

test('serves the admin shell and exposes only known assets', async (t) => {
  const base = await listen(t, createAdminServer())
  const response = await fetch(base + '/admin')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/html/)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.match(await response.text(), /<html\b/i)

  assert.equal((await fetch(base + '/features.js')).status, 200)
  const head = await fetch(base + '/app.js', { method: 'HEAD' })
  assert.equal(head.status, 200)
  assert.match(head.headers.get('content-type'), /^text\/javascript/)
  assert.equal(await head.text(), '')

  assert.equal((await fetch(base + '/server.mjs')).status, 404)
  assert.equal((await fetch(base + '/', { method: 'POST' })).status, 405)
})

test('proxies API methods, auth, JSON, query parameters and status', async (t) => {
  let request
  const upstream = await listen(t, createServer(async (req, res) => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    request = {
      method: req.method,
      url: req.url,
      authorization: req.headers.authorization,
      payload: JSON.parse(Buffer.concat(chunks).toString())
    }
    res.writeHead(409, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ message: 'Plan exists' }))
  }))

  const base = await listen(t, createAdminServer(upstream + '/custom/api/'))
  const response = await fetch(base + '/api/admin/plans?name=Deep%20Focus', {
    method: 'PUT',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
    body: JSON.stringify({ displayName: 'Deep Focus' })
  })
  assert.equal(response.status, 409)
  assert.deepEqual(await response.json(), { message: 'Plan exists' })
  assert.deepEqual(request, {
    method: 'PUT',
    url: '/custom/api/admin/plans?name=Deep%20Focus',
    authorization: 'Bearer test-token',
    payload: { displayName: 'Deep Focus' }
  })
})

test('validates the configured upstream', () => {
  assert.throws(() => createAdminServer('file:///tmp/'), /ADMIN_API_URL/)
  assert.throws(() => createAdminServer('https://user:pass@example.test/api'), /ADMIN_API_URL/)
})
