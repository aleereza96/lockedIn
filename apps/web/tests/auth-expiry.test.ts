import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { useAuthStore } from '../app/stores/auth.store'
import { useTopicsStore } from '../app/stores/topics.store'
import type { ApiClient } from '../app/utils/api/client'
const user = { id: '1', username: 'learner', email: 'learner@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 }
const expired = ref(false), fetcher = vi.fn()
let api: ApiClient
beforeEach(async () => {
  setActivePinia(createPinia()); expired.value = false; fetcher.mockReset()
  vi.stubGlobal('defineNuxtPlugin', (fn: unknown) => fn)
  vi.stubGlobal('useRequestFetch', () => fetcher)
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { apiBase: '/api' } }))
  vi.stubGlobal('useState', () => expired)
  const plugin = (await import('../app/plugins/api')).default as unknown as () => { provide: { api: ApiClient } }
  api = plugin().provide.api
})
describe('authentication expiry boundary', () => {
  it('does not show an expired-session notice for a first-time visitor', async () => {
    fetcher.mockRejectedValue({ statusCode: 401 })
    await expect(api.request('/auth/me')).rejects.toMatchObject({ kind: 'unauthenticated' })
    expect(expired.value).toBe(false); expect(useAuthStore().restored).toBe(true)
  })
  it('expires a known account and clears its private state', async () => {
    useAuthStore().setUser(user); useTopicsStore().selectedId = 5; fetcher.mockRejectedValue({ statusCode: 401 })
    await expect(api.request('/topics')).rejects.toMatchObject({ kind: 'unauthenticated' })
    expect(expired.value).toBe(true); expect(useAuthStore().user).toBeNull(); expect(useTopicsStore().selectedId).toBeNull()
  })
  it('ignores a late 401 from a previous authentication generation', async () => {
    useAuthStore().setUser(user)
    let reject!: (error: unknown) => void
    fetcher.mockReturnValue(new Promise((_resolve, no) => { reject = no }))
    const pending = api.request('/topics')
    useAuthStore().reset(); useAuthStore().setUser({ ...user, id: '2' })
    reject({ statusCode: 401 })
    await expect(pending).rejects.toMatchObject({ kind: 'unauthenticated' })
    expect(expired.value).toBe(false); expect(useAuthStore().user?.id).toBe('2')
  })
})
