import type { Detail, Draft, Entry, Results } from '../../types/library/models'
import { useAuthStore } from '../../stores/auth.store'
import { webLink } from '../../utils/library/content'
import { useApiError } from '../api/useApiError'

const initial = () => ({ q: '', kind: '', topic: '', from: '', to: '', saved: false, sort: 'newest', page: 1 })
export function dayBoundary(day: string, next = false) {
  if (!day) return undefined
  const date = new Date(day + 'T00:00:00')
  if (!Number.isFinite(date.getTime())) return undefined
  if (next) date.setDate(date.getDate() + 1)
  return date.toISOString()
}
export function useLibrary() {
  const api = useNuxtApp().$repositories.library
  const account = useAuthStore(), route = useRoute(), router = useRouter(), errors = useApiError()
  const generation = account.generation
  const state = useState('library-view', () => ({ user: account.user?.id, generation, filters: initial(), scroll: 0 }))
  if (state.value.user !== account.user?.id || state.value.generation !== generation) {
    state.value = { user: account.user?.id, generation, filters: initial(), scroll: 0 }
  }
  const filters = reactive(state.value.filters)
  const filtered = computed(() => Boolean(filters.q.trim() || filters.kind || filters.topic || filters.from || filters.to || filters.saved))
  const list = ref<HTMLElement>(), reader = ref<HTMLElement>()
  const results = ref<Results>({ items: [], total: 0, pages: 0, topics: [] })
  const selected = computed(() => typeof route.query.entry === 'string' ? route.query.entry : '')
  const current = ref<Detail | null>(null), draft = ref<Draft | null>(null)
  const loading = ref(true), saving = ref(false), marking = ref(false)
  const listError = ref(''), detailError = ref(''), actionError = ref('')
  let listing: AbortController | undefined, reading: AbortController | undefined
  let disposed = false, timer: ReturnType<typeof setTimeout> | undefined
  const valid = () => !disposed && account.generation === generation
  const lastRow = ref('')
  let baseline = ''
  const dirty = computed(() => !!draft.value && JSON.stringify(draft.value) !== baseline)
  function allowLeave() {
    if (!valid()) return true
    return !saving.value && (!dirty.value || window.confirm('Discard the unsaved changes to this note?'))
  }
  function remember() {
    if (list.value?.clientWidth) state.value.scroll = list.value.scrollTop
  }
  function changePage(page: number) {
    filters.page = page
    state.value.scroll = 0
    if (list.value) list.value.scrollTop = 0
    void load()
  }
  async function load() {
    clearTimeout(timer)
    listing?.abort()
    const controller = listing = new AbortController()
    loading.value = true
    listError.value = ''
    try {
      if (filters.from && filters.to && filters.from > filters.to) {
        listError.value = 'Choose an end date on or after the start date.'
        return
      }
      const data = await api.list({
        q: filters.q.trim() || undefined, kind: filters.kind || undefined, topic: filters.topic || undefined,
        from: dayBoundary(filters.from), until: dayBoundary(filters.to, true), saved: filters.saved ? '1' : undefined,
        sort: filters.sort, page: filters.page,
      }, controller.signal)
      if (!valid() || controller.signal.aborted) return
      if (filters.page > Math.max(1, data.pages)) { changePage(Math.max(1, data.pages)); return }
      results.value = data
      loading.value = false
      await nextTick()
      if (list.value && !controller.signal.aborted) list.value.scrollTop = state.value.scroll
    } catch (err) {
      if (valid() && !controller.signal.aborted) listError.value = errors.message(err) ?? ''
    } finally { if (!controller.signal.aborted) loading.value = false }
  }
  watch(() => ({ ...filters, page: 1 }), (next, old) => {
    if (JSON.stringify(next) === JSON.stringify(old)) return
    listing?.abort()
    loading.value = true
    listError.value = ''
    clearTimeout(timer)
    timer = setTimeout(() => changePage(1), next.q === old.q ? 0 : 180)
  })
  // The filter watcher already resets pagination and performs the search.
  function reset() { Object.assign(filters, initial()) }
  function edit() {
    const e = current.value
    draft.value = { title: e?.title ?? '', body: e?.body ?? '', topicId: e?.topicId ?? null,
      sources: e?.sources.map(link => ({ ...link })) ?? [], revision: e?.revision }
    baseline = JSON.stringify(draft.value)
    actionError.value = ''
    nextTick(() => reader.value?.querySelector('textarea')?.focus())
  }
  function open(id: string) {
    if (id === selected.value) return
    remember()
    void router[selected.value ? 'replace' : 'push']({ path: '/library', query: { entry: id } })
  }
  function close() { void router.replace('/library') }
  function cancel() {
    if (!current.value) return close()
    if (allowLeave()) { draft.value = null; actionError.value = '' }
  }
  async function read() {
    reading?.abort()
    const id = selected.value
    current.value = null
    draft.value = null
    detailError.value = actionError.value = ''
    await nextTick()
    if (!valid() || id !== selected.value) return
    if (!id) {
      if (list.value) list.value.scrollTop = state.value.scroll
      list.value?.querySelector<HTMLElement>('[data-entry="' + lastRow.value + '"]')?.focus({ preventScroll: true })
      return
    }
    reader.value?.scrollTo(0, 0)
    reader.value?.focus({ preventScroll: true })
    if (id === 'new') return edit()
    if (!/^[0-9a-f-]{36}$/i.test(id)) { detailError.value = 'Entry unavailable.'; return }
    lastRow.value = id
    const controller = reading = new AbortController()
    try {
      const detail = await api.get(id, controller.signal)
      if (valid() && !controller.signal.aborted) current.value = detail
    } catch (err) {
      if (valid() && !controller.signal.aborted) detailError.value = errors.message(err) ?? ''
    }
  }
  async function save() {
    const note = draft.value
    if (!note || saving.value || !note.body.trim()) return
    if (note.sources.some(link => !webLink(link.url))) { actionError.value = 'Enter an HTTP or HTTPS source URL.'; return }
    saving.value = true
    actionError.value = ''
    try {
      const entry = await api.save(note, current.value?.id)
      if (!valid()) return
      draft.value = null
      current.value = entry
      saving.value = false
      if (selected.value !== entry.id) open(entry.id)
      else reader.value?.scrollTo(0, 0)
      await load()
    } catch (err) {
      if (valid()) actionError.value = (err as { status?: number }).status === 409
        ? 'This note changed elsewhere. Copy your draft before reopening it.' : errors.message(err) ?? ''
    } finally { saving.value = false }
  }
  async function bookmark(entry: Entry) {
    if (marking.value) return
    marking.value = true
    actionError.value = ''
    try {
      const saved = await api.bookmark(entry.id, !entry.bookmarked)
      if (!valid()) return
      const item = results.value.items.find(i => i.id === entry.id)
      if (item) item.bookmarked = saved
      if (current.value?.id === entry.id) current.value.bookmarked = saved
      if (filters.saved) await load()
    } catch (err) { if (valid()) actionError.value = errors.message(err) ?? '' }
    finally { marking.value = false }
  }
  function unload(event: BeforeUnloadEvent) {
    if (dirty.value) { event.preventDefault(); event.returnValue = true }
  }
  onBeforeRouteLeave(() => {
    // Opening a reader changes the list width and can clamp its scroll offset.
    // Keep the original browse position when following a session link.
    if (!selected.value) remember()
    return allowLeave()
  })
  onBeforeRouteUpdate((to, from) => to.query.entry === from.query.entry || allowLeave())
  onMounted(() => { void load(); if (selected.value) void read(); window.addEventListener('beforeunload', unload) })
  watch(selected, read)
  onScopeDispose(() => {
    disposed = true
    clearTimeout(timer)
    listing?.abort()
    reading?.abort()
    if (import.meta.client) window.removeEventListener('beforeunload', unload)
  })
  return { filters, filtered, results, list, reader, selected, current, draft, loading, saving, marking, listError, detailError, actionError,
    load, read, edit, open, close, cancel, save, bookmark, reset, changePage, remember }
}
