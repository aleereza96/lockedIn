import { ApiError, isRecord, normalizeApiError } from './errors'
export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: object
  query?: object
  signal?: AbortSignal
  timeout?: number
}
export type ApiFetcher = (path: string, options: ApiRequestOptions & { retry: 0; credentials: 'same-origin' }) => Promise<unknown>
export interface ApiClient { request<T>(path: string, options?: ApiRequestOptions, validate?: (value: unknown) => value is T): Promise<T> }
export function createApiClient(fetcher: ApiFetcher, onUnauthorized?: () => void): ApiClient {
  return {
    async request<T>(path: string, options: ApiRequestOptions = {}, validate?: (value: unknown) => value is T): Promise<T> {
      if (!path.startsWith('/') || path.startsWith('//') || path.includes('://')) throw new ApiError('unexpected', 0)
      try {
        const result = await fetcher(path, { timeout: 15000, ...options, retry: 0, credentials: 'same-origin' })
        // JSON omits an undefined payload for successful void deletions.
        if (options.method === 'DELETE' && isRecord(result) && typeof result.timestamp === 'number' && !('payload' in result)) return undefined as T
        if (!isRecord(result) || !('payload' in result) || typeof result.timestamp !== 'number' || (validate && !validate(result.payload))) throw new ApiError('unexpected', 502)
        return result.payload as T
      } catch (error: unknown) {
        const normalized = options.signal?.aborted ? new ApiError('cancelled', 0) : normalizeApiError(error)
        if (normalized.kind === 'unauthenticated') onUnauthorized?.()
        throw normalized
      }
    },
  }
}
