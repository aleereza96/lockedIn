<script setup lang="ts">
import { useProgressOverview } from '../composables/progress/useProgressOverview'
import { clockText } from '../utils/sessions/session'
const { summary, suggestion, loading, error, ranked, load } = useProgressOverview()
const { t, n } = useI18n()
useHead({ title: () => `${t('progress.title')} · lockedIn` })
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
    <template v-else>
      <dl class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><div v-for="metric in [{ key: 'focus', value: clockText(summary.focusSecs) }, { key: 'sessions', value: n(summary.sessions) }, { key: 'average', value: clockText(summary.averageSecs) }, { key: 'topics', value: n(summary.studiedTopics) }]" :key="metric.key" class="rounded-xl border border-border bg-surface p-5"><dt class="text-sm text-slate-400">{{ t(`progress.metrics.${metric.key}`) }}</dt><dd class="mt-3 break-words font-mono text-2xl text-white">{{ metric.value }}</dd></div></dl>
      <section class="space-y-4 rounded-xl border border-border bg-surface p-5"><h2 class="text-lg font-semibold text-white">{{ t('progress.targetTitle') }}</h2><p class="text-sm leading-6 text-slate-300">{{ t(reason) }}</p><dl v-if="suggestion" class="grid gap-4 sm:grid-cols-3"><div><dt class="text-xs text-slate-400">{{ t('progress.currentTarget') }}</dt><dd class="mt-2 font-mono">{{ suggestion.currentTargetSecs === null ? t('progress.customTarget') : clockText(suggestion.currentTargetSecs) }}</dd></div><div><dt class="text-xs text-slate-400">{{ t('progress.recentAverage') }}</dt><dd class="mt-2 font-mono">{{ clockText(suggestion.currentAverageSecs) }}</dd></div><div v-if="suggestion.eligible && suggestion.suggestedTargetSecs"><dt class="text-xs text-slate-400">{{ t('progress.suggested') }}</dt><dd class="mt-2 font-mono text-accent">{{ clockText(suggestion.suggestedTargetSecs) }}</dd></div></dl><p class="text-xs leading-5 text-slate-400">{{ t('progress.targetHint') }}</p><NuxtLink to="/settings" class="inline-flex min-h-11 items-center rounded text-sm text-accent">{{ t('progress.settings') }}</NuxtLink></section>
      <section class="space-y-4"><h2 class="text-lg font-semibold text-white">{{ t('progress.byTopic') }}</h2><div v-if="!ranked.length" class="rounded-xl border border-border p-5"><p class="text-sm text-slate-400">{{ t('progress.empty') }}</p><NuxtLink to="/map" class="mt-3 inline-flex min-h-11 items-center rounded text-accent">{{ t('navigation.map') }}</NuxtLink></div><ol v-else class="grid gap-3"><li v-for="topic in ranked" :key="topic.id" class="rounded-xl border border-border bg-surface p-4"><div class="flex flex-wrap items-center justify-between gap-3"><NuxtLink :to="{ path: '/map', query: { topic: topic.id } }" class="inline-flex min-h-11 min-w-0 items-center break-words rounded text-white hover:text-accent">{{ topic.label }}</NuxtLink><span class="shrink-0 font-mono text-sm text-slate-300">{{ clockText(topic.totalFocusSecs) }}</span></div><div class="mt-3 h-2 overflow-hidden rounded bg-surface-raise" aria-hidden="true"><div class="h-full rounded bg-accent" :style="{ width: `${summary.focusSecs ? topic.totalFocusSecs / summary.focusSecs * 100 : 0}%` }" /></div><p class="mt-2 text-xs text-slate-400">{{ t('progress.topicSessions', { count: n(topic.sessionCount) }) }}</p></li></ol></section>
      <NuxtLink to="/history" class="inline-flex min-h-11 items-center rounded text-sm text-accent">{{ t('progress.history') }}</NuxtLink>
    </template>
  </div>
</template>
