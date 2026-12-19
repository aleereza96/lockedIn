<script setup lang="ts">
import { useAccountSettings } from '../composables/settings/useAccountSettings'
import { useAuthStore } from '../stores/auth.store'
const { t } = useI18n(), router = useRouter(), account = useAuthStore()
useHead({ title: () => `${t('settings.title')} · intenti` })
const settings = useAccountSettings()
const { form, profileReady, profileLoading, profileSaving, profileError, profileSaved, profileDirty, profileValid, progression, choice, settingsLoading, settingsSaving, settingsError, settingsSaved, settingsDirty, busy, dirty } = settings
const destination = ref<string | null>(null)
let leaving = false
onBeforeRouteLeave(to => {
  if (!account.authenticated || leaving) return true
  if (busy.value) return false
  if (dirty.value) { destination.value = to.fullPath; return false }
  return true
})
async function discardAndLeave() { const target = destination.value; destination.value = null; if (target) { leaving = true; await router.push(target); leaving = false } }
function beforeUnload(event: BeforeUnloadEvent) { if (dirty.value || busy.value) { event.preventDefault(); event.returnValue = '' } }
onMounted(() => { void settings.loadProfile(); void settings.loadSettings(); window.addEventListener('beforeunload', beforeUnload) })
onScopeDispose(() => { if (typeof window !== 'undefined') window.removeEventListener('beforeunload', beforeUnload) })
</script>
<template>
  <div class="mx-auto max-w-3xl space-y-8 p-5 sm:p-8">
    <header><h1 class="text-3xl font-semibold text-white">{{ $t('settings.title') }}</h1><p class="mt-3 text-sm leading-6 text-slate-400">{{ $t('settings.intro') }}</p></header>
    <section class="border-t border-border pt-6" aria-labelledby="profile-heading">
      <h2 id="profile-heading" class="text-xl font-semibold text-white">{{ $t('settings.profile.title') }}</h2>
      <p class="mt-2 text-sm leading-6 text-slate-400">{{ $t('settings.profile.hint') }}</p>
      <p v-if="profileLoading" role="status" class="mt-5">{{ $t('common.loading') }}</p>
      <div v-else-if="!profileReady" class="mt-5 grid gap-3"><UiAlert v-if="profileError" tone="error">{{ profileError }}</UiAlert><UiButton variant="secondary" @click="settings.loadProfile">{{ $t('common.retry') }}</UiButton></div>
      <form v-else class="mt-5 grid gap-4" :aria-busy="profileSaving" @submit.prevent="settings.saveProfile">
        <div class="grid gap-5 sm:grid-cols-2">
          <UiField v-slot="field" :label="$t('settings.profile.firstName')"><UiInput :id="field.id" v-model="form.firstName" autocomplete="given-name" maxlength="100" :disabled="busy" /></UiField>
          <UiField v-slot="field" :label="$t('settings.profile.lastName')"><UiInput :id="field.id" v-model="form.lastName" autocomplete="family-name" maxlength="100" :disabled="busy" /></UiField>
        </div>
        <UiField v-slot="field" :label="$t('settings.profile.email')" :hint="$t('settings.profile.emailHint')"><UiInput :id="field.id" v-model="form.email" type="email" autocomplete="email" maxlength="254" :disabled="busy" :aria-describedby="field.describedBy" /></UiField>
        <UiField v-slot="field" :label="$t('settings.profile.avatar')" :hint="$t('settings.profile.avatarHint')"><UiInput :id="field.id" v-model="form.avatar" type="url" inputmode="url" maxlength="2048" :disabled="busy" :aria-describedby="field.describedBy" /></UiField>
        <UiAlert v-if="profileDirty && !profileValid" tone="error">{{ $t('settings.profile.invalid') }}</UiAlert>
        <UiAlert v-if="profileError" tone="error">{{ profileError }}</UiAlert>
        <p v-if="profileSaved && !profileDirty" role="status" class="text-sm text-accent">{{ $t('settings.saved') }}</p>
        <p v-else-if="profileDirty" role="status" class="text-sm text-slate-400">{{ $t('settings.unsaved') }}</p>
        <div class="flex flex-wrap items-center gap-3"><UiButton type="submit" :pending="profileSaving" :disabled="busy || !profileDirty || !profileValid">{{ $t('settings.profile.save') }}</UiButton><UiButton variant="secondary" :disabled="busy || !profileDirty" @click="settings.resetProfile">{{ $t('settings.reset') }}</UiButton></div>
      </form>
    </section>
    <section class="border-t border-border pt-6" aria-labelledby="progression-heading">
      <h2 id="progression-heading" class="text-xl font-semibold text-white">{{ $t('settings.progression.title') }}</h2>
      <p class="mt-2 text-sm leading-6 text-slate-400">{{ $t('settings.progression.hint') }}</p>
      <p v-if="settingsLoading" role="status" class="mt-5">{{ $t('common.loading') }}</p>
      <div v-else-if="!progression" class="mt-5 grid gap-3"><UiAlert v-if="settingsError" tone="error">{{ settingsError }}</UiAlert><UiButton variant="secondary" @click="settings.loadSettings">{{ $t('common.retry') }}</UiButton></div>
      <form v-else class="mt-5 grid gap-4" :aria-busy="settingsSaving" @submit.prevent="settings.saveSettings">
        <div class="grid items-center gap-3 sm:grid-cols-2 sm:gap-6">
          <UiField v-slot="field" :label="$t('settings.progression.preference')" :hint="$t('settings.progression.defaultHint', { state: $t(account.user?.plan?.escalationEnabled ? 'settings.progression.on' : 'settings.progression.off') })"><select :id="field.id" v-model="choice" :disabled="busy" :aria-describedby="field.describedBy" class="min-h-12 w-full rounded-md border border-border bg-bg px-3 text-base focus-visible:outline-2 focus-visible:outline-accent"><option value="default">{{ $t('settings.progression.default') }}</option><option value="on">{{ $t('settings.progression.on') }}</option><option value="off">{{ $t('settings.progression.off') }}</option></select></UiField>
          <p class="text-sm text-slate-400">{{ $t('settings.progression.current', { state: $t(progression.enabled ? 'settings.progression.on' : 'settings.progression.off') }) }}</p>
        </div>
        <UiAlert v-if="settingsError" tone="error">{{ settingsError }}</UiAlert>
        <p v-if="settingsSaved && !settingsDirty" role="status" class="text-sm text-accent">{{ $t('settings.saved') }}</p><p v-else-if="settingsDirty" role="status" class="text-sm text-slate-400">{{ $t('settings.unsaved') }}</p>
        <div class="flex flex-wrap items-center gap-3"><UiButton type="submit" :pending="settingsSaving" :disabled="busy || !settingsDirty">{{ $t('settings.progression.save') }}</UiButton><UiButton variant="secondary" :disabled="busy || !settingsDirty" @click="settings.resetSettings">{{ $t('settings.reset') }}</UiButton></div>
      </form>
    </section>
    <UiDialog v-if="destination" :title="$t('settings.leave.title')" @cancel="destination = null"><p class="text-sm leading-6 text-slate-300">{{ $t('settings.leave.hint') }}</p><div class="mt-5 flex flex-wrap items-center gap-3"><UiButton variant="secondary" @click="destination = null">{{ $t('settings.leave.stay') }}</UiButton><UiButton @click="discardAndLeave">{{ $t('settings.leave.discard') }}</UiButton></div></UiDialog>
  </div>
</template>
