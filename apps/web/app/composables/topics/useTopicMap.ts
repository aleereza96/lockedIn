import { useTopicsApi } from '../api/useTopicsApi'
import { useEdgesApi } from '../api/useEdgesApi'
import { useApiError } from '../api/useApiError'
import { useTopicsStore } from '../../stores/topics.store'
import { useAuthStore } from '../../stores/auth.store'
import type { Edge, Topic } from '../../types/domain/models'

export function useTopicMap() {
  const api = useTopicsApi(), edgeApi = useEdgesApi(), failures = useApiError()
  const store = useTopicsStore(), account = useAuthStore(), route = useRoute(), router = useRouter()
  const loading = ref(true), saving = ref(false), error = ref<string | null>(null), createError = ref<string | null>(null)
  const edges = ref<Edge[]>([]), created = ref(false), createOpen = ref(false)
  const controller = new AbortController()
  onScopeDispose(() => controller.abort())
  async function load() {
    const generation = account.generation, request = ++store.requestSequence
    loading.value = true; error.value = null
    try {
      const topics: Topic[] = [], connections: Edge[] = []
      let page = 1, total = 1
      do {
        const response = await api.list({ page, limit: 100 }, controller.signal)
        topics.push(...response.content); total = response.totalPages; page++
      } while (page <= total)
      page = 1; total = 1
      do {
        const response = await edgeApi.list({ page, limit: 100 }, controller.signal)
        connections.push(...response.content); total = response.totalPages; page++
      } while (page <= total)
      if (generation !== account.generation || request !== store.requestSequence) return
      store.items = topics; store.loaded = true; edges.value = connections
      const requested = Number(route.query.topic)
      store.selectedId = topics.some(topic => topic.id === requested) ? requested : null
    } catch (failure) { error.value = failures.message(failure) }
    finally { loading.value = false }
  }
  async function select(id: number) {
    store.selectedId = id
    await router.replace({ path: '/map', query: { topic: id } })
  }
  async function create(label: string) {
    if (saving.value) return false
    const generation = account.generation
    saving.value = true; createError.value = null
    try {
      const topic = await api.create({ label: label.trim() })
      if (generation !== account.generation) return false
      // Invalidate any earlier list request before installing the created record.
      store.requestSequence++
      store.items = [...store.items.filter(item => item.id !== topic.id), topic]
      store.loaded = true; created.value = true; createOpen.value = false
      await select(topic.id)
      return true
    } catch (failure) { createError.value = failures.message(failure); return false }
    finally { saving.value = false }
  }
  watch(() => route.query.topic, value => {
    const id = Number(value)
    store.selectedId = store.items.some(topic => topic.id === id) ? id : null
  })
  const nodes = computed(() => store.items.map((topic, index) => ({ ...topic, x: 120 + index % 4 * 180, y: 90 + Math.floor(index / 4) * 140 })))
  const lines = computed(() => edges.value.flatMap(edge => {
    const from = nodes.value.find(topic => topic.id === edge.fromTopicId), to = nodes.value.find(topic => topic.id === edge.toTopicId)
    return from && to ? [{ id: edge.id, from, to }] : []
  }))
  return { topics: computed(() => store.items), selected: computed(() => store.items.find(topic => topic.id === store.selectedId)), nodes, lines,
    height: computed(() => Math.max(400, Math.ceil(store.items.length / 4) * 140 + 70)),
    loading, saving, error, createError, created, createOpen, load, select, create }
}
