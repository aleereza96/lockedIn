import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTopics } from '../app/composables/topics/useTopics'
import { useActiveSession } from '../app/composables/sessions/useActiveSession'
import { useTopicsStore } from '../app/stores/topics.store'
import { useSessionsStore } from '../app/stores/sessions.store'
import { useAuthStore } from '../app/stores/auth.store'
import type { Page, TopicDto, SessionDto } from '../app/types/api/contracts'

vi.mock('vue', async importOriginal => ({
  ...await importOriginal<typeof import('vue')>(),
  onMounted: vi.fn(), onScopeDispose: vi.fn(),
}))
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
const topicPage = (label: string): Page<TopicDto> => ({ content: [{ id: 1, label } as TopicDto], count: 1, totalPages: 1, currentPage: 1 })
const snapshot = (id: number): SessionDto => ({ id, netFocusSecs: 10, status: 'active', isPaused: false } as SessionDto)

describe('shared workflow request races', () => {
  beforeEach(() => { setActivePinia(createPinia()); vi.unstubAllGlobals() })
  it('keeps the newest topic request across composable instances', async () => {
    const old = deferred<Page<TopicDto>>(), latest = deferred<Page<TopicDto>>()
    const list = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list } } }))
    const first = useTopics().load(), second = useTopics().load()
    latest.resolve(topicPage('latest')); await second
    old.resolve(topicPage('old')); await first
    expect(useTopicsStore().items[0]?.label).toBe('latest')
    expect(useTopicsStore().loaded).toBe(true)
  })
  it('does not repopulate topics from a previous account', async () => {
    const response = deferred<Page<TopicDto>>()
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { topics: { list: () => response.promise } } }))
    const loading = useTopics().load()
    useAuthStore().reset(); useTopicsStore().reset()
    response.resolve(topicPage('private')); await loading
    expect(useTopicsStore().items).toEqual([])
    expect(useTopicsStore().loaded).toBe(false)
  })
  it('keeps the newest active session request across composable instances', async () => {
    const old = deferred<SessionDto | null>(), latest = deferred<SessionDto | null>()
    const active = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { active } } }))
    const first = useActiveSession().refresh(), second = useActiveSession().refresh()
    latest.resolve(snapshot(2)); await second
    old.resolve(snapshot(1)); await first
    expect(useSessionsStore().active?.id).toBe(2)
  })
  it('ignores a previous account session even if request sequence matches after reset', async () => {
    const old = deferred<SessionDto | null>(), latest = deferred<SessionDto | null>()
    const active = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { active } } }))
    const first = useActiveSession().refresh()
    useAuthStore().reset(); useSessionsStore().reset()
    const second = useActiveSession().refresh()
    latest.resolve(snapshot(2)); await second
    old.resolve(snapshot(1)); await first
    expect(useSessionsStore().active?.id).toBe(2)
  })
})
