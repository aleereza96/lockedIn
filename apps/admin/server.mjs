import { readFile } from 'node:fs/promises'
import { createServer, request as requestHttp } from 'node:http'
import { request as requestHttps } from 'node:https'
import { pathToFileURL } from 'node:url'

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/admin', ['index.html', 'text/html']],
  ['/admin/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/styles.css', ['styles.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/access.js', ['access.js', 'text/javascript']],
  ['/catalog.js', ['catalog.js', 'text/javascript']]
])

const hopHeaders = [
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade'
]

function forwardedHeaders(headers) {
  const forwarded = { ...headers }
  const connectionHeaders = headers.connection?.split(',') ?? []
  for (const name of [...hopHeaders, ...connectionHeaders]) {
    delete forwarded[name.trim().toLowerCase()]
  }
  return forwarded
}

function proxyApi(req, res, route, upstream) {
  const request = upstream.protocol === 'https:' ? requestHttps : requestHttp
  const headers = forwardedHeaders(req.headers)
  delete headers.host
  const path = upstream.pathname.replace(/\/$/, '') + route.pathname.slice(4) + route.search
  const proxy = request(upstream, { method: req.method, path, headers }, (response) => {
    res.writeHead(response.statusCode, forwardedHeaders(response.headers))
    response.on('error', () => res.destroy())
    response.pipe(res)
  })

  proxy.setTimeout(30_000, () => proxy.destroy())
  proxy.on('error', () => {
    if (res.headersSent) {
      res.destroy()
      return
    }
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ message: 'The lockedIn API is unavailable.' }))
  })
  res.on('close', () => proxy.destroy())
  req.pipe(proxy)
}

export function createAdminServer(apiUrl = 'http://127.0.0.1:3001/api') {
  const upstream = new URL(apiUrl)
  if (!['http:', 'https:'].includes(upstream.protocol) ||
      upstream.username || upstream.password || upstream.search || upstream.hash) {
    throw new Error('ADMIN_API_URL must be an HTTP(S) URL without credentials, a query or a fragment.')
  }

  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    let route
    try {
      route = new URL(req.url, 'http://localhost')
    } catch {
      res.writeHead(400).end('Invalid URL')
      return
    }

    if (route.pathname.startsWith('/api/')) {
      proxyApi(req, res, route, upstream)
      return
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }
    const asset = assets.get(route.pathname)
    if (!asset) {
      res.writeHead(404).end('Not found')
      return
    }

    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
    const [file, contentType] = asset
    if (contentType === 'text/html') {
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
      )
    }
    try {
      const content = await readFile(new URL(file, import.meta.url))
      res.writeHead(200, { 'Content-Type': contentType + '; charset=utf-8' })
      res.end(req.method === 'HEAD' ? undefined : content)
    } catch {
      res.writeHead(500).end('Unable to load admin UI')
    }
  })
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const host = process.env.ADMIN_HOST ?? '127.0.0.1'
  const port = Number(process.env.ADMIN_PORT ?? 3002)
  const server = createAdminServer(process.env.ADMIN_API_URL)
  server.listen(port, host, () => {
    const address = server.address()
    const urlHost = address.family === 'IPv6' ? '[' + host + ']' : host
    console.log('lockedIn admin is available at http://' + urlHost + ':' + address.port)
  })
}
