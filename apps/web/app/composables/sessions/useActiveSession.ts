import { computed, onMounted, onScopeDispose, ref } from 'vue'
import { useSessionsApi } from '../api/useSessionsApi'
import { sessionElapsed, useSessionsStore } from '../../stores/sessions.store'
import { useAuthStore } from '../../stores/auth.store'
export function useActiveSession() {
  const api = useSessionsApi(), store = useSessionsStore(), auth = useAuthStore()
  const now = ref(Date.now())
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => { now.value = Date.now(); timer = setInterval(() => { now.value = Date.now() }, 1000) })
  onScopeDispose(() => { if (timer) clearInterval(timer) })
  async function refresh(signal?: AbortSignal) {
    const generation = auth.generation, request = ++store.requestSequence
    const session = await api.active(signal)
    if (generation === auth.generation && request === store.requestSequence) { store.loaded = true; store.accept(session); now.value = Date.now() }
    return session
  }
  return { session: computed(() => store.active), elapsedSecs: computed(() => sessionElapsed(store.active, store.observedAt, now.value)), refresh }
}
