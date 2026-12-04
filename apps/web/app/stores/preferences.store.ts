import { defineStore } from 'pinia'
import type { ProgressionSettings } from '../types/domain/models'
export const usePreferencesStore = defineStore('preferences', {
  state: () => ({ loaded: false, progression: null as ProgressionSettings | null }),
  actions: { reset() { this.$reset() } },
})
