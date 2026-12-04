import type { ApiClient } from '../utils/api/client'
import type { ProgressionSettingsDto, UpdateProgressionSettingsInput } from '../types/api/contracts'

export function createSettingsRepository(api: ApiClient) {
  return {
    get: (signal?: AbortSignal) => api.request<ProgressionSettingsDto>('/progression/settings', { signal }),
    update: (body: UpdateProgressionSettingsInput) => api.request<ProgressionSettingsDto>('/progression/settings', { method: 'PUT', body }),
  }
}
