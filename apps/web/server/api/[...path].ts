import { isAuth } from '../../app/utils/api/validation'
import { isRecord } from '../../app/utils/api/errors'

const tokenCookie = 'lockedin_session'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const method = getMethod(event)
  const path = event.path.split('?')[0]?.replace(/\/+$/, '')
  // Cookie-based authentication requires same-origin mutations. Browsers send
  // Origin for fetch mutations; server-to-server callers may omit it.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const origin = getHeader(event, 'origin')
    if ((origin && origin !== getRequestURL(event).origin) || getHeader(event, 'sec-fetch-site') === 'cross-site') {
      throw createError({ statusCode: 403, statusMessage: 'Cross-origin request rejected' })
    }
  }
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const cookieOptions = { httpOnly: true, secure: getRequestURL(event).protocol === 'https:', sameSite: 'lax' as const, path: '/' }
  const upstream = `${config.apiBase.replace(/\/$/, '')}${event.path}`
  if (method === 'POST' && (path === '/api/auth/login' || path === '/api/auth/register')) {
    try {
      const response: unknown = await $fetch(upstream, { method: 'POST', body: await readBody(event), retry: 0, timeout: 10000 })
      if (!isRecord(response) || typeof response.timestamp !== 'number' || !isAuth(response.payload) || !isRecord(response.payload) || !isRecord(response.payload.token) || typeof response.payload.token.accessToken !== 'string') {
        throw createError({ statusCode: 502, statusMessage: 'Invalid authentication response' })
      }
      setCookie(event, tokenCookie, response.payload.token.accessToken, cookieOptions)
      return { payload: { user: response.payload.user, permissions: response.payload.permissions }, timestamp: response.timestamp }
    } catch (error: unknown) {
      // Never forward upstream response bodies containing tokens or credentials.
      const status = isRecord(error) && typeof error.statusCode === 'number' ? error.statusCode : 502
      const data = isRecord(error) && isRecord(error.data) ? error.data : undefined
      throw createError({ statusCode: status, statusMessage: status === 401 ? 'Authentication failed' : 'Authentication request failed', data: data ? { message: data.message } : undefined })
    }
  }
  const token = getCookie(event, tokenCookie)
  // Browser requests use the HttpOnly cookie; never forward client cookies upstream.
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (token) headers.authorization = `Bearer ${token}`
  if (method === 'POST' && path === '/api/auth/logout') {
    try {
      const response = await $fetch(upstream, { method: 'POST', headers, retry: 0, timeout: 10000 })
      deleteCookie(event, tokenCookie, cookieOptions)
      return response
    } catch (error: unknown) {
      // Expired tokens must still allow a local logout.
      if (isRecord(error) && error.statusCode === 401) {
        deleteCookie(event, tokenCookie, cookieOptions)
        return { payload: true, timestamp: Date.now() }
      }
      throw createError({ statusCode: isRecord(error) && typeof error.statusCode === 'number' ? error.statusCode : 503, statusMessage: 'Sign out temporarily unavailable' })
    }
  }
  // Forward only the authorization we own, never client cookies or upstream
  // Set-Cookie headers. Preserve API status and JSON error envelopes.
  const response = await $fetch.raw(upstream, {
    method,
    headers,
    body: ['GET', 'HEAD'].includes(method) ? undefined : await readRawBody(event),
    retry: 0,
    timeout: 10000,
    ignoreResponseError: true,
  }).catch(() => { throw createError({ statusCode: 503, statusMessage: 'API temporarily unavailable' }) })
  // Defense in depth: no alternate upstream route may return a bearer token.
  const data: unknown = response._data
  if (isRecord(data) && isRecord(data.payload) && 'token' in data.payload) {
    throw createError({ statusCode: 502, statusMessage: 'Unexpected authentication response' })
  }
  setResponseStatus(event, response.status)
  return response._data
})
