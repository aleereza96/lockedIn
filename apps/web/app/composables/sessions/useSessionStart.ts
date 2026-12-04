import { useSessionsApi } from '../api/useSessionsApi'
import { useProgressionApi } from '../api/useProgressionApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import { useSessionsStore } from '../../stores/sessions.store'
import { normalizeApiError } from '../../utils/api/errors'
import { manualTarget } from '../../utils/sessions/session'
import type { Topic, ProgressionSuggestion } from '../../types/domain/models'
export function useSessionStart() {
  const api = useSessionsApi(), progression = useProgressionApi(), failures = useApiError(), account = useAuthStore(), store = useSessionsStore(), router = useRouter()
  const topic = ref<Topic | null>(null), loading = ref(false), pending = ref(false), error = ref<string | null>(null)
  const suggestion = ref<ProgressionSuggestion | null>(null), minutes = ref('25'), useSuggestion = ref(false)
  const { t } = useI18n()
  const custom = computed(() => account.user?.plan?.defaultSessionSecs === null)
  const target = computed(() => custom.value ? manualTarget(minutes.value) : useSuggestion.value ? suggestion.value?.suggestedTargetSecs ?? null : suggestion.value?.currentTargetSecs ?? account.user?.plan?.defaultSessionSecs ?? null)
  let loadVersion = 0
  async function open(value: Topic) {
    if (pending.value) return
    topic.value = { ...value }; await load()
  }
  async function load() {
    suggestion.value = null; loading.value = true; error.value = null; useSuggestion.value = false
    const generation = account.generation, version = ++loadVersion, request = ++store.requestSequence
    try {
      const active = await api.active()
      if (generation !== account.generation || version !== loadVersion) return
      if (request === store.requestSequence) { store.accept(active); store.loaded = true }
      if (!active) {
        const value = await progression.suggestion()
        if (generation === account.generation && version === loadVersion) suggestion.value = value
      }
    } catch (failure) { if (generation === account.generation) error.value = failures.message(failure) }
    finally { if (version === loadVersion) loading.value = false }
  }
  async function start() {
    if (pending.value || loading.value || !topic.value || !target.value || error.value) return false
    if (store.active?.status === 'active') { await router.push(`/sessions/${store.active.id}`); topic.value = null; return true }
    pending.value = true; error.value = null
    const generation = account.generation
    store.requestSequence++
    try {
      const session = await api.start({ topicId: topic.value.id, targetSecs: target.value })
      if (generation !== account.generation) return false
      store.accept(session); store.loaded = true; topic.value = null
      await router.push(`/sessions/${session.id}`)
      return true
    } catch (failure) {
      if (generation === account.generation) {
        error.value = failures.message(failure)
        // A start may have committed before the response was lost. Discover it; never retry POST automatically.
        if (['conflict', 'unavailable'].includes(normalizeApiError(failure).kind)) {
          try {
            const active = await api.active()
            if (generation === account.generation && active) { store.accept(active); topic.value = null; await router.push(`/sessions/${active.id}`); return true }
          } catch { /* Keep the original error and the user's target choice. */ }
        }
      }
      return false
    } finally { pending.value = false }
  }
  function setMinutes(value: string | number) { minutes.value = String(value) }
  function setSuggestion(value: boolean) { useSuggestion.value = value }
  function close() { if (!pending.value) topic.value = null }
  return { topic, loading, pending, error, suggestion, minutes, useSuggestion, custom, target, setMinutes, setSuggestion, active: computed(() => store.active?.status === 'active' ? store.active : null), open, load, start, close, validation: computed(() => custom.value && !manualTarget(minutes.value) ? t('session.start.durationError') : null) }
}
