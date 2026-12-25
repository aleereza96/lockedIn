<script setup lang="ts">
import { useSessionHistory } from '../composables/history/useSessionHistory'
import { groupHistory } from '../utils/history/group'
definePageMeta({ layout: 'default' })
const { t, n, locale } = useI18n()
useHead({ title: () => `${t('history.title')} · intenti` })
const outcomes = ['completed', 'saved', 'active'] as const
const { status, selectStatus, items, labels, page, totalPages, count, search, appliedSearch, loading, loaded, error, labelsFailed, load, find, refresh } = useSessionHistory()
const groups = computed(() => groupHistory(items.value, locale.value))
const searchId = useId()
</script>
<template>
  <div class="mx-auto grid max-w-5xl gap-6 p-5 sm:p-8">
    <header class="flex flex-wrap items-start justify-between gap-4"><div><h1 class="text-2xl font-semibold text-white">{{ t('history.title') }}</h1><p class="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{{ t('history.hint') }}</p></div><UiButton variant="secondary" :pending="loading" @click="refresh">{{ t('history.refresh') }}</UiButton></header>
    <div role="group" :aria-label="t('history.outcome')" class="flex flex-wrap gap-1 rounded-xl border border-border bg-surface p-1 sm:w-fit">
      <button v-for="key in outcomes" :key="key" :aria-pressed="key === status"
        class="min-h-11 flex-1 rounded-lg px-2 text-sm whitespace-nowrap sm:px-4"
        :class="key === status ? 'bg-accent-soft text-accent' : 'text-slate-400 hover:text-white'"
        @click="selectStatus(key)">{{ t('history.groups.' + key) }}</button>
    </div>
    <form class="flex flex-wrap items-end gap-3" role="search" @submit.prevent="find"><div class="grid min-w-0 flex-1 gap-2"><label :for="searchId" class="text-sm">{{ t('history.searchLabel') }}</label><UiInput :id="searchId" v-model="search" type="search" :maxlength="200" :placeholder="t('history.searchHint')" /></div><UiButton type="submit" :pending="loading">{{ t('history.search') }}</UiButton></form>
    <div v-if="error" class="grid gap-3"><UiAlert tone="error">{{ error }}</UiAlert><UiButton variant="secondary" :disabled="loading" @click="refresh">{{ t('history.retry') }}</UiButton></div>
    <p v-if="loading" role="status" class="py-6 text-sm text-slate-400">{{ t('history.loading') }}</p>
    <UiAlert v-if="labelsFailed">{{ t('history.labelsFailed') }}</UiAlert>
    <section v-if="loaded" :aria-label="t('history.results')" :aria-busy="loading" class="grid gap-4"><p class="text-sm text-slate-400" role="status">{{ t('history.count', { count: n(count) }) }}</p><div v-if="!items.length" class="grid gap-3 rounded-xl border border-border p-6"><h2 class="font-medium text-white">{{ t(appliedSearch ? 'history.noResults' : 'history.emptyByStatus.' + status) }}</h2><p class="text-sm leading-6 text-slate-400">{{ t(appliedSearch ? 'history.trySearch' : 'history.hints.' + status) }}</p><NuxtLink v-if="!appliedSearch" to="/map" class="inline-flex min-h-11 items-center text-sm text-accent">{{ t('history.backMap') }}</NuxtLink></div>
      <section v-for="group in groups" :key="group.sessions[0]?.id" class="min-w-0">
        <h2 class="flex items-center gap-3 py-2 text-sm font-medium text-accent">
          <span class="size-2 shrink-0 rounded-full bg-accent" />{{ group.date }}
        </h2>
        <div class="ml-1 divide-y divide-border border-l border-border pl-4 sm:pl-6">
          <HistorySessionCard v-for="session in group.sessions" :key="session.id" :session="session" :topic="labels[session.topicId]" />
        </div>
      </section>
    </section>
    <nav v-if="totalPages > 1" :aria-label="t('history.pagination')" class="flex flex-wrap items-center justify-center gap-4"><UiButton variant="secondary" :disabled="loading || page <= 1" @click="load(page - 1)">{{ t('history.previous') }}</UiButton><p role="status" class="text-sm tabular-nums text-slate-400">{{ t('history.page', { page: n(page), pages: n(totalPages) }) }}</p><UiButton variant="secondary" :disabled="loading || page >= totalPages" @click="load(page + 1)">{{ t('history.next') }}</UiButton></nav>
  </div>
</template>
