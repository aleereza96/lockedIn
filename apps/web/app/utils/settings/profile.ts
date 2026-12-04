import type { UpdateProfileInput } from '../../types/api/contracts'
export interface ProfileForm { firstName: string; lastName: string; email: string; avatar: string }
export function profileInput(form: ProfileForm): UpdateProfileInput {
  return { firstName: form.firstName.trim(), lastName: form.lastName.trim(), avatar: form.avatar.trim(), ...(form.email.trim() ? { email: form.email.trim() } : {}) }
}
export function validProfile(form: ProfileForm): boolean {
  const email = form.email.trim(), avatar = form.avatar.trim()
  if (form.firstName.trim().length > 100 || form.lastName.trim().length > 100 || email.length > 254 || avatar.length > 2048) return false
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false
  if (avatar) { try { if (new URL(avatar).protocol !== 'https:') return false } catch { return false } }
  return true
}
