import type { ApiClient } from '../utils/api/client'
import type { ProgressionSuggestionDto } from '../types/api/contracts'

export function createProgressionRepository(api: ApiClient) {
  return {
    suggestion: (signal?: AbortSignal) => api.request<ProgressionSuggestionDto>('/progression/suggestion', { signal }),
  }
}
