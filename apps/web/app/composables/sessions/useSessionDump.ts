import { useWorkspace } from './useWorkspace'
import { useDumpsApi } from '../api/useDumpsApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import { draftKey, readDraft, writeDraft } from '../../utils/sessions/drafts'
import type { SavedDump } from '../../types/domain/models'
export function useSessionDump() {
  const workspace = useWorkspace(), api = useDumpsApi(), failures = useApiError(), account = useAuthStore(), generation = account.generation
  const key = draftKey(account.user?.id ?? '', workspace.id, 'dump')
  const input = ref(''), items = ref<SavedDump[]>([]), loading = ref(true), pending = ref(false), error = ref<string | null>(null), notice = ref<string | null>(null), removing = ref<SavedDump | null>(null)
  const { t } = useI18n()
  watch(input, value => { if (generation === account.generation) writeDraft(key, value || null) }, { flush: 'sync' })
  let version = 0
  async function load() {
    const request = ++version
    loading.value = true; error.value = null
    try { const group = await api.bySession(workspace.id); if (generation === account.generation && request === version) items.value = group.items.filter(item => item.type === 'save') }
    catch (failure) { if (generation === account.generation) error.value = failures.message(failure) }
    finally { if (request === version) loading.value = false }
  }
  async function submit(type: 'save' | 'trash') {
    if (pending.value || workspace.busy.value || !workspace.active.value || !input.value.trim() || input.value.trim().length > 10000) return
    ++version; loading.value = false
    pending.value = true; workspace.busy.value = true; error.value = null
    try {
      const group = await api.create({ sessionId: workspace.id, body: input.value.trim(), type })
      if (generation !== account.generation) return
      items.value = group.items.filter(item => item.type === 'save'); input.value = ''; writeDraft(key, null)
      notice.value = t(type === 'save' ? 'session.dump.saved' : 'session.dump.trashed')
    } catch (failure) { if (generation === account.generation) error.value = failures.message(failure) }
    finally { pending.value = false; workspace.busy.value = false }
  }
  async function remove() {
    if (!removing.value || pending.value || workspace.busy.value) return
    const id = removing.value.id
    ++version; loading.value = false
    pending.value = true; workspace.busy.value = true; error.value = null
    try { await api.removeSaved(id); if (generation === account.generation) { items.value = items.value.filter(item => item.id !== id); removing.value = null } }
    catch (failure) { if (generation === account.generation) error.value = failures.message(failure) }
    finally { pending.value = false; workspace.busy.value = false }
  }
  onMounted(() => { const value = readDraft(key); if (value && value.length <= 10000) input.value = value; void load() })
  return { workspace, input, items, loading, pending, error, notice, removing, load, submit, remove }
}
