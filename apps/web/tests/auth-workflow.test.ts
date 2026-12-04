import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { useAuth } from '../app/composables/auth/useAuth'
import { useAuthStore } from '../app/stores/auth.store'
import { useTopicsStore } from '../app/stores/topics.store'
import { createAuthRuntime } from '../app/utils/auth/runtime'
import { ApiError } from '../app/utils/api/errors'
const user = { id: '1', username: 'learner', email: 'learner@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 }
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (error: unknown) => void; const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
const api = { me: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn() }
beforeEach(() => {
  vi.resetAllMocks(); setActivePinia(createPinia())
  const runtime = createAuthRuntime(), expired = ref(false)
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { auth: api }, $authRuntime: runtime }))
  vi.stubGlobal('useState', () => expired)
})
describe('authentication lifecycle', () => {
  it('deduplicates restoration across composables and skips restored accounts', async () => {
    const pending = deferred<typeof user>(); api.me.mockReturnValue(pending.promise)
    const first = useAuth().restore(), second = useAuth().restore()
    expect(api.me).toHaveBeenCalledOnce(); pending.resolve(user); await Promise.all([first, second])
    await useAuth().restore(); expect(api.me).toHaveBeenCalledOnce(); expect(useAuthStore().user?.id).toBe('1')
  })
  it('preserves a known identity when a refresh cannot connect', async () => {
    useAuthStore().setUser(user); api.me.mockRejectedValue(new ApiError('unavailable', 503))
    await expect(useAuth().restore(true)).rejects.toMatchObject({ kind: 'unavailable' })
    expect(useAuthStore().user?.id).toBe('1')
  })
  it('treats an unauthorized restoration as signed out', async () => {
    api.me.mockRejectedValue(new ApiError('unauthenticated', 401)); await useAuth().restore()
    expect(useAuthStore().restored).toBe(true); expect(useAuthStore().user).toBeNull()
  })
  it('does not clear a newer login when an old restoration fails', async () => {
    const stale = deferred<typeof user>(); api.me.mockReturnValue(stale.promise)
    const restoring = useAuth().restore(); api.login.mockResolvedValue({ user, permissions: [] })
    await useAuth().login({ username: 'learner', password: 'StudyPass123!' })
    stale.reject(new ApiError('unauthenticated', 401)); await restoring
    expect(useAuthStore().user?.id).toBe('1')
  })
  it('prevents duplicate authentication and clears account state on logout', async () => {
    const pending = deferred<{ user: typeof user; permissions: string[] }>(); api.login.mockReturnValue(pending.promise)
    const auth = useAuth(), input = { username: 'learner', password: 'StudyPass123!' }
    const first = auth.login(input); expect(await auth.login(input)).toBe(false); expect(api.login).toHaveBeenCalledOnce()
    pending.resolve({ user, permissions: [] }); await first
    useTopicsStore().selectedId = 99; api.logout.mockResolvedValue(true); await auth.logout()
    expect(useAuthStore().user).toBeNull(); expect(useTopicsStore().selectedId).toBeNull()
  })
})
