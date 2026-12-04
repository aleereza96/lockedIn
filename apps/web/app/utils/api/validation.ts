import type { AuthDto, UserDto } from '../../types/api/contracts'
import { isRecord } from './errors'
export function isUser(value: unknown): value is UserDto {
  if (!isRecord(value)) return false
  const plan = value.plan
  if (value.emailVerifiedAt !== undefined && value.emailVerifiedAt !== null && (typeof value.emailVerifiedAt !== 'string' || !Number.isFinite(Date.parse(value.emailVerifiedAt)))) return false
  return typeof value.id === 'string' && typeof value.username === 'string' && typeof value.email === 'string' && typeof value.avgSessionSecs === 'number' && typeof value.totalSessions === 'number' && (plan === null || (isRecord(plan) && typeof plan.id === 'number' && typeof plan.name === 'string' && typeof plan.displayName === 'string' && typeof plan.description === 'string' && (plan.defaultSessionSecs === null || typeof plan.defaultSessionSecs === 'number') && typeof plan.escalationEnabled === 'boolean'))
}
export function isAuth(value: unknown): value is AuthDto {
  return isRecord(value) && isUser(value.user) && Array.isArray(value.permissions) && value.permissions.every((permission) => typeof permission === 'string')
}
