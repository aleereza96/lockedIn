import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { ref, computed } from 'vue'
import { useAccountRecovery } from '../app/composables/auth/useAccountRecovery'
import { normalizeApiError } from '../app/utils/api/errors'
vi.mock('../app/composables/auth/useAuth', () => ({ useAuth: () => ({ logout: async () => {}, clear: () => {} }) }))
vi.mock('../app/stores/auth.store', () => ({ useAuthStore: () => ({ generation: 0 }) }))
describe('account recovery forms', () => {
 let mounted: (() => void)[], disposed: (() => void)[]
 const resetPassword = vi.fn(), verifyEmail = vi.fn(), requestPasswordReset = vi.fn()
 beforeEach(() => {
  mounted = []; disposed = []; vi.clearAllMocks()
  for (const [name, value] of Object.entries({ ref, computed, onMounted: (fn: () => void) => mounted.push(fn), onScopeDispose: (fn: () => void) => disposed.push(fn), useI18n: () => ({ t: (key: string) => key }), useNuxtApp: () => ({ $repositories: { auth: { resetPassword, verifyEmail, requestPasswordReset } } }) })) vi.stubGlobal(name, value)
 })
 afterEach(() => vi.unstubAllGlobals())
 it('captures fragment links and removes the secret from the visible URL', () => {
  const replaceState = vi.fn(), token = 'a'.repeat(64)
  vi.stubGlobal('window', { location: { hash: `#token=${token}`, pathname: '/auth/reset-password', search: '' }, history: { state: { test: true }, replaceState } })
  const form = useAccountRecovery('reset-password'); mounted.forEach(fn => fn())
  expect(form.validToken.value).toBe(true)
  expect(replaceState).toHaveBeenCalledWith({ test: true }, '', '/auth/reset-password')
  disposed.forEach(fn => fn()); expect(form.validToken.value).toBe(false)
 })
 it('rejects weak or mismatched passwords and submits strong credentials once', async () => {
  vi.stubGlobal('window', { location: { hash: `#token=${'b'.repeat(64)}`, pathname: '/auth/reset-password', search: '' }, history: { replaceState: vi.fn() } })
  const form = useAccountRecovery('reset-password'); mounted.forEach(fn => fn())
  form.password.value = 'weak'; form.confirmation.value = 'weak'; await form.submit(); expect(resetPassword).not.toHaveBeenCalled()
  form.password.value = 'NewPass123!'; form.confirmation.value = 'Different123!'; await form.submit(); expect(resetPassword).not.toHaveBeenCalled()
  form.confirmation.value = form.password.value; resetPassword.mockResolvedValue(true)
  await form.submit(); await form.submit(); expect(resetPassword).toHaveBeenCalledTimes(1)
  expect(form.password.value).toBe(''); expect(form.validToken.value).toBe(false)
 })
 it('does not consume malformed links or run verification automatically', async () => {
  vi.stubGlobal('window', { location: { hash: '#token=invalid', pathname: '/auth/verify-email', search: '' }, history: { replaceState: vi.fn() } })
  const form = useAccountRecovery('verify-email'); mounted.forEach(fn => fn())
  expect(verifyEmail).not.toHaveBeenCalled(); expect(await form.submit()).toBe(false)
 })
 it('preserves request input after failure and exposes throttling distinctly', async () => {
  const form = useAccountRecovery('forgot-password'); form.email.value = 'me@example.com'
  requestPasswordReset.mockRejectedValue({ statusCode: 429 }); await form.submit()
  expect(form.email.value).toBe('me@example.com'); expect(form.error.value).toBe('errors.throttled')
  expect(normalizeApiError({ statusCode: 429 }).kind).toBe('throttled')
 })
})
