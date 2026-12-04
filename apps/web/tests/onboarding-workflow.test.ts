import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import { useOnboarding } from '../app/composables/onboarding/useOnboarding'
import { useAuthStore } from '../app/stores/auth.store'
import { createAuthRuntime } from '../app/utils/auth/runtime'
import { ApiError } from '../app/utils/api/errors'
const plan = { id: 73, name: 'growth', displayName: 'Growth', description: 'Start small', defaultSessionSecs: 900, escalationEnabled: true }
const user = { id: '1', username: 'learner', email: 'learner@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 }
const plans = { list: vi.fn(), choose: vi.fn() }, account = { me: vi.fn() }, replace = vi.fn()
beforeEach(() => {
  vi.resetAllMocks(); setActivePinia(createPinia()); useAuthStore().setUser(user)
  const runtime = createAuthRuntime(), expired = ref(false)
  vi.stubGlobal('ref', ref); vi.stubGlobal('onScopeDispose', vi.fn())
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { plans, auth: account }, $authRuntime: runtime }))
  vi.stubGlobal('useState', () => expired)
  vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
  vi.stubGlobal('useRoute', () => ({ query: { returnTo: '/map?topic=7' } }))
  vi.stubGlobal('useRouter', () => ({ replace }))
})
describe('onboarding persistence', () => {
  it('loads all plan pages without hardcoded IDs or durations', async () => {
    plans.list.mockResolvedValueOnce({ content: [plan], totalPages: 2 }).mockResolvedValueOnce({ content: [{ ...plan, id: 81 }], totalPages: 2 })
    const flow = useOnboarding(); await flow.load()
    expect(flow.plans.value.map(item => item.id)).toEqual([73, 81]); expect(flow.plans.value[0]?.defaultSessionSecs).toBe(900)
    expect(plans.list).toHaveBeenCalledTimes(2)
  })
  it('keeps the selection and blocks navigation when saving fails', async () => {
    plans.choose.mockRejectedValue(new ApiError('unavailable', 503))
    const flow = useOnboarding(); flow.selectedId.value = 73; await flow.finish()
    expect(flow.selectedId.value).toBe(73); expect(flow.saving.value).toBe(false)
    expect(flow.saveError.value).toBe('errors.unavailable'); expect(replace).not.toHaveBeenCalled(); expect(account.me).not.toHaveBeenCalled()
  })
  it('allows retry after the choice saved but refreshing the identity failed', async () => {
    plans.choose.mockResolvedValue(plan)
    account.me.mockRejectedValueOnce(new ApiError('unavailable', 503)).mockResolvedValueOnce({ ...user, plan, avgSessionSecs: 900 })
    const flow = useOnboarding(); flow.selectedId.value = 73
    await flow.finish(); expect(replace).not.toHaveBeenCalled(); expect(flow.selectedId.value).toBe(73)
    await flow.finish(); expect(useAuthStore().user?.plan?.id).toBe(73)
    expect(replace).toHaveBeenCalledWith('/map?topic=7'); expect(flow.saveError.value).toBeNull()
  })
  it('prevents duplicate choices and ignores completion after an account change', async () => {
    let resolve!: (value: typeof plan) => void
    plans.choose.mockReturnValue(new Promise(done => { resolve = done }))
    const flow = useOnboarding(); flow.selectedId.value = 73
    const pending = flow.finish(); await flow.finish(); expect(plans.choose).toHaveBeenCalledOnce()
    useAuthStore().reset(); resolve(plan); await pending
    expect(account.me).not.toHaveBeenCalled(); expect(replace).not.toHaveBeenCalled()
  })
})
