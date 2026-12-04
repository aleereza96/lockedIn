import { describe, expect, it } from 'vitest'
import { afterAuthentication, safeReturnTo } from '../app/utils/auth/navigation'
import { registrationErrors, validPassword } from '../app/utils/auth/validation'

describe('authentication navigation policy', () => {
  it.each(['https://other.test', '//other.test', '/\\other.test', '/%2fother.test', '/%5cother.test', '/map%0d%0aLocation:x', '/auth/login', '/auth%2flogin', '/onboarding', '/connection', '/%ZZ'])('rejects unsafe or looping return paths: %s', value => expect(safeReturnTo(value)).toBeNull())
  it('preserves local destinations through required onboarding', () => {
    expect(afterAuthentication(false, '/session/42?view=notes')).toBe('/onboarding?returnTo=%2Fsession%2F42%3Fview%3Dnotes')
    expect(afterAuthentication(true, '/session/42?view=notes')).toBe('/session/42?view=notes')
    expect(afterAuthentication(true, null)).toBe('/map')
    expect(afterAuthentication(false, null)).toBe('/onboarding')
  })
})

describe('registration boundary validation', () => {
  const valid = { username: ' Learner_1 ', email: 'learner@example.com', password: 'StudyPass123!', confirmPassword: 'StudyPass123!' }
  it('normalizes identifiers for validation without changing passwords', () => expect(registrationErrors(valid)).toEqual({}))
  it('checks lowercase, uppercase, digits and the backend symbol set', () => {
    for (const password of ['STUDYPASS123!', 'studypass123!', 'StudyPass!!!', 'StudyPass123', 'StudyPass123🙂']) expect(validPassword(password)).toBe(false)
    expect(validPassword('StudyPass123 ')).toBe(true)
    expect(validPassword('StudyPass123[')).toBe(true)
    expect(validPassword('StudyPass123/')).toBe(true)
  })
  it('rejects excess UTF-8 bytes even when character count is below 72', () => {
    const password = 'StudyPass1!' + '🙂'.repeat(16)
    expect(password.length).toBeLessThan(72)
    expect(registrationErrors({ ...valid, password, confirmPassword: password }).password).toBe('passwordBytes')
  })
  it('reports invalid identifiers and confirmation', () => {
    expect(registrationErrors({ ...valid, username: 'bad name', email: 'invalid', confirmPassword: 'different' })).toMatchObject({ username: 'username', email: 'email', confirmPassword: 'confirmation' })
  })
})
