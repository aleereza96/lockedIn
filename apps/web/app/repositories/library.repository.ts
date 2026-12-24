import type { ApiClient } from '../utils/api/client'
import type { Results, Detail, Draft } from "../types/library/models"

export function createLibraryRepository(api: ApiClient) {
  return {
    list: (query: object, signal: AbortSignal) => api.request<Results>('/library', { query, signal }),
    get: (id: string, signal: AbortSignal) => api.request<Detail>('/library/' + id, { signal }),
    save: (body: Draft, id?: string) => api.request<Detail>(id ? '/library/' + id : '/library', { method: id ? 'PUT' : 'POST', body }),
    bookmark: (id: string, saved: boolean) => api.request<boolean>('/library/' + id + '/bookmark', { method: 'PUT', body: { saved } }),
  }
}
