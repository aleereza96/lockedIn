<script setup lang="ts">
import type { Plan } from '../../types/domain/models'
defineProps<{ plans: Plan[]; disabled: boolean }>()
const selected = defineModel<number | null>({ default: null })
const { t, n } = useI18n()
const known = (name: string): name is 'growth' | 'business' => name === 'growth' || name === 'business'
function duration(seconds: number) {
  return seconds % 60 === 0 ? t('onboarding.minutes', { count: n(seconds / 60) }, seconds / 60) : t('onboarding.seconds', { count: n(seconds) }, seconds)
}
</script>
<template>
  <fieldset :disabled="disabled" class="grid gap-3">
    <legend class="sr-only">{{ $t('onboarding.choose') }}</legend>
    <label v-for="plan in plans" :key="plan.id" class="relative flex cursor-pointer gap-4 rounded-lg border p-5 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent" :class="selected === plan.id ? 'border-accent bg-accent-soft' : 'border-border bg-surface hover:border-slate-600'">
      <input v-model="selected" type="radio" name="plan" :value="plan.id" class="mt-1 size-4 shrink-0 accent-accent" />
      <span class="min-w-0 [overflow-wrap:anywhere]">
        <span class="block font-medium text-white">{{ known(plan.name) ? t(`onboarding.plans.${plan.name}.name`) : plan.displayName }}</span>
        <span class="mt-2 block text-sm leading-6 text-slate-400">{{ known(plan.name) ? t(`onboarding.plans.${plan.name}.description`) : plan.description }}</span>
        <span class="mt-3 block font-mono text-xs text-accent">{{ plan.defaultSessionSecs === null ? t('onboarding.manualDuration') : t('onboarding.startingDuration', { duration: duration(plan.defaultSessionSecs) }) }}</span>
        <span class="mt-2 block text-xs leading-5 text-slate-400">{{ t(plan.escalationEnabled ? 'onboarding.progressionOn' : 'onboarding.progressionOff') }}</span>
      </span>
    </label>
  </fieldset>
</template>
