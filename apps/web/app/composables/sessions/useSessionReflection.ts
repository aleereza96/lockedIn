import { useWorkspace } from './useWorkspace'
import { useReflectionsApi } from '../api/useReflectionsApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import { useTopicsStore } from '../../stores/topics.store'
import { normalizeApiError } from '../../utils/api/errors'
import { draftKey, readDraft, writeDraft } from '../../utils/sessions/drafts'
import type { Reflection, FocusRating } from '../../types/domain/models'
export function useSessionReflection() {
  const workspace = useWorkspace(), api = useReflectionsApi(), failures = useApiError(), account = useAuthStore(), topics = useTopicsStore(), router = useRouter(), generation = account.generation
  const key = draftKey(account.user?.id ?? '', workspace.id, 'reflection')
  const body = ref(''), rating = ref<FocusRating | null>(null), existing = ref<Reflection | null>(null), recovered = ref<{ body: string; rating: FocusRating | null } | null>(null)
  const ready = ref(false), loading = ref(true), pending = ref(false), conflicted = ref(false), error = ref<string | null>(null)
  const { t } = useI18n()
  let installing = false
  function persist() { if (!installing && generation === account.generation) writeDraft(key, JSON.stringify({ body: body.value, rating: rating.value })) }
  watch([body, rating], persist, { flush: 'sync' })
  async function load() {
    ready.value = false; loading.value = true; error.value = null; conflicted.value = false
    try {
      let value: Reflection | null = null
      try { value = await api.bySession(workspace.id) } catch (failure) { if (normalizeApiError(failure).kind !== 'not-found') throw failure }
      if (generation !== account.generation) return
      existing.value = value; installing = true; body.value = value?.body ?? ''; rating.value = value?.focusRating ?? null; installing = false
      ready.value = true
      recovered.value = null
      const raw = readDraft(key)
      if (raw) {
        try {
          const draft: unknown = JSON.parse(raw)
          if (typeof draft === 'object' && draft !== null && 'body' in draft && typeof draft.body === 'string' && draft.body.length <= 100000 && 'rating' in draft && (draft.rating === null || draft.rating === 0 || draft.rating === 1 || draft.rating === 2) && (draft.body !== body.value || draft.rating !== rating.value)) recovered.value = { body: draft.body, rating: draft.rating }
        } catch { writeDraft(key, null) }
      }
    } catch (failure) { if (generation === account.generation) error.value = failures.message(failure) }
    finally { loading.value = false }
  }
  function restore() { if (recovered.value) { const value = recovered.value; recovered.value = null; body.value = value.body; rating.value = value.rating } }
  function discard() { recovered.value = null; writeDraft(key, null) }
  async function save() {
    if (!ready.value || loading.value || pending.value || workspace.busy.value || workspace.active.value || recovered.value || conflicted.value || body.value.trim().length < 11 || body.value.trim().length > 100000) return false
    pending.value = true; workspace.busy.value = true; error.value = null
    const input = { body: body.value.trim(), ...(rating.value === null ? {} : { focusRating: rating.value }) }
    try {
      if (existing.value) await api.update(existing.value.id, input)
      else await api.create({ ...input, sessionId: workspace.id })
      if (generation !== account.generation) return false
      writeDraft(key, null); topics.loaded = false; workspace.busy.value = false
      await router.push({ path: '/map', query: workspace.session.value ? { topic: workspace.session.value.topicId } : {} })
      return true
    } catch (failure) {
      if (generation === account.generation) {
        if (normalizeApiError(failure).kind === 'conflict') { conflicted.value = true; error.value = t('session.reflection.conflict') }
        else error.value = failures.message(failure)
      }
      return false
    } finally { pending.value = false; workspace.busy.value = false }
  }
  onMounted(load)
  return { workspace, body, rating, existing, recovered, ready, loading, pending, conflicted, error, load, save, restore, discard }
}
