import { useActiveSession } from './useActiveSession'
import { useApiError } from '../api/useApiError'
import { useSessionsStore } from '../../stores/sessions.store'
export function useSessionRecovery() {
  const active = useActiveSession(), store = useSessionsStore(), failures = useApiError(), route = useRoute()
  const error = ref<string | null>(null), pending = ref(false)
  async function refresh() {
    if (pending.value || route.path.startsWith('/sessions/')) return
    pending.value = true
    try { await active.refresh(); error.value = null } catch (failure) { error.value = failures.message(failure) } finally { pending.value = false }
  }
  watch(() => route.path, () => { void refresh() })
  function visible() { if (document.visibilityState === 'visible') void refresh() }
  onMounted(() => { void refresh(); window.addEventListener('online', refresh); document.addEventListener('visibilitychange', visible) })
  onScopeDispose(() => { if (typeof window !== 'undefined') { window.removeEventListener('online', refresh); document.removeEventListener('visibilitychange', visible) } })
  return { session: computed(() => store.active?.status === 'active' ? store.active : null), elapsed: active.elapsedSecs, error, pending, refresh }
}
