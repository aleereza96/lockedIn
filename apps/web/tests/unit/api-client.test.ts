import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from '../../app/utils/api/client'
import { ApiError, normalizeApiError } from '../../app/utils/api/errors'

describe('API transport boundary', () => {
  it('unwraps payloads, preserves cancellation, and disables retries', async () => {
    const fetcher = vi.fn().mockResolvedValue({ payload: { id: 3 }, timestamp: 1 })
    const controller = new AbortController()
    const api = createApiClient(fetcher)
    expect(await api.request('/sessions/start', { method: 'POST', body: { topicId: 1 }, signal: controller.signal })).toEqual({ id: 3 })
    expect(fetcher).toHaveBeenCalledWith('/sessions/start', expect.objectContaining({ retry: 0, credentials: 'same-origin', signal: controller.signal }))
  })
  it('accepts the backend void-deletion envelope', async () => {
    const api = createApiClient(vi.fn().mockResolvedValue({ timestamp: 1 }))
    expect(await api.request<void>('/topics/1', { method: 'DELETE' })).toBeUndefined()
  })
  it('rejects malformed envelopes instead of treating them as domain data', async () => {
    const api = createApiClient(vi.fn().mockResolvedValue({ message: 'not an envelope' }))
    await expect(api.request('/topics')).rejects.toMatchObject({ kind: 'unexpected', status: 502 })
  })
  it('supports runtime contract validation', async () => {
    const api = createApiClient(vi.fn().mockResolvedValue({ payload: 'wrong', timestamp: 1 }))
    await expect(api.request('/topics', {}, (value): value is number => typeof value === 'number')).rejects.toBeInstanceOf(ApiError)
  })
  it('normalizes unauthorized responses without exposing raw data in the message', async () => {
    const expired = vi.fn()
    const api = createApiClient(vi.fn().mockRejectedValue({ statusCode: 401, data: { message: 'private details' } }), expired)
    await expect(api.request('/auth/me')).rejects.toMatchObject({ kind: 'unauthenticated', message: 'API request failed: unauthenticated' })
    expect(expired).toHaveBeenCalledOnce()
  })
  it('distinguishes cancellation from network failures', async () => {
    const controller = new AbortController()
    controller.abort()
    const api = createApiClient(vi.fn().mockRejectedValue(new Error('aborted')))
    await expect(api.request('/topics', { signal: controller.signal })).rejects.toMatchObject({ kind: 'cancelled' })
    expect(normalizeApiError(new TypeError('network failed')).kind).toBe('unavailable')
  })
  it('prevents absolute URLs from bypassing the same-origin base', async () => {
    const fetcher = vi.fn()
    await expect(createApiClient(fetcher).request('//attacker.invalid')).rejects.toBeInstanceOf(ApiError)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
