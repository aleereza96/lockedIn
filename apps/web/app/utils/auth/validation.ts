export interface RegistrationFields { username: string; email: string; password: string; confirmPassword: string }
export type AuthField = keyof RegistrationFields
export type AuthValidationKey = 'required' | 'username' | 'email' | 'password' | 'passwordBytes' | 'confirmation'
// Match class-validator's current IsStrongPassword defaults, including its symbol set.
export function validPassword(value: string): boolean {
  return value.length >= 8 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value) && /[-#!$@£%^&*()_+|~=`{}[\]:";'<>?,./\\ ]/.test(value)
}
export function registrationErrors(fields: RegistrationFields): Partial<Record<AuthField, AuthValidationKey>> {
  const errors: Partial<Record<AuthField, AuthValidationKey>> = {}
  if (!/^[a-z0-9_]{3,20}$/.test(fields.username.trim().toLowerCase())) errors.username = 'username'
  if (fields.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim())) errors.email = 'email'
  if (!validPassword(fields.password)) errors.password = 'password'
  if (new TextEncoder().encode(fields.password).length > 72) errors.password = 'passwordBytes'
  if (!fields.confirmPassword || fields.password !== fields.confirmPassword) errors.confirmPassword = 'confirmation'
  return errors
}
