import { computed, onScopeDispose, reactive, ref } from 'vue'
import { useProfileApi } from '../api/useProfileApi'
import { useSettingsApi } from '../api/useSettingsApi'
import { useApiError } from '../api/useApiError'
import { useAuthStore } from '../../stores/auth.store'
import { usePreferencesStore } from '../../stores/preferences.store'
import { normalizeApiError } from '../../utils/api/errors'
import { profileInput, validProfile, type ProfileForm } from '../../utils/settings/profile'
import type { Profile, ProgressionSettings } from '../../types/domain/models'
export function useAccountSettings() {
  const profileApi = useProfileApi(), settingsApi = useSettingsApi(), account = useAuthStore(), preferences = usePreferencesStore(), failures = useApiError()
  const generation = account.generation
  let alive = true, profileRequest = 0, settingsRequest = 0
  const valid = () => alive && generation === account.generation
  const form = reactive<ProfileForm>({ firstName: '', lastName: '', email: '', avatar: '' })
  const baseline = ref<ProfileForm | null>(null), profileReady = ref(false), profileLoading = ref(false), profileSaving = ref(false), profileError = ref<string | null>(null), profileSaved = ref(false)
  const progression = ref<ProgressionSettings | null>(null), choice = ref<'default' | 'on' | 'off'>('default'), settingsLoading = ref(false), settingsSaving = ref(false), settingsError = ref<string | null>(null), settingsSaved = ref(false)
  const profileDirty = computed(() => baseline.value !== null && JSON.stringify(form) !== JSON.stringify(baseline.value))
  const override = computed(() => choice.value === 'default' ? null : choice.value === 'on')
  const settingsDirty = computed(() => progression.value !== null && progression.value.override !== override.value)
  const busy = computed(() => profileSaving.value || settingsSaving.value)
  function installProfile(value: Profile | null) {
    const next = { firstName: value?.firstName ?? '', lastName: value?.lastName ?? '', email: value?.email ?? account.user?.email ?? '', avatar: value?.avatar ?? '' }
    Object.assign(form, next); baseline.value = { ...next }; profileReady.value = true
  }
  function installSettings(value: ProgressionSettings) {
    progression.value = value; choice.value = value.override === null ? 'default' : value.override ? 'on' : 'off'
    preferences.progression = value; preferences.loaded = true
  }
  async function loadProfile() {
    if (profileSaving.value || profileDirty.value) return
    const request = ++profileRequest
    profileLoading.value = true; profileError.value = null
    try {
      let value: Profile | null = null
      try { value = await profileApi.me() } catch (failure) { if (normalizeApiError(failure).kind !== 'not-found') throw failure }
      if (valid() && request === profileRequest) installProfile(value)
    } catch (failure) { if (valid() && request === profileRequest) profileError.value = failures.message(failure) }
    finally { if (valid() && request === profileRequest) profileLoading.value = false }
  }
  async function loadSettings() {
    if (settingsSaving.value || settingsDirty.value) return
    const request = ++settingsRequest
    settingsLoading.value = true; settingsError.value = null
    try { const value = await settingsApi.get(); if (valid() && request === settingsRequest) installSettings(value) }
    catch (failure) { if (valid() && request === settingsRequest) settingsError.value = failures.message(failure) }
    finally { if (valid() && request === settingsRequest) settingsLoading.value = false }
  }
  async function saveProfile() {
    if (!valid() || busy.value || !profileReady.value || !profileDirty.value || !validProfile(form)) return false
    profileSaving.value = true; profileSaved.value = false; profileError.value = null; ++profileRequest
    try {
      const value = await profileApi.update(profileInput(form))
      if (!valid()) return false
      installProfile(value); profileSaved.value = true; return true
    } catch (failure) { if (valid()) profileError.value = failures.message(failure); return false }
    finally { if (valid()) profileSaving.value = false }
  }
  async function saveSettings() {
    if (!valid() || busy.value || !progression.value || !settingsDirty.value) return false
    settingsSaving.value = true; settingsSaved.value = false; settingsError.value = null; ++settingsRequest
    try {
      const value = await settingsApi.update({ escalationEnabled: override.value })
      if (!valid()) return false
      installSettings(value); settingsSaved.value = true; return true
    } catch (failure) { if (valid()) settingsError.value = failures.message(failure); return false }
    finally { if (valid()) settingsSaving.value = false }
  }
  function resetProfile() { if (!profileSaving.value && baseline.value) { Object.assign(form, baseline.value); profileSaved.value = false } }
  function resetSettings() { if (!settingsSaving.value && progression.value) { installSettings(progression.value); settingsSaved.value = false } }
  onScopeDispose(() => { alive = false })
  return { form, profileReady, profileLoading, profileSaving, profileError, profileSaved, profileDirty, profileValid: computed(() => validProfile(form)), progression, choice, settingsLoading, settingsSaving, settingsError, settingsSaved, settingsDirty, busy, dirty: computed(() => profileDirty.value || settingsDirty.value), loadProfile, loadSettings, saveProfile, saveSettings, resetProfile, resetSettings }
}
