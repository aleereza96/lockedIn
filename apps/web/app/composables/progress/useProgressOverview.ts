import { useTopicsApi } from '../api/useTopicsApi'
import { useProgressionApi } from '../api/useProgressionApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import { summarizeProgress } from '../../utils/progress/summary'
import type { Topic, ProgressionSuggestion } from '../../types/domain/models'
export function useProgressOverview() {
  const api = useTopicsApi(), progression = useProgressionApi(), failures = useApiError(), account = useAuthStore()
  const topics = ref<Topic[]>([]), suggestion = ref<ProgressionSuggestion | null>(null), loading = ref(true), error = ref<string | null>(null)
  let version = 0
  const controller = new AbortController()
  onScopeDispose(() => { ++version; controller.abort() })
  async function load() {
    const request = ++version, generation = account.generation
    const valid = () => !controller.signal.aborted && generation === account.generation && request === version
    loading.value = true; error.value = null
    try {
      // Resolve pause expiry before reading the topic totals it can change.
      const recommendation = await progression.suggestion(controller.signal)
      if (!valid()) return
      const values: Topic[] = []
      let page = 1, total = 1
      do {
        const response = await api.list({ page, limit: 100 }, controller.signal)
        if (!valid()) return
        values.push(...response.content); total = response.totalPages; page++
      } while (page <= total)
      if (!valid()) return
      topics.value = values; suggestion.value = recommendation
    } catch (failure) { if (valid()) error.value = failures.message(failure) }
    finally { if (request === version) loading.value = false }
  }
  onMounted(load)
  const summary = computed(() => summarizeProgress(topics.value))
  const ranked = computed(() => [...topics.value].filter(topic => topic.sessionCount > 0).sort((a, b) => b.totalFocusSecs - a.totalFocusSecs || a.id - b.id))
  return { topics, suggestion, loading, error, summary, ranked, load }
}
