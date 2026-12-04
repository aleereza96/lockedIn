import { defineStore } from 'pinia'
import type { User } from '../types/domain/models'
export const useAuthStore = defineStore('auth', {
  state: () => ({ user: null as User | null, restored: false, pending: false, generation: 0 }),
  getters: { authenticated: state => state.user !== null },
  actions: {
    setUser(user: User | null) { this.user = user; this.restored = true },
    reset() { const next = this.generation + 1; this.$reset(); this.generation = next },
  },
})
