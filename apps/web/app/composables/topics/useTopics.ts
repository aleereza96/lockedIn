import { computed } from 'vue'
import { useTopicsApi } from '../api/useTopicsApi'
import { useTopicsStore } from '../../stores/topics.store'
import { useAuthStore } from '../../stores/auth.store'
import type { PaginationQuery } from '../../types/api/contracts'
export function useTopics() {
  const api = useTopicsApi(), store = useTopicsStore(), auth = useAuthStore()
  async function load(query?: PaginationQuery, signal?: AbortSignal) {
    const id = ++store.requestSequence, generation = auth.generation
    const page = await api.list(query, signal)
    if (id === store.requestSequence && generation === auth.generation) { store.loaded = true; store.items = page.content; store.totalPages = page.totalPages }
    return page
  }
  return { items: computed(() => store.items), load }
}
