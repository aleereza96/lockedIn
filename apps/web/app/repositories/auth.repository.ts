import type { ApiClient, ApiRequestOptions } from '../utils/api/client'
import type { AuthDto, UserDto, LoginInput, RegisterInput } from '../types/api/contracts'
import { isAuth, isUser } from '../utils/api/validation'

export function createAuthRepository(api: ApiClient) {
  return {
    login: (body: LoginInput) => api.request<AuthDto>('/auth/login', { method: 'POST', body }, isAuth),
    register: (body: RegisterInput) => api.request<AuthDto>('/auth/register', { method: 'POST', body }, isAuth),
    me: (options?: ApiRequestOptions) => api.request<UserDto>('/auth/me', options, isUser),
    requestPasswordReset: (body: { email: string }) => api.request<boolean>('/auth/forgot-password', { method: 'POST', body }),
    resetPassword: (body: { token: string; password: string; confirmPassword: string }) => api.request<boolean>('/auth/reset-password', { method: 'POST', body }),
    requestVerification: (body: { email: string }) => api.request<boolean>('/auth/request-verification', { method: 'POST', body }),
    verifyEmail: (body: { token: string }) => api.request<boolean>('/auth/verify-email', { method: 'POST', body }),
    logout: () => api.request<boolean>('/auth/logout', { method: 'POST' }),
  }
}
