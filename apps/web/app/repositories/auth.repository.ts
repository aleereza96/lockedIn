import type { ApiClient, ApiRequestOptions } from '../utils/api/client'
import type { AuthDto, UserDto, LoginInput, RegisterInput } from '../types/api/contracts'
import { isAuth, isUser } from '../utils/api/validation'

export function createAuthRepository(api: ApiClient) {
  return {
    login: (body: LoginInput) => api.request<AuthDto>('/auth/login', { method: 'POST', body }, isAuth),
    register: (body: RegisterInput) => api.request<AuthDto>('/auth/register', { method: 'POST', body }, isAuth),
    me: (options?: ApiRequestOptions) => api.request<UserDto>('/auth/me', options, isUser),
    logout: () => api.request<boolean>('/auth/logout', { method: 'POST' }),
  }
}
