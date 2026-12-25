import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { useSessionHistory } from '../app/composables/history/useSessionHistory'
import { useAuthStore } from '../app/stores/auth.store'
import type { Page, SessionDto } from '../app/types/api/contracts'
const list = vi.fn(), get = vi.fn()
const session = (id: number): SessionDto => ({ id, topicId: id, status: 'saved', notes: `Note ${id}` } as SessionDto)
const result = (id: number, page = 1, totalPages = 2): Page<SessionDto> => ({ content: [session(id)], count: 14, totalPages, currentPage: page })
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done }); return { promise, resolve } }
beforeEach(() => {
  vi.resetAllMocks(); setActivePinia(createPinia())
  vi.stubGlobal('ref', ref); vi.stubGlobal('onMounted', vi.fn()); vi.stubGlobal('onScopeDispose', vi.fn())
  vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { list }, topics: { get } } }))
  list.mockResolvedValue(result(1)); get.mockImplementation(async (id: number) => ({ id, label: `Topic ${id}` }))
})
afterEach(() => vi.unstubAllGlobals())
describe('paginated session history', () => {
  it('uses server-supported search and newest-first pagination without fetching all history', async () => {
    const history = useSessionHistory(); history.search.value = '  oscillator  '; await history.find()
    expect(list).toHaveBeenCalledWith({ status: 'completed', page: 1, limit: 12, keyword: 'oscillator', sortBy: 'startedAt', sortOrder: 'DESC' })
    list.mockResolvedValue(result(2, 2)); await history.load(2)
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, keyword: 'oscillator' }))
    expect(history.page.value).toBe(2); expect(history.labels.value).toEqual({ 2: 'Topic 2' }); expect(get).toHaveBeenCalledTimes(2)
  })
  it('retains working session links if a topic name request fails', async () => {
    get.mockRejectedValue(new Error('offline')); const history = useSessionHistory(); await history.load()
    expect(history.items.value.map(item => item.id)).toEqual([1]); expect(history.labelsFailed.value).toBe(true); expect(history.error.value).toBeNull()
  })
  it('ignores older pagination responses after a newer request', async () => {
    const stale = deferred<Page<SessionDto>>(); list.mockReturnValueOnce(stale.promise).mockResolvedValueOnce(result(2, 2))
    const history = useSessionHistory(), first = history.load(1); await history.load(2); stale.resolve(result(1)); await first
    expect(history.items.value[0]?.id).toBe(2); expect(history.page.value).toBe(2)
  })
  it('does not apply a late topic label to a newer page', async () => {
    const label = deferred<{ id: number; label: string }>(); get.mockReturnValueOnce(label.promise)
    const history = useSessionHistory(), first = history.load(1)
    await vi.waitFor(() => expect(get).toHaveBeenCalledTimes(1))
    list.mockResolvedValue(result(2, 2)); await history.load(2)
    label.resolve({ id: 1, label: 'Old label' }); await first
    expect(history.labels.value).toEqual({ 2: 'Topic 2' })
  })
  it('rejects a history response from the previous signed-in account', async () => {
    const response = deferred<Page<SessionDto>>(); list.mockReturnValue(response.promise)
    const history = useSessionHistory(), loading = history.load(); useAuthStore().reset(); response.resolve(result(1)); await loading
    expect(history.items.value).toEqual([]); expect(history.loaded.value).toBe(false)
  })
  it('reconciles to the final available page after another tab deletes sessions', async () => {
    list.mockResolvedValueOnce({ content: [], count: 1, totalPages: 1, currentPage: 2 }).mockResolvedValueOnce(result(1, 1, 1))
    const history = useSessionHistory(); await history.load(2)
    expect(list).toHaveBeenCalledTimes(2); expect(history.page.value).toBe(1); expect(history.loading.value).toBe(false)
  })
})

it('changes outcome without carrying over pages or stale results', async () => {
  const history = useSessionHistory()
  history.search.value = 'draft'
  await history.load(2)
  const pending = history.selectStatus('saved')
  expect(history.items.value).toEqual([])
  await pending
  expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'saved', page: 1, keyword: 'draft' }))
})
