import { usePlansApi } from '../api/usePlansApi'
import { useApiError } from '../api/useApiError'
import { useAuth } from '../auth/useAuth'
import { useAuthStore } from '../../stores/auth.store'
import { afterAuthentication } from '../../utils/auth/navigation'
import type { Plan } from '../../types/domain/models'

export function useOnboarding() {
  const api = usePlansApi(), failures = useApiError(), auth = useAuth(), account = useAuthStore()
  const router = useRouter(), route = useRoute()
  const plans = ref<Plan[]>([]), selectedId = ref<number | null>(null)
  const loading = ref(true), saving = ref(false), loadError = ref<string | null>(null), saveError = ref<string | null>(null)
  const controller = new AbortController()
  onScopeDispose(() => controller.abort())
  async function load() {
    loading.value = true; loadError.value = null
    const generation = account.generation
    try {
      const result: Plan[] = []
      let page = 1, total = 1
      do {
        const response = await api.list({ page, limit: 100 }, controller.signal)
        result.push(...response.content); total = response.totalPages; page++
      } while (page <= total)
      if (generation === account.generation) plans.value = result
    } catch (error) { loadError.value = failures.message(error) }
    finally { loading.value = false }
  }
  async function finish() {
    if (saving.value || selectedId.value === null) return
    saving.value = true; saveError.value = null
    const generation = account.generation
    try {
      await api.choose(selectedId.value)
      if (generation !== account.generation) return
      await auth.restore(true)
      if (account.user?.plan) await router.replace(afterAuthentication(true, route.query.returnTo))
    } catch (error) { saveError.value = failures.message(error) }
    finally { saving.value = false }
  }
  return { plans, selectedId, loading, saving, loadError, saveError, load, finish }
}
