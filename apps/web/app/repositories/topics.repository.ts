import type { ApiClient } from '../utils/api/client'
import type { Page, PaginationQuery, TopicDto, TopicInput } from '../types/api/contracts'

export function createTopicsRepository(api: ApiClient) {
  return {
    list: (query?: PaginationQuery, signal?: AbortSignal) => api.request<Page<TopicDto>>('/topics', { query, signal }),
    get: (id: number, signal?: AbortSignal) => api.request<TopicDto>(`/topics/${id}`, { signal }),
    create: (body: TopicInput) => api.request<TopicDto>('/topics', { method: 'POST', body }),
    update: (id: number, body: Partial<TopicInput>) => api.request<TopicDto>(`/topics/${id}`, { method: 'PUT', body }),
    remove: (id: number) => api.request<void>(`/topics/${id}`, { method: 'DELETE' }),
  }
}
