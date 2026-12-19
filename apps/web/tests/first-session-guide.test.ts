import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { computed, effectScope, nextTick, ref, watch } from 'vue'
import { useFirstSessionGuide } from '../app/composables/onboarding/useFirstSessionGuide'
import { useAuthStore } from '../app/stores/auth.store'

const user = { id: '1', username: 'learner', email: 'learner@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 }
const storage = new Map<string, string>()
let scope: ReturnType<typeof effectScope>
let state = ref<Record<string, number | 'dismissed' | null>>({})

beforeEach(() => {
  scope = effectScope()
  storage.clear()
  state = ref({})
  setActivePinia(createPinia())
  useAuthStore().setUser(user)
  vi.stubGlobal('computed', computed)
  vi.stubGlobal('watch', watch)
  vi.stubGlobal('onMounted', (callback: () => void) => callback())
  vi.stubGlobal('useState', () => state)
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  })
})

afterEach(() => {
  scope.stop()
  vi.unstubAllGlobals()
})

function openGuide() {
  return scope.run(useFirstSessionGuide)!
}

it('resumes the first topic after reloading and shares progress across screens', () => {
  const map = openGuide(), session = openGuide()
  expect(map.enabled.value).toBe(true)
  expect(map.topicId.value).toBeNull()
  map.followTopic(42)
  expect(session.topicId.value).toBe(42)

  state = ref({})
  expect(openGuide().topicId.value).toBe(42)
})

it('remembers dismissal across reloads without dismissing for another account', async () => {
  openGuide().dismiss()
  state = ref({})
  const guide = openGuide()
  expect(guide.enabled.value).toBe(false)

  const account = useAuthStore()
  account.setUser({ ...user, id: '2' })
  await nextTick()
  expect(guide.enabled.value).toBe(true)
  expect(guide.topicId.value).toBeNull()
  account.setUser(user)
  await nextTick()
  expect(guide.enabled.value).toBe(false)
})
