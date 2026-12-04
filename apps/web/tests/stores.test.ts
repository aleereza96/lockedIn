import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuthStore } from '../app/stores/auth.store'
import { sessionElapsed } from '../app/stores/sessions.store'
import type { Session } from '../app/types/domain/models'
describe('state boundaries', () => {
  beforeEach(() => setActivePinia(createPinia()))
  it('invalidates in-flight account work on every reset', () => {
    const auth = useAuthStore()
    const before = auth.generation
    auth.reset(); auth.reset()
    expect(auth.generation).toBeGreaterThan(before + 1)
    expect(auth.user).toBeNull()
  })
  it('derives elapsed time and freezes paused/ended snapshots', () => {
    const session = { netFocusSecs: 12, status: 'active', isPaused: false } as Session
    expect(sessionElapsed(session, 1000, 6500)).toBe(17)
    expect(sessionElapsed({ ...session, isPaused: true }, 1000, 6500)).toBe(12)
    expect(sessionElapsed({ ...session, status: 'saved' }, 1000, 6500)).toBe(12)
    expect(sessionElapsed(session, 6500, 1000)).toBe(12)
  })
})

describe('shared request sequencing', () => {
  it('starts fresh for an isolated Pinia instance', () => {
    setActivePinia(createPinia())
    const first = useAuthStore()
    first.reset()
    setActivePinia(createPinia())
    expect(useAuthStore().generation).toBe(0)
    expect(useAuthStore().user).toBeNull()
  })
})
