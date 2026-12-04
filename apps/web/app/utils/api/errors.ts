export type ApiErrorKind = 'throttled' | 'validation' | 'unauthenticated' | 'forbidden' | 'not-found' | 'conflict' | 'unavailable' | 'cancelled' | 'unexpected'
export class ApiError extends Error {
  constructor(public readonly kind: ApiErrorKind, public readonly status: number, public readonly messages: readonly string[] = []) {
    // UI must translate kind; server messages are available for field diagnostics only.
    super(`API request failed: ${kind}`)
    this.name = 'ApiError'
  }
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isRecord(error) && (error.name === 'AbortError' || (isRecord(error.cause) && error.cause.name === 'AbortError'))) return new ApiError('cancelled', 0)
  const data = isRecord(error) && isRecord(error.data) ? error.data : undefined
  const statusValue = isRecord(error) ? error.statusCode ?? error.status ?? (isRecord(error.response) ? error.response.status : undefined) : undefined
  const status = typeof statusValue === 'number' ? statusValue : 0
  const kind: ApiErrorKind = status === 400 || status === 422 ? 'validation' : status === 401 ? 'unauthenticated' : status === 403 ? 'forbidden' : status === 404 ? 'not-found' : status === 409 ? 'conflict' : status === 429 ? 'throttled' : status === 0 || status >= 500 ? 'unavailable' : 'unexpected'
  // H3 errors may wrap upstream errors under data.
  const body = data && isRecord(data.data) ? data.data : data
  const message = body?.message
  const messages = Array.isArray(message) ? message.filter((item): item is string => typeof item === 'string') : typeof message === 'string' ? [message] : []
  return new ApiError(kind, status, messages)
}
