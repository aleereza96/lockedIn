import { computed } from 'vue'
import { useAuthApi } from '../api/useAuthApi'
import { useAuthStore } from '../../stores/auth.store'
import { useTopicsStore } from '../../stores/topics.store'
import { useSessionsStore } from '../../stores/sessions.store'
import { usePreferencesStore } from '../../stores/preferences.store'
import type { AuthDto, LoginInput, RegisterInput } from '../../types/api/contracts'
import { ApiError } from '../../utils/api/errors'
import { clearSessionDrafts } from '../../utils/sessions/drafts'

export function useAuth() {
  const api = useAuthApi(), runtime = useNuxtApp().$authRuntime
  const store = useAuthStore()
  const topics = useTopicsStore(), sessions = useSessionsStore(), preferences = usePreferencesStore()
  const expired = useState<boolean>('auth:expired', () => false)
  function clear() { clearSessionDrafts(store.user?.id); store.reset(); topics.reset(); sessions.reset(); preferences.reset() }
  async function authenticate(request: () => Promise<AuthDto>) {
    if (store.pending) return false
    clear(); store.pending = true; expired.value = false
    const generation = store.generation
    try {
      const result = await request()
      if (generation !== store.generation) return false
      store.setUser(result.user)
      return true
    } finally { if (generation === store.generation) store.pending = false }
  }
  async function restore(force = false) {
    if (store.restored && !force) return
    if (runtime.restoring) return runtime.restoring
    const generation = store.generation
    const task = (async () => {
      try {
        const user = await api.me()
        if (generation === store.generation) { store.setUser(user); expired.value = false }
      } catch (error) {
        if (!(error instanceof ApiError) || error.kind !== 'unauthenticated') throw error
        if (generation === store.generation) { clear(); store.setUser(null) }
      }
    })()
    runtime.restoring = task
    try { await task } finally { if (runtime.restoring === task) runtime.restoring = null }
  }
  async function logout() {
    if (store.pending) return false
    const generation = store.generation
    store.pending = true
    try {
      await api.logout()
      if (generation === store.generation) { clear(); store.setUser(null) }
      expired.value = false
      return true
    } finally { if (generation === store.generation) store.pending = false }
  }
  return {
    user: computed(() => store.user), pending: computed(() => store.pending), expired,
    login: (input: LoginInput) => authenticate(() => api.login(input)),
    register: (input: RegisterInput) => authenticate(() => api.register(input)), restore, logout, clear,
  }
}
