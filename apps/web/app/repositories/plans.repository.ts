import type { ApiClient } from '../utils/api/client'
import type { Page, PlanDto, PaginationQuery } from '../types/api/contracts'

export function createPlansRepository(api: ApiClient) {
  return {
    list: (query?: PaginationQuery, signal?: AbortSignal) => api.request<Page<PlanDto>>('/plans', { query, signal }),
    choose: (id: number) => api.request<PlanDto>(`/plans/${id}`, { method: 'POST' }),
  }
}
