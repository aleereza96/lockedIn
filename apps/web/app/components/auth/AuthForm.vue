<script setup lang="ts">
const { desktop } = useRuntimeConfig().public
import { useAuthForm } from '../../composables/auth/useAuthForm'
const props = defineProps<{ mode: 'login' | 'register' }>()
const { fields, touched, fieldError, submit, error, pending, expired, returnTo } = useAuthForm(props.mode)
const registration = props.mode === 'register'
const form = ref<HTMLFormElement | null>(null)
async function onSubmit() {
  if (!await submit()) {
    await nextTick()
    form.value?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
  }
}
</script>
<template>
  <section class="w-full max-w-md rounded-xl border border-border bg-surface p-5 sm:p-8" :aria-labelledby="`${mode}-title`">
    <div class="mb-6">
      <BrandLogo />
      <h1 :id="`${mode}-title`" class="mt-5 text-2xl font-semibold text-white">{{ $t(registration ? 'auth.registerTitle' : 'auth.loginTitle') }}</h1>
      <p class="mt-3 text-sm leading-6 text-slate-400">{{ $t(desktop ? 'auth.localAccount' : registration ? 'auth.registerSubtitle' : 'auth.loginSubtitle') }}</p>
    </div>
    <div>
      <UiAlert v-if="expired && !registration" class="mb-5">{{ $t('auth.expired') }}</UiAlert>
      <p v-if="!desktop && registration" class="mb-4 text-sm text-muted">Use the email and code from your invitation. <NuxtLink class="text-accent" to="/#beta">Request access</NuxtLink></p>
      <form ref="form" novalidate class="grid gap-5" :aria-busy="pending" @submit.prevent="onSubmit">
        <UiField v-slot="field" :label="$t(registration ? 'auth.username' : 'auth.identifier')" :error="fieldError('username')" :hint="registration ? $t('auth.usernameHint') : undefined" required>
          <UiInput :id="field.id" v-model="fields.username" name="username" type="text" autocomplete="username" autocapitalize="none" :spellcheck="false" :maxlength="registration ? 20 : 254" :disabled="pending" :aria-describedby="field.describedBy" :aria-invalid="field.invalid" required @blur="touched.username = true" />
        </UiField>
        <UiField v-if="registration" v-slot="field" :label="$t('auth.email')" :error="fieldError('email')" required>
          <UiInput :id="field.id" v-model="fields.email" name="email" type="email" autocomplete="email" autocapitalize="none" :spellcheck="false" :maxlength="254" :disabled="pending" :aria-describedby="field.describedBy" :aria-invalid="field.invalid" required @blur="touched.email = true" />
        </UiField>
        <UiPasswordField v-model="fields.password" name="password" :label="$t('auth.password')" :autocomplete="registration ? 'new-password' : 'current-password'" :error="fieldError('password')" :hint="registration ? $t('auth.passwordHint') : undefined" :disabled="pending" @blur="touched.password = true" />
        <UiPasswordField v-if="registration" v-model="fields.confirmPassword" name="confirmPassword" :label="$t('auth.confirmPassword')" autocomplete="new-password" :error="fieldError('confirmPassword')" :disabled="pending" @blur="touched.confirmPassword = true" />
        <UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
        <label v-if="registration && !desktop" class="grid gap-2 text-sm">Invitation code
          <UiInput v-model="fields.invitation" name="invitation" autocomplete="one-time-code" autocapitalize="none" :spellcheck="false" :disabled="pending" />
        </label>
        <UiButton type="submit" :pending="pending" class="mt-1 w-full">{{ $t(pending ? 'auth.submitting' : registration ? 'auth.registerAction' : 'auth.loginAction') }}</UiButton>
      </form>
      <div v-if="!desktop && !registration && !pending" class="mt-5 flex flex-wrap justify-center gap-4 text-sm"><NuxtLink to="/auth/forgot-password" class="inline-flex min-h-11 items-center rounded text-accent hover:underline">{{ $t('accountRecovery.forgotLink') }}</NuxtLink><NuxtLink to="/auth/request-verification" class="inline-flex min-h-11 items-center rounded text-accent hover:underline">{{ $t('accountRecovery.verifyLink') }}</NuxtLink></div>
      <p class="mt-6 text-center text-sm text-slate-400">
        {{ $t(registration ? 'auth.haveAccount' : 'auth.needAccount') }}
        <NuxtLink v-if="!pending" :to="{ path: registration ? '/auth/login' : '/auth/register', query: returnTo ? { returnTo } : {} }" class="ml-1 rounded text-accent hover:underline">{{ $t(registration ? 'auth.loginAction' : 'auth.registerAction') }}</NuxtLink>
        <span v-else class="ml-1 text-slate-500">{{ $t(registration ? 'auth.loginAction' : 'auth.registerAction') }}</span>
      </p>
    </div>
    <p class="mt-6 text-center text-xs leading-5 text-slate-500">{{ $t('auth.focusNote') }}</p>
  </section>
</template>
