import type { ApiClient } from '../utils/api/client'
import { isRecord } from '../utils/api/errors'

export function createFeaturesRepository(api: ApiClient) {
  return {
    async reflectionCount(signal: AbortSignal): Promise<number | null> {
      try {
        const flags = await api.request<unknown>('/features', { signal })
        if (!isRecord(flags) || flags['progress.reflection-count'] !== true) return null
        const value = await api.request<unknown>('/features/reflection-count', { signal })
        if (isRecord(value) && typeof value.count === 'number' && Number.isSafeInteger(value.count) && value.count >= 0) return value.count
      } catch {
        // Optional previews may be disabled between discovery and the data request.
      }
      return null
    },
  }
}
