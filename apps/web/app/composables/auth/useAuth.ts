import { computed } from 'vue'
import { useAuthApi } from '../api/useAuthApi'
import { useAuthStore } from '../../stores/auth.store'
import { useTopicsStore } from '../../stores/topics.store'
import { useSessionsStore } from '../../stores/sessions.store'
import { usePreferencesStore } from '../../stores/preferences.store'
import type { LoginInput, RegisterInput } from '../../types/api/contracts'
import { ApiError } from '../../utils/api/errors'
export function useAuth() {
  const api = useAuthApi()
  const store = useAuthStore()
  const topics = useTopicsStore(), sessions = useSessionsStore(), preferences = usePreferencesStore()
  const expired = useState<boolean>('auth:expired', () => false)
  function clear() { store.reset(); topics.reset(); sessions.reset(); preferences.reset() }
  async function login(input: LoginInput) {
    clear(); expired.value = false
    const generation = store.generation
    const result = await api.login(input)
    if (generation === store.generation) store.setUser(result.user)
  }
  async function register(input: RegisterInput) {
    clear(); expired.value = false
    const generation = store.generation
    const result = await api.register(input)
    if (generation === store.generation) store.setUser(result.user)
  }
  async function restore() {
    const generation = store.generation
    try { const user = await api.me(); if (generation === store.generation) store.setUser(user) }
    catch (error) { if (error instanceof ApiError && error.kind === 'unauthenticated') { if (generation === store.generation) { clear(); store.setUser(null) } } else throw error }
  }
  async function logout() { await api.logout(); clear(); expired.value = false }
  return { user: computed(() => store.user), expired, login, register, restore, logout, clear }
}
