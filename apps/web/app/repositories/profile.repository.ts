import type { ApiClient } from '../utils/api/client'
import type { ProfileDto, UpdateProfileInput } from '../types/api/contracts'

export function createProfileRepository(api: ApiClient) {
  return {
    me: (signal?: AbortSignal) => api.request<ProfileDto>('/profile/me', { signal }),
    update: (body: UpdateProfileInput) => api.request<ProfileDto>('/profile/me', { method: 'PUT', body }),
  }
}
