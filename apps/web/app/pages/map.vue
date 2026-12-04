<script setup lang="ts">
import { useTopicMap } from '../composables/topics/useTopicMap'
import TopicGraph from '../components/topics/TopicGraph.client.vue'
definePageMeta({ layout: 'default' })
const { t, n, d } = useI18n()
useHead({ title: () => `${t('navigation.map')} · lockedIn` })
const { topics, selected, connections, loading, saving, error, createError, created, createOpen, load, select, create } = useTopicMap()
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
    <div v-else class="grid items-start gap-6" :class="selected ? 'xl:grid-cols-[minmax(0,1fr)_18rem]' : ''">
      <section class="min-w-0">
        <UiAlert v-if="created" class="mb-5">{{ $t('map.created') }}</UiAlert>
        <TopicsCreateForm v-if="createOpen" class="mb-6" :pending="saving" :error="createError" :first="false" @submit="create" @cancel="createOpen = false" />
        <ClientOnly>
          <TopicGraph :topics="topics" :connections="connections" :selected-id="selected?.id ?? null" @select="select" />
          <template #fallback><p role="status" class="flex min-h-[360px] items-center justify-center rounded-xl border border-border text-slate-400">{{ $t('map.graph.loading') }}</p></template>
        </ClientOnly>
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
