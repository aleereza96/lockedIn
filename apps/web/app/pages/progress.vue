<script setup lang="ts">
import { useProgressOverview } from '../composables/progress/useProgressOverview'
import { clockText } from '../utils/sessions/session'
const { summary, suggestion, loading, error, ranked, load } = useProgressOverview()
const { desktop } = useRuntimeConfig().public
const activityVersion = ref(0)
watch(suggestion, () => { activityVersion.value++ })
const { t, n } = useI18n()
useHead({ title: () => `${t('progress.title')} · intenti` })
const reason = computed(() => {
  const value = suggestion.value?.reason
  return value && ['no_plan', 'disabled', 'active_session', 'insufficient_history', 'recent_sessions_short', 'ceiling_reached', 'ready'].includes(value) ? `progress.reasons.${value}` : 'progress.reasons.unknown'
})
</script>
<template>
  <div class="mx-auto max-w-5xl space-y-6 p-5 sm:p-8">
    <header class="flex flex-wrap items-start justify-between gap-4"><div><h1 class="text-2xl font-semibold text-white">{{ t('progress.title') }}</h1><p class="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{{ t('progress.hint') }}</p></div><UiButton variant="secondary" :pending="loading" @click="load">{{ t('progress.refresh') }}</UiButton></header>
    <p v-if="loading" role="status">{{ t('common.loading') }}</p>
    <UiAlert v-else-if="error" tone="error">{{ error }} <button type="button" class="min-h-11 rounded px-3 underline" @click="load">{{ t('common.retry') }}</button></UiAlert>
    <template v-if="suggestion">
      <dl class="grid gap-px overflow-hidden rounded-xl border border-border bg-border min-[360px]:grid-cols-2 xl:grid-cols-4"><div v-for="metric in [{ key: 'focus', value: clockText(summary.focusSecs) }, { key: 'sessions', value: n(summary.sessions) }, { key: 'average', value: clockText(summary.averageSecs) }, { key: 'topics', value: n(summary.studiedTopics) }]" :key="metric.key" class="min-w-0 bg-surface p-3 sm:p-4"><dt class="text-sm text-slate-400">{{ t(`progress.metrics.${metric.key}`) }}</dt><dd class="mt-3 [overflow-wrap:anywhere] font-mono text-lg tabular-nums sm:text-xl text-white">{{ metric.value }}<ProgressReflectionCount v-if="metric.key === 'sessions' && !desktop" :key="activityVersion" /></dd></div></dl>
      <ProgressActivityCalendar :key="activityVersion" />
      <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section class="min-w-0 space-y-4 [overflow-wrap:anywhere]"><h2 class="text-lg font-semibold text-white">{{ t('progress.byTopic') }}</h2><div v-if="!ranked.length" class="rounded-xl border border-border p-5"><p class="text-sm text-slate-400">{{ t('progress.empty') }}</p><NuxtLink to="/map" class="mt-3 inline-flex min-h-11 items-center rounded text-accent">{{ t('navigation.map') }}</NuxtLink></div><ol v-else class="divide-y divide-border"><li v-for="topic in ranked" :key="topic.id" class="py-3"><div class="flex flex-wrap items-center justify-between gap-3"><NuxtLink :to="{ path: '/map', query: { topic: topic.id } }" class="inline-flex min-h-11 min-w-0 max-w-full items-center rounded text-white hover:text-accent"><span class="min-w-0 [overflow-wrap:anywhere]">{{ topic.label }}</span></NuxtLink><span class="shrink-0 font-mono text-sm text-slate-300">{{ clockText(topic.totalFocusSecs) }}</span></div><div class="mt-3 h-2 overflow-hidden rounded bg-surface-raise" aria-hidden="true"><div class="h-full rounded bg-accent" :style="{ width: `${summary.focusSecs ? topic.totalFocusSecs / summary.focusSecs * 100 : 0}%` }" /></div><p class="mt-2 text-xs text-slate-400">{{ t('progress.topicSessions', { count: n(topic.sessionCount) }) }}</p></li></ol></section>
        <section class="space-y-4 rounded-xl border border-border bg-surface p-5"><h2 class="text-lg font-semibold text-white">{{ t('progress.targetTitle') }}</h2><p class="text-sm leading-6 text-slate-300">{{ t(reason) }}</p><dl v-if="suggestion" class="grid gap-4 sm:grid-cols-3 xl:grid-cols-1"><div><dt class="text-xs text-slate-400">{{ t('progress.currentTarget') }}</dt><dd class="mt-2 font-mono">{{ suggestion.currentTargetSecs === null ? t('progress.customTarget') : clockText(suggestion.currentTargetSecs) }}</dd></div><div><dt class="text-xs text-slate-400">{{ t('progress.recentAverage') }}</dt><dd class="mt-2 font-mono">{{ clockText(suggestion.currentAverageSecs) }}</dd></div><div v-if="suggestion.eligible && suggestion.suggestedTargetSecs"><dt class="text-xs text-slate-400">{{ t('progress.suggested') }}</dt><dd class="mt-2 font-mono text-accent">{{ clockText(suggestion.suggestedTargetSecs) }}</dd></div></dl><p class="text-xs leading-5 text-slate-400">{{ t('progress.targetHint') }}</p><NuxtLink to="/settings" class="inline-flex min-h-11 items-center rounded text-sm text-accent">{{ t('progress.settings') }}</NuxtLink></section>
      </div>
      <NuxtLink to="/history" class="inline-flex min-h-11 items-center rounded text-sm text-accent">{{ t('progress.history') }}</NuxtLink>
    </template>
  </div>
</template>
