import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref, computed } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { summarizeProgress } from '../app/utils/progress/summary'
import { useProgressOverview } from '../app/composables/progress/useProgressOverview'
import { useAuthStore } from '../app/stores/auth.store'
import type { Topic } from '../app/types/domain/models'
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done }); return { promise, resolve } }
afterEach(() => vi.unstubAllGlobals())
const topic = (id: number, sessionCount: number, totalFocusSecs: number) => ({ id, sessionCount, totalFocusSecs } as Topic)
describe('progress overview', () => {
  beforeEach(() => {
    setActivePinia(createPinia()); vi.unstubAllGlobals()
    for (const [key, value] of Object.entries({ ref, computed, onMounted: () => {}, onScopeDispose: () => {}, useI18n: () => ({ t: (key: string) => key }) })) vi.stubGlobal(key, value)
  })
  it('weights the average by session count instead of averaging topic averages', () => {
    expect(summarizeProgress([topic(1, 1, 60), topic(2, 3, 540), topic(3, 0, 0)])).toEqual({ sessions: 4, focusSecs: 600, averageSecs: 150, studiedTopics: 2 })
    expect(summarizeProgress([]).averageSecs).toBe(0)
  })
  it('resolves pause expiry before aggregating every topic page', async () => {
    const order: string[] = []
    const list = vi.fn().mockImplementation(async ({ page }: { page: number }) => { order.push(`page${page}`); return { content: [topic(page, 1, page * 60)], totalPages: 2 } })
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list }, progression: { suggestion: async () => { order.push('suggestion'); return { currentTargetSecs: 60 } } } } }))
    const flow = useProgressOverview(); await flow.load()
    expect(order).toEqual(['suggestion', 'page1', 'page2']); expect(flow.summary.value.focusSecs).toBe(180)
  })
  it('does not install totals from a previous account', async () => {
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list: async () => { useAuthStore().reset(); return { content: [topic(1, 10, 600)], totalPages: 1 } } }, progression: { suggestion: async () => ({}) } } }))
    const flow = useProgressOverview(); await flow.load()
    expect(flow.topics.value).toEqual([])
  })
  it('does not replace complete totals with a partially loaded refresh', async () => {
    const list = vi.fn().mockResolvedValueOnce({ content: [topic(1, 2, 120)], totalPages: 1 })
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list }, progression: { suggestion: async () => ({}) } } }))
    const flow = useProgressOverview(); await flow.load()
    list.mockResolvedValueOnce({ content: [topic(2, 8, 800)], totalPages: 2 }).mockRejectedValueOnce(new Error('offline'))
    await flow.load()
    expect(flow.summary.value.sessions).toBe(2); expect(flow.error.value).toBe('errors.unavailable')
  })
  it('stops obsolete pagination before it can request more account data', async () => {
    const response = deferred<{ content: Topic[]; totalPages: number }>()
    const list = vi.fn().mockReturnValueOnce(response.promise).mockResolvedValueOnce({ content: [topic(2, 2, 120)], totalPages: 1 })
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list }, progression: { suggestion: async () => ({}) } } }))
    const flow = useProgressOverview(), old = flow.load()
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(1))
    await flow.load(); response.resolve({ content: [topic(1, 100, 9999)], totalPages: 5 }); await old
    expect(list).toHaveBeenCalledTimes(2); expect(flow.summary.value.sessions).toBe(2)
  })
  it('stops when account changes before the suggestion resolves', async () => {
    const recommendation = deferred<object>(), list = vi.fn()
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list }, progression: { suggestion: () => recommendation.promise } } }))
    const flow = useProgressOverview(), pending = flow.load(); useAuthStore().reset(); recommendation.resolve({}); await pending
    expect(list).not.toHaveBeenCalled(); expect(flow.topics.value).toEqual([])
  })

})
