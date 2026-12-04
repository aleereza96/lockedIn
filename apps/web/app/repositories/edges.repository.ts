import type { ApiClient } from '../utils/api/client'
import type { Page, PaginationQuery, EdgeDto, EdgeInput } from '../types/api/contracts'

export function createEdgesRepository(api: ApiClient) {
  return {
    list: (query?: PaginationQuery, signal?: AbortSignal) => api.request<Page<EdgeDto>>('/edges', { query, signal }),
    get: (id: number, signal?: AbortSignal) => api.request<EdgeDto>(`/edges/${id}`, { signal }),
    create: (body: EdgeInput) => api.request<EdgeDto>('/edges', { method: 'POST', body }),
    update: (id: number, body: Partial<EdgeInput>) => api.request<EdgeDto>(`/edges/${id}`, { method: 'PUT', body }),
    remove: (id: number) => api.request<void>(`/edges/${id}`, { method: 'DELETE' }),
  }
}
