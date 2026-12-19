import { useSessionsApi } from '../api/useSessionsApi'
import { useAuthStore } from '../../stores/auth.store'
import type { ActivityDto } from '../../types/api/contracts'

export function useActivity() {
  const account = useAuthStore()
  const sessions = useSessionsApi()
  const data = ref<ActivityDto | null>(null)
  const failed = ref(false)
  let request: AbortController | undefined

  async function load() {
    request?.abort()
    request = new AbortController()
    const { signal } = request
    const generation = account.generation
    const current = () => !signal.aborted && generation === account.generation
    failed.value = false
    try {
      const result = await sessions.activity(Intl.DateTimeFormat().resolvedOptions().timeZone, signal)
      if (current()) data.value = result
    } catch {
      if (current()) failed.value = true
    }
  }

  watch(() => account.generation, () => {
    request?.abort()
    data.value = null
    failed.value = false
  }, { flush: 'sync' })
  onMounted(load)
  onScopeDispose(() => request?.abort())
  return { data, load, failed }
}
