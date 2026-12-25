import { useSessionsApi } from '../api/useSessionsApi'
import { useTopicsApi } from '../api/useTopicsApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import type { Session } from '../../types/domain/models'

/** Paginated server history; labels are fetched only for the current page. */
export function useSessionHistory() {
  const sessions = useSessionsApi(), topics = useTopicsApi(), failures = useApiError(), account = useAuthStore()
  const items = ref<Session[]>([]), labels = ref<Record<number, string>>({}), page = ref(1), totalPages = ref(0), count = ref(0)
  const search = ref(''), appliedSearch = ref(''), loading = ref(false), loaded = ref(false), error = ref<string | null>(null), labelsFailed = ref(false)
  const status = ref<Session['status']>('completed')
  function selectStatus(next: Session['status']) {
    if (status.value === next) return
    status.value = next
    loaded.value = false
    labelsFailed.value = false
    items.value = []
    totalPages.value = count.value = 0
    page.value = 1
    appliedSearch.value = search.value.trim()
    return load()
  }
  let request = 0, alive = true
  async function load(nextPage = page.value, keyword = appliedSearch.value) {
    const version = ++request, generation = account.generation
    const valid = () => alive && version === request && generation === account.generation
    loading.value = true; error.value = null
    try {
      const result = await sessions.list({ status: status.value, page: Math.max(1, Math.floor(nextPage)), limit: 12, keyword: keyword.trim() || undefined, sortBy: 'startedAt', sortOrder: 'DESC' })
      if (!valid()) return
      // Deletions in another tab can remove the final page. Reconcile once with its new bound.
      if (result.totalPages > 0 && nextPage > result.totalPages) { await load(result.totalPages, keyword); return }
      items.value = result.content; page.value = result.totalPages ? result.currentPage : 1
      totalPages.value = result.totalPages; count.value = result.count; appliedSearch.value = keyword.trim(); loaded.value = true
      labels.value = {}; labelsFailed.value = false
      const ids = [...new Set(result.content.map(item => item.topicId))]
      const names = await Promise.allSettled(ids.map(id => topics.get(id)))
      if (!valid()) return
      for (const [index, name] of names.entries()) {
        if (name.status === 'fulfilled') labels.value[ids[index]!] = name.value.label
        else labelsFailed.value = true
      }
    } catch (failure) { if (valid()) error.value = failures.message(failure) }
    finally { if (valid()) loading.value = false }
  }
  function find() { return load(1, search.value) }
  function refresh() { return load() }
  onMounted(refresh)
  onScopeDispose(() => { alive = false; ++request })
  return { status, selectStatus, items, labels, page, totalPages, count, search, appliedSearch, loading, loaded, error, labelsFailed, load, find, refresh }
}
