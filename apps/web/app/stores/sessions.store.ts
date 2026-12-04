import { defineStore } from 'pinia'
import type { Session } from '../types/domain/models'
export function sessionElapsed(session: Session | null, observedAt: number, now: number): number {
  if (!session) return 0
  const delta = session.status === 'active' && !session.isPaused ? Math.max(0, Math.floor((now - observedAt) / 1000)) : 0
  return session.netFocusSecs + delta
}
export const useSessionsStore = defineStore('sessions', {
  state: () => ({ requestSequence: 0, loaded: false, active: null as Session | null, observedAt: 0 }),
  actions: {
    accept(session: Session | null) { this.active = session; this.observedAt = Date.now() },
    reset() { this.$reset() },
  },
})
