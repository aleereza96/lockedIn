<script setup lang="ts">
import type { ReturnTypeSessionStart } from '../../types/sessions/workspace'
import { clockText } from '../../utils/sessions/session'
const props = defineProps<{ start: ReturnTypeSessionStart }>()
const minutes = computed({ get: () => props.start.minutes.value, set: value => { props.start.setMinutes(value) } })
const useSuggestion = computed({ get: () => props.start.useSuggestion.value, set: value => { props.start.setSuggestion(value) } })
</script>
<template>
  <UiDialog v-if="start.topic.value"
    :title="!start.loading.value && start.active.value ? $t('session.start.activeTitle') : $t('session.start.title', { topic: start.topic.value.label })"
    :pending="start.pending.value" @cancel="start.close">
    <p v-if="start.loading.value" role="status" class="py-6 text-slate-400">{{ $t('common.loading') }}</p>
    <div v-else-if="start.active.value" class="grid gap-5"><UiAlert>{{ $t('session.start.alreadyActive') }}</UiAlert><NuxtLink :to="`/sessions/${start.active.value.id}`" class="rounded-md bg-accent-dark px-4 py-3 text-center text-sm text-white" @click="start.close">{{ $t('session.recovery.return') }}</NuxtLink></div>
    <form v-else class="grid gap-5" :aria-busy="start.pending.value" @submit.prevent="start.start">
      <UiField v-if="start.custom.value" v-slot="field" :label="$t('session.start.minutes')" :hint="$t('session.start.durationHint')" :error="start.validation.value ?? undefined"><UiInput :id="field.id" v-model="minutes" type="number" min="1" max="1440" step="1" inputmode="numeric" :disabled="start.pending.value" :aria-describedby="field.describedBy" :aria-invalid="Boolean(start.validation.value)" /></UiField>
      <p v-else class="text-sm leading-6 text-slate-300">{{ $t('session.start.target', { duration: clockText(start.target.value ?? 0) }) }}</p>
      <label v-if="start.suggestion.value?.eligible && !start.custom.value" class="flex items-start gap-3 rounded-lg border border-accent/30 bg-accent-soft p-4 text-sm leading-6"><input v-model="useSuggestion" type="checkbox" class="mt-1 size-4 accent-accent" :disabled="start.pending.value" /><span>{{ $t('session.start.suggestion', { duration: clockText(start.suggestion.value.suggestedTargetSecs ?? 0) }) }}</span></label>
      <p class="text-xs leading-5 text-slate-400">{{ $t('session.start.hint') }}</p>
      <div v-if="start.error.value" class="grid gap-2"><UiAlert tone="error">{{ start.error.value }}</UiAlert><UiButton variant="secondary" :disabled="start.pending.value" @click="start.load">{{ $t('common.retry') }}</UiButton></div>
      <div class="flex gap-3"><UiButton type="submit" :pending="start.pending.value" :disabled="!start.target.value || Boolean(start.error.value)" class="flex-1">{{ $t('session.start.action') }}</UiButton><UiButton variant="secondary" :disabled="start.pending.value" @click="start.close">{{ $t('common.cancel') }}</UiButton></div>
    </form>
  </UiDialog>
</template>
