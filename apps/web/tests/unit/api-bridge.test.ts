import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'

interface TestEvent {
  path: string
  method: string
  headers: Record<string, string>
  cookie?: string
  body?: unknown
}
const upstreamFetch = Object.assign(vi.fn(), { raw: vi.fn() })
const setCookieMock = vi.fn()
const deleteCookieMock = vi.fn()
const statusMock = vi.fn()
let handler: (event: H3Event) => unknown
function event(path: string, method = 'GET', extra: Partial<TestEvent> = {}): H3Event {
  return { path, method, headers: {}, ...extra } as unknown as H3Event
}

beforeEach(async () => {
  vi.resetAllMocks()
  vi.stubGlobal('defineEventHandler', (value: unknown) => value)
  vi.stubGlobal('useRuntimeConfig', () => ({ apiBase: 'http://backend:3001' }))
  vi.stubGlobal('getMethod', (value: TestEvent) => value.method)
  vi.stubGlobal('getHeader', (value: TestEvent, key: string) => value.headers[key])
  vi.stubGlobal('getRequestURL', (value: TestEvent) => new URL(value.path, 'https://lockedin.test'))
  vi.stubGlobal('setResponseHeader', vi.fn())
  vi.stubGlobal('setResponseStatus', statusMock)
  vi.stubGlobal('setCookie', setCookieMock)
  vi.stubGlobal('deleteCookie', deleteCookieMock)
  vi.stubGlobal('getCookie', (value: TestEvent) => value.cookie)
  vi.stubGlobal('readBody', (value: TestEvent) => Promise.resolve(value.body))
  vi.stubGlobal('readRawBody', (value: TestEvent) => Promise.resolve(JSON.stringify(value.body)))
  vi.stubGlobal('createError', (value: object) => Object.assign(new Error('Bridge request failed'), value))
  vi.stubGlobal('$fetch', upstreamFetch)
  handler = (await import('../../server/api/[...path]')).default
})
afterEach(() => vi.unstubAllGlobals())

const user = { id: '1', username: 'student', email: 'student@example.test', plan: null, avgSessionSecs: 0, totalSessions: 0 }

describe('server authentication bridge', () => {
  it('normalizes connection failures without exposing upstream details', async () => {
    upstreamFetch.raw.mockRejectedValue(new Error('upstream connection failed'))
    await expect(handler(event('/api/auth/me'))).rejects.toMatchObject({ statusCode: 503, statusMessage: 'API temporarily unavailable' })
  })
  it.each(['/api/auth/login', '/api/auth/register/'])('strips bearer credentials and sets a secure HttpOnly cookie for %s', async (path) => {
    upstreamFetch.mockResolvedValue({ payload: { user, permissions: ['topics.read'], token: { accessToken: 'server-secret' } }, timestamp: 5 })
    const request = event(path, 'POST', { headers: { origin: 'https://lockedin.test' }, body: { username: 'student', password: 'secret' } })
    const result = await handler(request)
    expect(result).toEqual({ payload: { user, permissions: ['topics.read'] }, timestamp: 5 })
    expect(JSON.stringify(result)).not.toContain('server-secret')
    expect(setCookieMock).toHaveBeenCalledWith(request, 'lockedin_session', 'server-secret', { httpOnly: true, secure: true, sameSite: 'lax', path: '/' })
    expect(upstreamFetch).toHaveBeenCalledWith(`http://backend:3001${path}`, expect.objectContaining({ retry: 0, method: 'POST' }))
  })

  it('uses only the cookie bearer and does not forward browser credentials or Set-Cookie', async () => {
    upstreamFetch.raw.mockResolvedValue({ status: 200, _data: { payload: [], timestamp: 1 }, headers: new Headers({ 'set-cookie': 'untrusted=1' }) })
    const request = event('/api/topics?page=2', 'GET', { cookie: 'cookie-token', headers: { authorization: 'Bearer browser-token', cookie: 'private=secret' } })
    await handler(request)
    expect(upstreamFetch.raw).toHaveBeenCalledWith('http://backend:3001/api/topics?page=2', expect.objectContaining({ headers: { 'content-type': 'application/json', authorization: 'Bearer cookie-token' }, retry: 0 }))
    expect(setCookieMock).not.toHaveBeenCalled()
  })

  it('does not forward browser Authorization when no session cookie exists', async () => {
    upstreamFetch.raw.mockResolvedValue({ status: 401, _data: { statusCode: 401, message: 'Unauthorized' } })
    await handler(event('/api/topics', 'GET', { headers: { authorization: 'Bearer browser-token' } }))
    expect(upstreamFetch.raw.mock.calls[0]?.[1].headers).toEqual({ 'content-type': 'application/json' })
    expect(statusMock).toHaveBeenCalledWith(expect.anything(), 401)
  })

  it.each([
    { origin: 'https://attacker.test' },
    { 'sec-fetch-site': 'cross-site' },
  ])('rejects cross-origin mutations before contacting upstream', async (headers) => {
    await expect(handler(event('/api/sessions/start', 'POST', { headers }))).rejects.toMatchObject({ statusCode: 403 })
    expect(upstreamFetch).not.toHaveBeenCalled()
    expect(upstreamFetch.raw).not.toHaveBeenCalled()
  })

  it('clears local authentication on logout when the upstream token has expired', async () => {
    upstreamFetch.mockRejectedValue({ statusCode: 401 })
    const request = event('/api/auth/logout', 'POST', { cookie: 'expired-token' })
    await expect(handler(request)).resolves.toMatchObject({ payload: true })
    expect(deleteCookieMock).toHaveBeenCalledWith(request, 'lockedin_session', expect.objectContaining({ httpOnly: true, path: '/' }))
  })

  it('preserves upstream status and JSON validation errors', async () => {
    const error = { statusCode: 400, message: ['label should not be empty'], timestamp: 1, path: '/api/topics' }
    upstreamFetch.raw.mockResolvedValue({ status: 400, _data: error })
    const request = event('/api/topics', 'POST', { cookie: 'token', body: { label: '' } })
    await expect(handler(request)).resolves.toEqual(error)
    expect(statusMock).toHaveBeenCalledWith(request, 400)
  })

  it('rejects unexpected authentication payloads instead of leaking tokens', async () => {
    upstreamFetch.raw.mockResolvedValue({ status: 200, _data: { payload: { token: { accessToken: 'secret' } }, timestamp: 1 } })
    await expect(handler(event('/api/alternate-auth'))).rejects.toMatchObject({ statusCode: 502 })
  })
})
