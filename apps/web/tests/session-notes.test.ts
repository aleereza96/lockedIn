import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, ref, watch } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useSessionWorkspace } from '../app/composables/sessions/useSessionWorkspace'
import { useAuthStore } from '../app/stores/auth.store'
import type { Session } from '../app/types/domain/models'
vi.mock('../app/composables/auth/useAuth', () => ({ useAuth: () => ({ restore: async () => {} }) }))
const snapshot = (notes = '') => ({ id: 8, topicId: 2, status: 'active', netFocusSecs: 30, notes, isPaused: false } as Session)
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done }); return { promise, resolve } }
describe('session note mutation ordering', () => {
  beforeEach(() => {
    setActivePinia(createPinia()); vi.useFakeTimers()
    for (const [key, value] of Object.entries({ ref, computed, watch, onMounted: () => {}, onScopeDispose: () => {}, useI18n: () => ({ t: (key: string) => key }), useRouter: () => ({ replace: vi.fn() }) })) vi.stubGlobal(key, value)
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
  function setup(updateNotes = vi.fn(), stop = vi.fn()) {
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { get: async () => snapshot(), updateNotes, stop }, topics: { get: async () => ({ id: 2, label: 'Topic' }) } } }))
    return useSessionWorkspace(8)
  }
  it('retains edits typed while an earlier note save is in flight', async () => {
    const response = deferred<Session>(), update = vi.fn().mockReturnValue(response.promise), flow = setup(update)
    await flow.sync(); flow.notes.value = 'first'; const saving = flow.saveNotes()
    flow.notes.value = 'latest'; response.resolve(snapshot('first')); await saving
    expect(flow.notes.value).toBe('latest'); expect(flow.savedNotes.value).toBe('first'); expect(flow.dirty.value).toBe(true)
  })
  it('sends the latest unsaved notes with finish and keeps them if the server already ended', async () => {
    const stop = vi.fn().mockResolvedValue({ ...snapshot('server notes'), status: 'saved' }), flow = setup(vi.fn(), stop)
    await flow.sync(); flow.notes.value = 'final draft'; await flow.action('stop')
    expect(stop).toHaveBeenCalledWith({ sessionId: 8, notes: 'final draft' })
    expect(flow.notes.value).toBe('final draft'); expect(flow.dirty.value).toBe(true)
  })
  it('does not apply a note response belonging to a signed-out account', async () => {
    const response = deferred<Session>(), flow = setup(vi.fn().mockReturnValue(response.promise))
    await flow.sync(); flow.notes.value = 'draft'; const saving = flow.saveNotes()
    useAuthStore().reset(); response.resolve(snapshot('private')); await saving
    expect(flow.savedNotes.value).toBe('')
  })
})
