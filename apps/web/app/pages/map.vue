<script setup lang="ts">
import { useTopicMap } from '../composables/topics/useTopicMap'
definePageMeta({ layout: 'default' })
const { t, n, d } = useI18n()
useHead({ title: () => `${t('navigation.map')} · lockedIn` })
const { topics, selected, nodes, lines, height, loading, saving, error, createError, created, createOpen, load, select, create } = useTopicMap()
onMounted(load)
</script>
<template>
  <div class="p-5 sm:p-8 lg:p-10">
    <header class="mb-8 flex flex-wrap items-center justify-between gap-5">
      <div><p class="font-mono text-xs uppercase tracking-widest text-accent">{{ $t('map.eyebrow') }}</p><h1 class="mt-2 text-3xl font-semibold text-white">{{ $t('map.title') }}</h1></div>
      <UiButton v-if="!loading && !error && topics.length" variant="secondary" :disabled="saving" @click="createOpen = !createOpen">{{ $t('topics.createTitle') }}</UiButton>
    </header>
    <p v-if="loading" role="status" class="py-16 text-center text-slate-400">{{ $t('common.loading') }}</p>
    <div v-else-if="error" class="grid max-w-md gap-4"><UiAlert tone="error">{{ error }}</UiAlert><UiButton variant="secondary" @click="load">{{ $t('common.retry') }}</UiButton></div>
    <div v-else-if="!topics.length" class="mx-auto flex max-w-lg flex-col items-center py-6 text-center sm:py-12">
      <span class="mb-6 inline-flex size-16 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-2xl text-accent" aria-hidden="true">＋</span>
      <h2 class="text-2xl font-medium text-white">{{ $t('map.emptyTitle') }}</h2>
      <p class="mt-3 mb-8 text-sm leading-6 text-slate-400">{{ $t('map.emptyBody') }}</p>
      <TopicsCreateForm :pending="saving" :error="createError" first @submit="create" />
    </div>
    <div v-else class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <section class="min-w-0">
        <UiAlert v-if="created" class="mb-5">{{ $t('map.created') }}</UiAlert>
        <TopicsCreateForm v-if="createOpen" class="mb-6" :pending="saving" :error="createError" :first="false" @submit="create" @cancel="createOpen = false" />
        <div class="overflow-x-auto rounded-xl border border-border bg-surface/40">
          <svg :viewBox="`0 0 800 ${height}`" class="w-full min-w-[600px]" :aria-label="$t('map.graphLabel')" role="group">
            <defs><marker id="topic-arrow" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8" fill="var(--color-muted)" /></marker></defs>
            <line v-for="line in lines" :key="line.id" :x1="line.from.x" :y1="line.from.y" :x2="line.to.x" :y2="line.to.y" stroke="var(--color-muted)" stroke-width="1" marker-end="url(#topic-arrow)" />
            <g v-for="topic in nodes" :key="topic.id" role="button" tabindex="0" :aria-label="topic.label" :aria-pressed="selected?.id === topic.id" class="cursor-pointer rounded outline-offset-4" @click="select(topic.id)" @keydown.enter.prevent="select(topic.id)" @keydown.space.prevent="select(topic.id)">
              <title>{{ topic.label }}</title>
              <circle :cx="topic.x" :cy="topic.y" r="24" :fill="selected?.id === topic.id ? 'var(--color-accent)' : 'var(--color-surface-raise)'" :stroke="topic.color || 'var(--color-accent)'" stroke-width="2" />
              <text :x="topic.x" :y="topic.y + 52" text-anchor="middle" fill="var(--color-text)" font-size="14">{{ topic.label.length > 22 ? `${topic.label.slice(0, 20)}…` : topic.label }}</text>
            </g>
          </svg>
        </div>
        <p class="mt-4 text-sm text-slate-400">{{ $t('map.selectHint') }}</p>
      </section>
      <aside v-if="selected" class="rounded-xl border border-border bg-surface p-6" :aria-label="$t('map.topicDetails')">
        <h2 class="break-words text-xl font-medium text-white">{{ selected.label }}</h2>
        <dl class="mt-6 grid gap-4 text-sm">
          <div class="flex justify-between gap-4"><dt class="text-slate-400">{{ $t('map.sessions') }}</dt><dd class="font-mono">{{ n(selected.sessionCount) }}</dd></div>
          <div class="flex justify-between gap-4"><dt class="text-slate-400">{{ $t('map.focusTime') }}</dt><dd>{{ $t('onboarding.minutes', { count: n(Math.floor(selected.totalFocusSecs / 60)) }, Math.floor(selected.totalFocusSecs / 60)) }}</dd></div>
          <div class="grid gap-1"><dt class="text-slate-400">{{ $t('map.lastStudied') }}</dt><dd>{{ selected.lastStudiedAt ? d(new Date(selected.lastStudiedAt), 'short') : $t('map.notStarted') }}</dd></div>
        </dl>
        <blockquote v-if="selected.latestReflectionSnippet" class="mt-6 border-l-2 border-accent pl-3 text-sm leading-6 text-slate-300">{{ selected.latestReflectionSnippet }}</blockquote>
        <p class="mt-6 border-t border-border pt-5 text-sm leading-6 text-slate-400">{{ $t('map.sessionNext') }}</p>
      </aside>
    </div>
  </div>
</template>
