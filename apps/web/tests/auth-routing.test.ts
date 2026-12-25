import { beforeEach, describe, expect, it, vi } from 'vitest'
const { auth } = vi.hoisted(() => ({ auth: { user: { value: null as { plan: { id: number } | null } | null }, pending: { value: false }, restore: vi.fn() } }))
vi.mock('../app/composables/auth/useAuth', () => ({ useAuth: () => auth }))
interface Route { path: string; fullPath: string; query: Record<string, string>; meta: { guestOnly?: boolean } }
let guard: (route: Route) => Promise<unknown>
const route = (path: string, query: Record<string, string> = {}, guestOnly = false): Route => ({ path, fullPath: path, query, meta: { guestOnly } })
beforeEach(async () => {
  auth.user.value = null; auth.pending.value = false; auth.restore.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('defineNuxtRouteMiddleware', (fn: unknown) => fn)
  vi.stubGlobal('navigateTo', (target: unknown) => target)
  guard = (await import('../app/middleware/auth.global')).default as unknown as typeof guard
})
describe('account-backed route gates', () => {
  it.each(['forgot-password', 'reset-password', 'request-verification', 'verify-email'])('keeps %s web-only', async page => {
    const target = route('/auth/' + page)
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { desktop: false } }))
    expect(await guard(target)).toBeUndefined()
    vi.stubGlobal('useRuntimeConfig', () => ({ public: { desktop: true } }))
    expect(await guard(target)).toBe('/auth/login')
  })
  it('prevents competing navigation while authentication is changing', async () => {
    auth.pending.value = true
    expect(await guard(route('/auth/register', {}, true))).toBe(false)
    expect(auth.restore).not.toHaveBeenCalled()
  })
  it('preserves a protected deep link through login', async () => expect(await guard(route('/session/42'))).toEqual({ path: '/auth/login', query: { returnTo: '/session/42' } }))
  it('permits public authentication screens when signed out', async () => expect(await guard(route('/auth/register', {}, true))).toBeUndefined())
  it('requires plan selection for authenticated users without a plan', async () => {
    auth.user.value = { plan: null }
    expect(await guard(route('/session/42'))).toBe('/onboarding?returnTo=%2Fsession%2F42')
    expect(await guard(route('/onboarding'))).toBeUndefined()
  })
  it('skips completed onboarding and guest screens using the requested destination', async () => {
    auth.user.value = { plan: { id: 1 } }
    expect(await guard(route('/onboarding'))).toBe('/map')
    expect(await guard(route('/auth/login', { returnTo: '/map?topic=1' }, true))).toBe('/map?topic=1')
  })
  it('shows connection recovery instead of redirecting to login on an outage', async () => {
    auth.user.value = { plan: { id: 1 } }; auth.restore.mockRejectedValue(new Error('offline'))
    expect(await guard(route('/map'))).toEqual({ path: '/connection', query: { returnTo: '/map' } })
    expect(auth.user.value?.plan?.id).toBe(1)
    expect(await guard(route('/connection'))).toBeUndefined()
  })
})

it('serves the public page on web only and preserves returning account routes', async () => {
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { desktop: false } }))
  expect(await guard(route('/'))).toBeUndefined()
  auth.user.value = { plan: { id: 1 } }
  expect(await guard(route('/'))).toBe('/map')
  auth.user.value = null
  auth.restore.mockRejectedValueOnce(new Error('offline'))
  expect(await guard(route('/'))).toBeUndefined()
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { desktop: true } }))
  expect(await guard(route('/'))).toMatchObject({ path: '/auth/login' })
})
