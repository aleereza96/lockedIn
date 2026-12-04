import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { computed, ref, watch, reactive } from 'vue'
import { useTopicMap } from '../app/composables/topics/useTopicMap'
import { useTopicsStore } from '../app/stores/topics.store'
import { useAuthStore } from '../app/stores/auth.store'
import { useSessionsStore } from '../app/stores/sessions.store'
import { createAuthRuntime } from '../app/utils/auth/runtime'
import { parentCandidates, connectionExists, pickerColor } from '../app/utils/topics/management'
import { buildTopicGraph } from '../app/utils/topics/graph'
import { ApiError } from '../app/utils/api/errors'
import type { Topic, Edge, Session } from '../app/types/domain/models'
const topic = (id: number, parentId: number | null = null): Topic => ({ id, label: `Topic ${id}`, parentId, color: null, sessionCount: 0, totalFocusSecs: 0, lastStudiedAt: null, latestReflectionSnippet: null, createdAt: '2026-12-04T00:00:00Z' })
const edge = (id: number, from: number, to: number): Edge => ({ id, fromTopicId: from, toTopicId: to, createdAt: '', updatedAt: '' })
const user = { id: '1', username: 'learner', email: 'learner@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 }
const api = { list: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() }, links = { list: vi.fn(), create: vi.fn(), remove: vi.fn() }, me = vi.fn(), replace = vi.fn()
let route: { query: Record<string, string> }
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done }); return { promise, resolve } }
beforeEach(() => {
  vi.resetAllMocks(); setActivePinia(createPinia()); useAuthStore().setUser(user)
  route = reactive({ query: { topic: '1' } }); const runtime = createAuthRuntime(), expired = ref(false)
  for (const [name, value] of Object.entries({ ref, computed, watch, onScopeDispose: vi.fn() })) vi.stubGlobal(name, value)
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: api, edges: links, auth: { me } }, $authRuntime: runtime }))
  vi.stubGlobal('useState', () => expired); vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
  vi.stubGlobal('useRoute', () => route); vi.stubGlobal('useRouter', () => ({ replace }))
  replace.mockImplementation(async target => { route.query = target.query })
  api.list.mockResolvedValue({ content: [topic(1), topic(2, 1), topic(3, 2), topic(4)], totalPages: 1 })
  links.list.mockResolvedValue({ content: [edge(1, 1, 2), edge(2, 3, 4)], totalPages: 1 })
  me.mockResolvedValue(user)
})
describe('hierarchy and connection policy', () => {
  it('excludes self and descendants from parents while allowing unrelated topics', () => expect(parentCandidates([topic(1), topic(2, 1), topic(3, 2), topic(4)], 1).map(item => item.id)).toEqual([4]))
  it('handles inconsistent cyclic input without looping', () => expect(parentCandidates([topic(1, 2), topic(2, 1), topic(3)], 1).map(item => item.id)).toEqual([3]))
  it('treats connection directions separately', () => { expect(connectionExists([edge(1, 1, 2)], 1, 2)).toBe(true); expect(connectionExists([edge(1, 1, 2)], 2, 1)).toBe(false) })
  it('keeps parent and related links distinct even with the same endpoints', () => {
    const graph = buildTopicGraph([topic(1), topic(2, 1)], [edge(1, 1, 2)])
    expect(graph.connections.map(link => link.kind)).toEqual(['connection', 'parent'])
    expect(new Set(graph.connections.map(link => link.id)).size).toBe(2)
    expect(buildTopicGraph([topic(1, 99)], []).connections).toEqual([])
  })
  it('normalizes only the native picker preview, retaining existing alpha in form state', () => { expect(pickerColor('#abc8')).toBe('#aabbcc'); expect(pickerColor('#11223380')).toBe('#112233'); expect(pickerColor(null)).toBe('#7C6FE8') })
})
describe('map mutations', () => {
  it('updates the captured topic rather than whichever topic is selected later', async () => {
    const map = useTopicMap(); await map.load(); const response = deferred<Topic>(); api.update.mockReturnValue(response.promise)
    const pending = map.update(1, { label: 'Renamed', color: '#112233', parentId: null })
    await map.select(4); response.resolve({ ...topic(1), label: 'Renamed', color: '#112233' }); expect(await pending).toBe(true)
    expect(useTopicsStore().selectedId).toBe(4); expect(map.topics.value.find(item => item.id === 1)?.label).toBe('Renamed')
  })
  it('keeps topic data and editor error on failure without retrying the write', async () => {
    const map = useTopicMap(); await map.load(); api.update.mockRejectedValue(new ApiError('unavailable', 503))
    expect(await map.update(1, { label: 'Change' })).toBe(false)
    expect(map.topics.value[0]?.label).toBe('Topic 1'); expect(map.actionError.value).toBe('errors.unavailable'); expect(api.update).toHaveBeenCalledOnce()
  })
  it('invalidates older reads so they cannot undo a successful mutation', async () => {
    const map = useTopicMap(); await map.load(); const stale = deferred<{ content: Topic[]; totalPages: number }>(); api.list.mockReturnValueOnce(stale.promise)
    const loading = map.load(); api.update.mockResolvedValue({ ...topic(1), label: 'Current' }); await map.update(1, { label: 'Current' })
    stale.resolve({ content: [topic(1)], totalPages: 1 }); await loading
    expect(map.topics.value.find(item => item.id === 1)?.label).toBe('Current')
  })
  it('prevents hierarchy cycles before requesting an update', async () => {
    const map = useTopicMap(); await map.load(); expect(await map.update(1, { label: 'Topic 1', parentId: 3 })).toBe(false)
    expect(api.update).not.toHaveBeenCalled(); expect(map.actionError.value).toBe('topics.errors.parent')
  })
  it('reconciles deletion, detaches only direct children, clears related edges and active session', async () => {
    const map = useTopicMap(); await map.load(); useSessionsStore().accept({ topicId: 1 } as Session); api.remove.mockResolvedValue(undefined)
    expect(await map.removeTopic(1)).toBe(true)
    expect(map.topics.value.map(item => item.id)).toEqual([2, 3, 4]); expect(map.topics.value[0]?.parentId).toBeNull(); expect(map.topics.value[1]?.parentId).toBe(2)
    expect(map.connections.value.map(item => item.id)).toEqual([2]); expect(useSessionsStore().active).toBeNull(); expect(route.query).toEqual({}); expect(me).toHaveBeenCalledOnce()
  })
  it('retains records when deletion fails and treats a missing record as already removed', async () => {
    const map = useTopicMap(); await map.load(); api.remove.mockRejectedValueOnce(new ApiError('unavailable', 503)).mockRejectedValueOnce(new ApiError('not-found', 404))
    expect(await map.removeTopic(1)).toBe(false); expect(map.topics.value).toHaveLength(4)
    expect(await map.removeTopic(1)).toBe(true); expect(map.topics.value).toHaveLength(3)
  })
  it('does not report a successful delete as failed when account-total refresh fails', async () => {
    const map = useTopicMap(); await map.load(); api.remove.mockResolvedValue(undefined); me.mockRejectedValueOnce(new ApiError('unavailable', 503))
    expect(await map.removeTopic(1)).toBe(true); expect(map.syncWarning.value).toBe(true); expect(map.actionError.value).toBeNull()
    me.mockResolvedValue(user); await map.refreshAccount(); expect(map.syncWarning.value).toBe(false); expect(api.remove).toHaveBeenCalledOnce()
  })
  it('blocks duplicate/self connections but allows reverse links', async () => {
    const map = useTopicMap(); await map.load()
    expect(await map.connect({ fromTopicId: 1, toTopicId: 1 })).toBe(false); expect(await map.connect({ fromTopicId: 1, toTopicId: 2 })).toBe(false); expect(links.create).not.toHaveBeenCalled()
    links.create.mockResolvedValue(edge(3, 2, 1)); expect(await map.connect({ fromTopicId: 2, toTopicId: 1 })).toBe(true); expect(map.connections.value).toHaveLength(3)
  })
  it('removes a connection without changing hierarchy or topic history', async () => {
    const map = useTopicMap(); await map.load(); links.remove.mockResolvedValue(undefined); await map.disconnect(1)
    expect(map.connections.value.map(item => item.id)).toEqual([2]); expect(map.topics.value[1]?.parentId).toBe(1)
    expect(buildTopicGraph(map.topics.value, map.connections.value).connections.some(link => link.id === 'parent-2')).toBe(true)
  })
  it('prevents duplicate writes and ignores private results after an account switch', async () => {
    const map = useTopicMap(); await map.load(); const response = deferred<Topic>(); api.create.mockReturnValue(response.promise)
    const pending = map.create({ label: 'Private' }); expect(await map.create({ label: 'Again' })).toBe(false); expect(api.create).toHaveBeenCalledOnce()
    useAuthStore().reset(); useTopicsStore().reset(); response.resolve({ ...topic(5), label: 'Private' }); expect(await pending).toBe(false); expect(map.topics.value).toEqual([])
  })
})

describe('post-delete synchronization', () => {
  it('keeps the destructive action locked until totals finish refreshing', async () => {
    const map = useTopicMap(); await map.load(); api.remove.mockResolvedValue(undefined)
    const refresh = deferred<typeof user>(); me.mockReturnValue(refresh.promise)
    const pending = map.removeTopic(1)
    await vi.waitFor(() => expect(me).toHaveBeenCalledOnce())
    expect(map.saving.value).toBe(true)
    expect(await map.removeTopic(1)).toBe(false); expect(api.remove).toHaveBeenCalledOnce()
    refresh.resolve(user); expect(await pending).toBe(true); expect(map.saving.value).toBe(false)
  })
})

describe('stale selection and retry recovery', () => {
  it('clears a stale topic bookmark after a successful refresh', async () => {
    route.query = { topic: '99' }; const map = useTopicMap(); await map.load()
    expect(route.query).toEqual({}); expect(map.selected.value).toBeUndefined(); expect(map.notice.value).toBe('topics.notices.unavailable')
  })
  it('allows a failed update to be retried without losing the current record', async () => {
    const map = useTopicMap(); await map.load()
    api.update.mockRejectedValueOnce(new ApiError('unavailable', 503)).mockResolvedValueOnce({ ...topic(1), label: 'Recovered' })
    const input = { label: 'Recovered', color: null, parentId: null }
    expect(await map.update(1, input)).toBe(false); expect(map.actionError.value).toBeTruthy()
    expect(await map.update(1, input)).toBe(true); expect(map.actionError.value).toBeNull(); expect(map.topics.value[0]?.label).toBe('Recovered')
  })
})
