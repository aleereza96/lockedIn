<script setup lang="ts">
import { useOnboarding } from '../composables/onboarding/useOnboarding'
definePageMeta({ layout: 'blank' })
const { t } = useI18n()
useHead({ title: () => `${t('onboarding.title')} · lockedIn` })
const { plans, selectedId, loading, saving, loadError, saveError, load, finish } = useOnboarding()
onMounted(load)
</script>
<template>
  <section class="w-full max-w-lg">
    <header class="mb-8">
      <div class="flex items-center justify-between gap-5"><span class="font-mono text-xs tracking-widest text-slate-400">lockedIn</span><AuthAccountMenu /></div>
      <p class="mt-8 font-mono text-xs uppercase tracking-widest text-accent">{{ $t('onboarding.eyebrow') }}</p>
      <h1 class="mt-3 text-3xl font-semibold tracking-tight text-white">{{ $t('onboarding.title') }}</h1>
      <p class="mt-3 text-sm leading-6 text-slate-400">{{ $t('onboarding.subtitle') }}</p>
    </header>
    <p v-if="loading" role="status" class="rounded-lg border border-border p-8 text-center text-slate-400">{{ $t('common.loading') }}</p>
    <div v-else-if="loadError" class="grid gap-4"><UiAlert tone="error">{{ loadError }}</UiAlert><UiButton variant="secondary" @click="load">{{ $t('common.retry') }}</UiButton></div>
    <div v-else-if="!plans.length" class="grid gap-4"><UiAlert>{{ $t('onboarding.noPlans') }}</UiAlert><UiButton variant="secondary" @click="load">{{ $t('common.retry') }}</UiButton></div>
    <form v-else class="grid gap-5" :aria-busy="saving" @submit.prevent="finish">
      <OnboardingPlanPicker v-model="selectedId" :plans="plans" :disabled="saving" />
      <UiAlert v-if="saveError" tone="error">{{ saveError }}</UiAlert>
      <UiButton type="submit" :pending="saving" :disabled="selectedId === null" class="w-full">{{ $t(saving ? 'onboarding.saving' : 'onboarding.continue') }}</UiButton>
      <p class="text-center text-xs leading-5 text-slate-400">{{ $t('onboarding.later') }}</p>
    </form>
  </section>
</template>
