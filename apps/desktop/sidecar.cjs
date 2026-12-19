// The renderer can only send API requests over the parent process's pipes.
// Credentials stay in this process and expire when the application closes.
const { randomBytes } = require('node:crypto')
const { createInterface } = require('node:readline')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const Database = require('better-sqlite3')

process.umask(0o077)
process.env.LOCKEDIN_DESKTOP = '1'
process.env.TOKEN_SECRET = randomBytes(32).toString('hex')
process.env.LOG_LEVEL = 'error'
process.env.DB_NAME = join(process.argv[2], 'lockedIn.db')

function migrate() {
  const db = new Database(process.env.DB_NAME)
  try {
    db.transaction(() => {
      const files = ['001.sql']
      const version = db.pragma('user_version', { simple: true })
      if (version > files.length) throw new Error('Database requires a newer lockedIn version')
      for (const file of files.slice(version)) {
        db.exec(readFileSync(join(__dirname, 'migrations', file), 'utf8'))
      }
      db.pragma('user_version = ' + files.length)
    }).immediate()
  } finally {
    db.close()
  }
}

async function main() {
  migrate()
  const { NestFactory } = require('@nestjs/core')
  const { DataSource } = require('typeorm')
  const { AppModule } = require('./dist/app/app.module')
  const { seedPlans } = require('./dist/app/common/database/seed-plans')
  const { SessionExpiryService } = require('./dist/app/modules/sessions/session-expiry.service')
  const app = await NestFactory.create(AppModule, { logger: ['error'] })
  const secret = randomBytes(32).toString('hex')
  app.use((req, res, next) => {
    if (req.headers['x-desktop-key'] !== secret) return res.sendStatus(403)
    next()
  })
  app.setGlobalPrefix('api')
  await seedPlans(app.get(DataSource))
  await app.listen(0, '127.0.0.1')
  const base = await app.getUrl()
  let token
  async function request({ path, method = 'GET', query, body }) {
    if (!/^\/[a-zA-Z0-9_/-]+$/.test(path) || !['GET','POST','PUT','DELETE'].includes(method))
      return { status: 400 }
    if (path.startsWith('/auth/') && !['/auth/register','/auth/login','/auth/me','/auth/logout'].includes(path))
      return { status: 503 }
    const url = new URL('/api' + path, base)
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value != null) url.searchParams.set(key, String(value))
    }
    const headers = { 'x-desktop-key': secret, 'content-type': 'application/json' }
    if (token) headers.authorization = 'Bearer ' + token
    const response = await fetch(url, {
      method, headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(15000)
    })
    if (path === '/auth/logout' && (response.ok || response.status === 401)) {
      token = undefined
      return { status: 200, data: { payload: true, timestamp: Date.now() } }
    }
    const data = await response.json()
    if (response.ok && ['/auth/register','/auth/login'].includes(path)) {
      token = data.payload.token.accessToken
      delete data.payload.token
    }
    if (data?.payload?.token) return { status: 502 }
    return { status: response.status, data }
  }

  // SQLite has a single connection. Never interleave independent transactions.
  let pending = Promise.resolve()
  const expiry = app.get(SessionExpiryService)
  const sweep = () => { pending = pending.then(() => expiry.run()).catch(console.error) }
  sweep()
  const timer = setInterval(sweep, 60000)
  const input = createInterface({ input: process.stdin })
  for await (const line of input) {
    pending = pending.then(() => request(JSON.parse(line))).catch(error => {
      console.error(error)
      return { status: 503 }
    })
    const result = await pending
    process.stdout.write('LOCKEDIN ' + JSON.stringify(result) + '\n')
  }
  clearInterval(timer)
  await pending
  await app.close()
}
main().catch(error => { console.error(error); process.exit(1) })
