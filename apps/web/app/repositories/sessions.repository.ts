import { validActivity } from '../utils/progress/activity'
import type { ApiClient } from '../utils/api/client'
import type { ActivityDto, Page, PaginationQuery, SessionDto, StartSessionInput, StopSessionInput, SessionNotesInput } from '../types/api/contracts'

export function createSessionsRepository(api: ApiClient) {
  return {
    activity: (timeZone: string, signal: AbortSignal) => api.request<ActivityDto>(
      '/sessions/activity', { query: { timeZone }, signal },
      (value): value is ActivityDto => validActivity(value, timeZone),
    ),
    list: (query?: PaginationQuery & { status?: SessionDto['status'] }, signal?: AbortSignal) => api.request<Page<SessionDto>>('/sessions', { query, signal }),
    get: (id: number, signal?: AbortSignal) => api.request<SessionDto>(`/sessions/${id}`, { signal }),
    active: (signal?: AbortSignal) => api.request<SessionDto | null>('/sessions/active-session', { signal }),
    start: (body: StartSessionInput) => api.request<SessionDto>('/sessions/start', { method: 'POST', body }),
    stop: (body: StopSessionInput) => api.request<SessionDto>('/sessions/stop', { method: 'POST', body }),
    pause: (sessionId: number) => api.request<SessionDto>('/sessions/pause', { method: 'POST', body: { sessionId } }),
    resume: (sessionId: number) => api.request<SessionDto>('/sessions/resume', { method: 'POST', body: { sessionId } }),
    updateNotes: (body: SessionNotesInput) => api.request<SessionDto>('/sessions/notes', { method: 'PUT', body }),
  }
}
