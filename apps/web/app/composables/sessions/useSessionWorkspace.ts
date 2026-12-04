import { useSessionsApi } from '../api/useSessionsApi'
import { useTopicsApi } from '../api/useTopicsApi'
import { useApiError } from '../api/useApiError'
import { useAuth } from '../auth/useAuth'
import { useAuthStore } from '../../stores/auth.store'
import { sessionElapsed, useSessionsStore } from '../../stores/sessions.store'
import { useTopicsStore } from '../../stores/topics.store'
import { normalizeApiError } from '../../utils/api/errors'
import { draftKey, readDraft, writeDraft } from '../../utils/sessions/drafts'
import type { Session, Topic } from '../../types/domain/models'

export function useSessionWorkspace(id: number) {
  const api = useSessionsApi(), topicsApi = useTopicsApi(), failures = useApiError(), auth = useAuth(), account = useAuthStore(), store = useSessionsStore(), topics = useTopicsStore(), router = useRouter()
  const { t } = useI18n(), generation = account.generation, userId = account.user?.id
  const key = userId ? draftKey(userId, id, 'notes') : null
  const session = ref<Session | null>(null), topic = ref<Topic | null>(null), loading = ref(true), error = ref<string | null>(null), syncError = ref<string | null>(null)
  const notes = ref(''), savedNotes = ref(''), recovered = ref<string | null>(null), notesError = ref<string | null>(null), notesSaving = ref(false), busy = ref(false), storageFailed = ref(false)
  const now = ref(Date.now()), observedAt = ref(Date.now())
  let alive = true, readVersion = 0, initialized = false, installing = false
  let noteTask: Promise<boolean> | null = null, debounce: ReturnType<typeof setTimeout> | undefined, tick: ReturnType<typeof setInterval> | undefined, poll: ReturnType<typeof setInterval> | undefined
  const valid = () => alive && generation === account.generation
  const dirty = computed(() => notes.value !== savedNotes.value)
  const active = computed(() => session.value?.status === 'active')
  const elapsed = computed(() => sessionElapsed(session.value, observedAt.value, now.value))
  function persist() { if (generation === account.generation && key && !writeDraft(key, dirty.value ? notes.value : null)) storageFailed.value = true }
  function apply(value: Session) {
    const clean = !initialized || !dirty.value
    session.value = value; observedAt.value = Date.now(); now.value = observedAt.value
    savedNotes.value = value.notes ?? ''
    if (clean) { installing = true; notes.value = savedNotes.value; installing = false }
    if (value.status === 'active') { store.accept(value); store.loaded = true }
    else if (store.active?.id === value.id) store.accept(null)
    if (initialized && !dirty.value && recovered.value === null && key) writeDraft(key, null)
  }
  async function sync() {
    if (!valid() || busy.value || notesSaving.value) return
    const version = ++readVersion, request = ++store.requestSequence
    try {
      const value = await api.get(id)
      let label = topic.value
      if (!label || label.id !== value.topicId) label = await topicsApi.get(value.topicId)
      if (!valid() || version !== readVersion) return
      topic.value = label; apply(value)
      if (!initialized) {
        const draft = key ? readDraft(key) : null
        if (draft !== null && draft.length <= 100000 && draft !== savedNotes.value) recovered.value = draft
        else if (key) writeDraft(key, null)
        initialized = true
      }
      error.value = null; syncError.value = null
      // This view may be an old session; don't clear another active session.
      if (request === store.requestSequence && value.status !== 'active' && store.active?.id === id) store.accept(null)
    } catch (failure) {
      if (!valid() || version !== readVersion) return
      if (normalizeApiError(failure).kind === 'not-found') { error.value = t('session.missing'); session.value = null; if (store.active?.id === id) store.accept(null) }
      else if (!session.value) error.value = failures.message(failure)
      else syncError.value = failures.message(failure)
    } finally { if (valid() && version === readVersion) loading.value = false }
  }
  function schedule() {
    clearTimeout(debounce)
    if (active.value && dirty.value && !busy.value && recovered.value === null) debounce = setTimeout(() => { void saveNotes() }, 800)
  }
  function saveNotes(): Promise<boolean> {
    if (noteTask) return noteTask
    if (!valid() || !active.value || !dirty.value) return Promise.resolve(!dirty.value)
    if (busy.value || recovered.value !== null || notes.value.length > 100000) return Promise.resolve(false)
    const body = notes.value
    notesSaving.value = true; notesError.value = null; ++readVersion; store.requestSequence++
    const task = (async () => {
      try {
        const value = await api.updateNotes({ sessionId: id, notes: body })
        if (!valid()) return false
        apply(value); persist(); return true
      } catch (failure) { if (valid()) notesError.value = failures.message(failure); return false }
      finally {
        notesSaving.value = false; noteTask = null
        if (valid() && dirty.value && !notesError.value) schedule()
      }
    })()
    noteTask = task
    return task
  }
  watch(notes, () => { if (initialized && !installing) { persist(); schedule() } }, { flush: 'sync' })
  function restoreNotes() { if (recovered.value !== null) { const value = recovered.value; recovered.value = null; notes.value = value; schedule() } }
  function discardRecovered() { recovered.value = null; if (key) writeDraft(key, null) }
  async function action(kind: 'pause' | 'resume' | 'stop') {
    if (!valid() || busy.value || !active.value || recovered.value !== null) return false
    busy.value = true; error.value = null; clearTimeout(debounce)
    if (noteTask) await noteTask
    if (!valid()) { busy.value = false; return false }
    ++readVersion; store.requestSequence++
    let value: Session | null = null
    let failureMessage: string | null = null
    try {
      value = kind === 'stop' ? await api.stop({ sessionId: id, notes: notes.value }) : kind === 'pause' ? await api.pause(id) : await api.resume(id)
      if (!valid()) return false
      apply(value); persist(); notesError.value = null
    } catch (failure) { if (valid()) failureMessage = failures.message(failure) }
    finally { busy.value = false }
    if (!value && valid()) { await sync(); value = session.value }
    if (failureMessage && value?.status === 'active' && (kind === 'stop' || (kind === 'pause' ? !value.isPaused : value.isPaused))) syncError.value = failureMessage
    if (valid() && value?.status !== 'active' && kind === 'stop') {
      topics.loaded = false
      void auth.restore(true).catch(() => {})
      if (!dirty.value) await router.replace(`/sessions/${id}/reflect`)
      return true
    }
    if (dirty.value) schedule()
    return Boolean(value)
  }
  function visible() { if (document.visibilityState === 'visible') void sync() }
  function leaving(event: BeforeUnloadEvent) { if (dirty.value && storageFailed.value) { event.preventDefault(); event.returnValue = '' } }
  onMounted(() => {
    void sync(); tick = setInterval(() => { now.value = Date.now() }, 1000)
    poll = setInterval(() => { if (active.value) void sync() }, 15000)
    window.addEventListener('online', sync); window.addEventListener('beforeunload', leaving); document.addEventListener('visibilitychange', visible)
  })
  onScopeDispose(() => {
    alive = false; clearTimeout(debounce); clearInterval(tick); clearInterval(poll)
    if (initialized && dirty.value) persist()
    if (typeof window !== 'undefined') { window.removeEventListener('online', sync); window.removeEventListener('beforeunload', leaving); document.removeEventListener('visibilitychange', visible) }
  })
  return { id, session, topic, loading, error, syncError, notes, savedNotes, recovered, notesError, notesSaving, busy, storageFailed, dirty, active, elapsed, sync, saveNotes, restoreNotes, discardRecovered, action }
}
