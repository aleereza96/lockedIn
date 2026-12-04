import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { useAccountSettings } from '../app/composables/settings/useAccountSettings'
import { useAuthStore } from '../app/stores/auth.store'
import { usePreferencesStore } from '../app/stores/preferences.store'
import { ApiError } from '../app/utils/api/errors'
import { profileInput, validProfile } from '../app/utils/settings/profile'
import type { Profile } from '../app/types/domain/models'
const profile = { id: '4', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', avatar: '' }
const profileApi = { me: vi.fn(), update: vi.fn() }, settingsApi = { get: vi.fn(), update: vi.fn() }
const scopes: ReturnType<typeof effectScope>[] = []
function flow() { const scope = effectScope(); scopes.push(scope); return scope.run(useAccountSettings)! }
function deferred<T>() { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done }); return { promise, resolve } }
beforeEach(() => {
  vi.resetAllMocks(); setActivePinia(createPinia())
  useAuthStore().setUser({ id: '1', username: 'ada', email: 'account@example.com', plan: null, avgSessionSecs: 0, totalSessions: 0 })
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { profile: profileApi, settings: settingsApi } }))
  vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
})
afterEach(() => { scopes.splice(0).forEach(scope => scope.stop()); vi.unstubAllGlobals() })
describe('account settings', () => {
  it('treats a missing optional profile as a form without hiding other lookup failures', async () => {
    profileApi.me.mockRejectedValueOnce(new ApiError('not-found', 404)).mockRejectedValueOnce(new ApiError('unavailable', 503))
    const first = flow(); await first.loadProfile()
    expect(first.profileReady.value).toBe(true); expect(first.form.email).toBe('account@example.com')
    const second = flow(); await second.loadProfile()
    expect(second.profileReady.value).toBe(false); expect(second.profileError.value).toBe('errors.unavailable')
  })
  it('preserves a failed profile edit for retry and sends only valid contact data', async () => {
    profileApi.me.mockResolvedValue(profile); profileApi.update.mockRejectedValueOnce(new ApiError('unavailable', 503)).mockResolvedValueOnce({ ...profile, firstName: 'Grace' })
    const value = flow(); await value.loadProfile(); value.form.firstName = 'Grace'; value.form.email = ''
    await value.saveProfile()
    expect(value.form.firstName).toBe('Grace'); expect(value.profileDirty.value).toBe(true); expect(value.profileError.value).toBe('errors.unavailable')
    expect(profileApi.update).toHaveBeenLastCalledWith({ firstName: 'Grace', lastName: 'Lovelace', avatar: '' })
    await value.saveProfile(); expect(value.profileDirty.value).toBe(false); expect(value.profileSaved.value).toBe(true)
  })
  it('restores the plan default by sending null rather than the current effective value', async () => {
    settingsApi.get.mockResolvedValue({ enabled: false, override: false }); settingsApi.update.mockResolvedValue({ enabled: true, override: null })
    const value = flow(); await value.loadSettings(); value.choice.value = 'default'; await value.saveSettings()
    expect(settingsApi.update).toHaveBeenCalledWith({ escalationEnabled: null })
    expect(usePreferencesStore().progression).toEqual({ enabled: true, override: null }); expect(value.settingsDirty.value).toBe(false)
  })
  it('rejects obsolete account responses and responses after leaving the settings page', async () => {
    const first = deferred<Profile>(); profileApi.me.mockReturnValue(first.promise)
    const value = flow(), loading = value.loadProfile(); useAuthStore().reset(); first.resolve(profile); await loading
    expect(value.profileReady.value).toBe(false)
    const second = deferred<Profile>(); profileApi.me.mockReturnValue(second.promise)
    const left = flow(), pending = left.loadProfile(); scopes.at(-1)!.stop(); second.resolve(profile); await pending
    expect(left.profileReady.value).toBe(false)
  })
  it('blocks duplicate saves and keeps form reset local', async () => {
    profileApi.me.mockResolvedValue(profile); const response = deferred<Profile>(); profileApi.update.mockReturnValue(response.promise)
    const value = flow(); await value.loadProfile(); value.form.lastName = 'Hopper'; const saving = value.saveProfile(); await value.saveProfile()
    expect(profileApi.update).toHaveBeenCalledOnce(); response.resolve({ ...profile, lastName: 'Hopper' }); await saving
    value.form.lastName = 'Draft'; value.resetProfile(); expect(value.form.lastName).toBe('Hopper'); expect(profileApi.update).toHaveBeenCalledOnce()
  })
  it('validates lengths, contact email and avatar before submitting', () => {
    expect(validProfile({ ...profile, firstName: 'A'.repeat(101) })).toBe(false)
    expect(validProfile({ ...profile, email: 'invalid' })).toBe(false)
    expect(validProfile({ ...profile, avatar: 'javascript:alert(1)' })).toBe(false)
    expect(validProfile({ ...profile, avatar: 'https://example.com/photo.png' })).toBe(true)
    expect(profileInput({ ...profile, firstName: ' Ada ', email: '' })).not.toHaveProperty('email')
  })
})
