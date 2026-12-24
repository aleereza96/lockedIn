import { createApiClient } from '../utils/api/client'
import { createRepositories } from '../repositories'
import { normalizeApiError } from '../utils/api/errors'
import { useAuthStore } from '../stores/auth.store'
import { useTopicsStore } from '../stores/topics.store'
import { useSessionsStore } from '../stores/sessions.store'
import { usePreferencesStore } from '../stores/preferences.store'
import { createAuthRuntime } from '../utils/auth/runtime'
import { clearSessionDrafts } from '../utils/sessions/drafts'

export default defineNuxtPlugin(() => {
  // Created per Nuxt app/request: cookies and state never leak across SSR users.
  const requestFetch = useRequestFetch()
  const { apiBase: baseURL, desktop } = useRuntimeConfig().public
  const authExpired = useState<boolean>('auth:expired', () => false)
  const auth = useAuthStore()
  const topics = useTopicsStore(), sessions = useSessionsStore(), preferences = usePreferencesStore()
  const api = createApiClient(
    async (path, options) => {
      const generation = auth.generation
      try {
        if (desktop) {
          const { desktopFetch } = await import('../utils/api/desktop')
          return await desktopFetch(path, options)
        }
        return await requestFetch(path, { ...options, baseURL })
      } catch (error) {
        // An old account's late 401 must not expire a newer login.
        if (generation === auth.generation && normalizeApiError(error).kind === 'unauthenticated' && !['/auth/login', '/auth/register'].includes(path)) {
          const previouslyAuthenticated = auth.authenticated
          clearSessionDrafts(auth.user?.id)
          auth.reset(); auth.setUser(null); topics.reset(); sessions.reset(); preferences.reset()
          if (previouslyAuthenticated) authExpired.value = true
        }
        throw error
      }
    },
  )
  return { provide: { api, repositories: createRepositories(api), authRuntime: createAuthRuntime() } }
})
