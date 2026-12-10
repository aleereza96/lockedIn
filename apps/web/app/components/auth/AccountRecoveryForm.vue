<script setup lang="ts">
import { useAccountRecovery, type AccountRecoveryMode } from '../../composables/auth/useAccountRecovery'
const props = defineProps<{ mode: AccountRecoveryMode }>()
const { email, password, confirmation, consumesToken, validToken, pending, success, error, submitted, validation, submit } = useAccountRecovery(props.mode)
const { t } = useI18n()
useHead({ title: () => `${t(`accountRecovery.titles.${props.mode}`)} · intenti`, meta: [{ name: 'referrer', content: 'no-referrer' }] })
</script>
<template>
  <section class="w-full max-w-md rounded-xl border border-border bg-surface p-5 sm:p-8">
    <BrandLogo class="mb-5" />
    <h1 class="text-2xl font-semibold text-white">{{ $t(`accountRecovery.titles.${mode}`) }}</h1>
    <p class="mt-3 text-sm leading-6 text-slate-400">{{ $t(`accountRecovery.hints.${mode}`) }}</p>
    <UiAlert v-if="success" class="mt-5">{{ $t(`accountRecovery.success.${mode}`) }}</UiAlert>
    <form v-else class="mt-6 grid gap-5" :aria-busy="pending" @submit.prevent="submit">
      <UiAlert v-if="consumesToken && !validToken" tone="error">{{ $t('accountRecovery.invalidLink') }}</UiAlert>
      <UiField v-if="!consumesToken" v-slot="field" :label="$t('auth.email')" required><UiInput :id="field.id" v-model="email" type="email" name="email" autocomplete="email" :maxlength="254" :disabled="pending" required /></UiField>
      <template v-if="mode === 'reset-password' && validToken">
        <UiPasswordField v-model="password" name="password" :label="$t('auth.password')" :hint="$t('auth.passwordHint')" autocomplete="new-password" :disabled="pending" />
        <UiPasswordField v-model="confirmation" name="confirmPassword" :label="$t('auth.confirmPassword')" autocomplete="new-password" :disabled="pending" />
      </template>
      <UiAlert v-if="submitted && validation" tone="error">{{ validation }}</UiAlert>
      <UiAlert v-if="error" tone="error">{{ error }}</UiAlert>
      <UiButton type="submit" :pending="pending" :disabled="consumesToken && !validToken">{{ $t(`accountRecovery.actions.${mode}`) }}</UiButton>
    </form>
    <div class="mt-6 flex flex-wrap gap-4 text-sm"><NuxtLink to="/auth/login" class="inline-flex min-h-11 items-center rounded text-accent hover:underline">{{ $t('auth.loginAction') }}</NuxtLink><NuxtLink v-if="consumesToken && !success" :to="mode === 'reset-password' ? '/auth/forgot-password' : '/auth/request-verification'" class="inline-flex min-h-11 items-center rounded text-accent hover:underline">{{ $t('accountRecovery.newLink') }}</NuxtLink></div>
  </section>
</template>
