import { defineStore } from 'pinia'
import type { Topic } from '../types/domain/models'
export const useTopicsStore = defineStore('topics', {
  state: () => ({ requestSequence: 0, loaded: false, items: [] as Topic[], selectedId: null as number | null, totalPages: 0 }),
  actions: { reset() { this.$reset() } },
})
