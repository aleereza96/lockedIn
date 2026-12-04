import type { ApiClient } from '../utils/api/client'
import type { Page, PaginationQuery, ReflectionDto, CreateReflectionInput, UpdateReflectionInput } from '../types/api/contracts'

export function createReflectionsRepository(api: ApiClient) {
  return {
    list: (query?: PaginationQuery, signal?: AbortSignal) => api.request<Page<ReflectionDto>>('/reflections', { query, signal }),
    get: (id: number, signal?: AbortSignal) => api.request<ReflectionDto>(`/reflections/${id}`, { signal }),
    bySession: (sessionId: number, signal?: AbortSignal) => api.request<ReflectionDto>(`/reflections/session/${sessionId}`, { signal }),
    create: (body: CreateReflectionInput) => api.request<ReflectionDto>('/reflections', { method: 'POST', body }),
    update: (id: number, body: UpdateReflectionInput) => api.request<ReflectionDto>(`/reflections/${id}`, { method: 'PUT', body }),
  }
}
