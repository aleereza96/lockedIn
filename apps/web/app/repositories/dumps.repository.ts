import type { ApiClient } from '../utils/api/client'
import type { Page, PaginationQuery, SessionDumpDto, CreateDumpInput } from '../types/api/contracts'

export function createDumpsRepository(api: ApiClient) {
  return {
    list: (query?: PaginationQuery, signal?: AbortSignal) => api.request<Page<SessionDumpDto>>('/dumps', { query, signal }),
    bySession: (sessionId: number, signal?: AbortSignal) => api.request<SessionDumpDto>(`/dumps/${sessionId}`, { signal }),
    create: (body: CreateDumpInput) => api.request<SessionDumpDto>('/dumps', { method: 'POST', body }),
    removeSaved: (id: number) => api.request<void>(`/dumps/items/${id}`, { method: 'DELETE' }),
  }
}
