import { useTopicsApi } from '../api/useTopicsApi'
import { useEdgesApi } from '../api/useEdgesApi'
import { useApiError } from '../api/useApiError'
import { useAuth } from '../auth/useAuth'
import { useTopicsStore } from '../../stores/topics.store'
import { useSessionsStore } from '../../stores/sessions.store'
import { useAuthStore } from '../../stores/auth.store'
import { normalizeApiError } from '../../utils/api/errors'
import { connectionExists, parentCandidates } from '../../utils/topics/management'
import type { TopicInput, EdgeInput } from '../../types/api/contracts'
import type { Edge, Topic } from '../../types/domain/models'

type Operation = 'create' | 'update' | 'delete' | 'connect' | 'disconnect'
export function useTopicMap() {
  const api = useTopicsApi(), edgeApi = useEdgesApi(), failures = useApiError(), auth = useAuth()
  const store = useTopicsStore(), sessions = useSessionsStore(), account = useAuthStore(), route = useRoute(), router = useRouter()
  const { t } = useI18n()
  const loading = ref(true), operation = ref<Operation | null>(null), error = ref<string | null>(null), actionError = ref<string | null>(null)
  const edges = ref<Edge[]>([]), notice = ref<string | null>(null), createOpen = ref(false), syncWarning = ref(false)
  const saving = computed(() => operation.value !== null)
  const controller = new AbortController()
  onScopeDispose(() => controller.abort())
  async function load() {
    if (saving.value) return false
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
      if (generation !== account.generation || request !== store.requestSequence) return false
      store.items = topics; store.loaded = true; edges.value = connections
      const requested = Number(route.query.topic)
      store.selectedId = topics.some(topic => topic.id === requested) ? requested : null
      if (route.query.topic !== undefined && store.selectedId === null) {
        notice.value = t('topics.notices.unavailable')
        await select(null)
      }
      return true
    } catch (failure) { if (generation === account.generation && request === store.requestSequence) error.value = failures.message(failure); return false }
    finally { if (request === store.requestSequence) loading.value = false }
  }
  async function select(id: number | null) {
    store.selectedId = id
    await router.replace({ path: '/map', query: id === null ? {} : { topic: id } })
  }
  function resetAction() { actionError.value = null }
  function upsert(topic: Topic) { store.items = [...store.items.filter(item => item.id !== topic.id), topic].sort((a, b) => a.id - b.id); store.loaded = true }
  async function mutate<T>(kind: Operation, request: () => Promise<T>, apply: (value: T) => void): Promise<{ ok: true; value: T } | { ok: false }> {
    if (saving.value) return { ok: false }
    const generation = account.generation
    operation.value = kind; actionError.value = null; notice.value = null; store.requestSequence++
    try {
      const value = await request()
      if (generation !== account.generation) return { ok: false }
      store.requestSequence++; apply(value)
      notice.value = t(`topics.notices.${kind}`)
      if (kind === 'delete') await refreshAccount()
      return { ok: true, value }
    } catch (failure) {
      if (generation === account.generation) {
        const kind = normalizeApiError(failure).kind
        actionError.value = kind === 'conflict' ? t('topics.errors.conflict') : kind === 'not-found' ? t('topics.errors.missing') : kind === 'validation' ? t('topics.errors.validation') : failures.message(failure)
      }
      return { ok: false }
    } finally { operation.value = null; loading.value = false }
  }
  async function create(input: TopicInput) {
    const result = await mutate('create', () => api.create(input), upsert)
    if (result.ok) { createOpen.value = false; await select(result.value.id) }
    return result.ok
  }
  async function update(id: number, input: TopicInput) {
    if (saving.value) return false
    if (input.parentId != null && !parentCandidates(store.items, id).some(topic => topic.id === input.parentId)) {
      actionError.value = t('topics.errors.parent'); return false
    }
    return (await mutate('update', () => api.update(id, input), upsert)).ok
  }
  async function refreshAccount() {
    const generation = account.generation
    try { await auth.restore(true); syncWarning.value = false }
    catch { if (generation === account.generation) syncWarning.value = true }
  }
  async function removeTopic(id: number) {
    const result = await mutate('delete', async () => {
      try { await api.remove(id) } catch (failure) { if (normalizeApiError(failure).kind !== 'not-found') throw failure }
    }, () => {
      store.items = store.items.filter(topic => topic.id !== id).map(topic => topic.parentId === id ? { ...topic, parentId: null } : topic)
      edges.value = edges.value.filter(edge => edge.fromTopicId !== id && edge.toTopicId !== id)
      if (store.selectedId === id) store.selectedId = null
      if (sessions.active?.topicId === id) sessions.reset()
    })
    if (result.ok) {
      if (Number(route.query.topic) === id) await select(null)
    }
    return result.ok
  }
  async function connect(input: EdgeInput) {
    if (saving.value) return false
    if (input.fromTopicId === input.toTopicId || ![input.fromTopicId, input.toTopicId].every(id => store.items.some(topic => topic.id === id))) {
      actionError.value = t('topics.errors.endpoints'); return false
    }
    if (connectionExists(edges.value, input.fromTopicId, input.toTopicId)) { actionError.value = t('topics.errors.duplicate'); return false }
    return (await mutate('connect', () => edgeApi.create(input), edge => { edges.value = [...edges.value, edge] })).ok
  }
  async function disconnect(id: number) {
    return (await mutate('disconnect', async () => {
      try { await edgeApi.remove(id) } catch (failure) { if (normalizeApiError(failure).kind !== 'not-found') throw failure }
    }, () => { edges.value = edges.value.filter(edge => edge.id !== id) })).ok
  }
  watch(() => route.query.topic, value => {
    const id = Number(value)
    store.selectedId = store.items.some(topic => topic.id === id) ? id : null
  })
  return { topics: computed(() => store.items), selected: computed(() => store.items.find(topic => topic.id === store.selectedId)), connections: edges,
    loading, saving, operation, error, actionError, notice, createOpen, syncWarning, load, select, create, update, removeTopic, connect, disconnect, resetAction, refreshAccount }
}
