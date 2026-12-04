<script setup lang="ts">
import { useSessionHistory } from '../composables/history/useSessionHistory'
definePageMeta({ layout: 'default' })
const { t, n } = useI18n()
useHead({ title: () => `${t('history.title')} · lockedIn` })
const { items, labels, page, totalPages, count, search, appliedSearch, loading, loaded, error, labelsFailed, load, find, refresh } = useSessionHistory()
const searchId = useId()
</script>
<template>
  <div class="mx-auto grid max-w-5xl gap-6 p-5 sm:p-8">
    <header class="flex flex-wrap items-start justify-between gap-4"><div><h1 class="text-2xl font-semibold text-white">{{ t('history.title') }}</h1><p class="mt-2 max-w-2xl text-sm leading-6 text-slate-400">{{ t('history.hint') }}</p></div><UiButton variant="secondary" :pending="loading" @click="refresh">{{ t('history.refresh') }}</UiButton></header>
    <form class="flex flex-wrap items-end gap-3" role="search" @submit.prevent="find"><div class="grid min-w-0 flex-1 gap-2"><label :for="searchId" class="text-sm">{{ t('history.searchLabel') }}</label><UiInput :id="searchId" v-model="search" type="search" :maxlength="200" :placeholder="t('history.searchHint')" /></div><UiButton type="submit" :pending="loading">{{ t('history.search') }}</UiButton></form>
    <div v-if="error" class="grid gap-3"><UiAlert tone="error">{{ error }}</UiAlert><UiButton variant="secondary" :disabled="loading" @click="refresh">{{ t('common.retry') }}</UiButton></div>
    <p v-if="loading" role="status" class="py-6 text-sm text-slate-400">{{ t('common.loading') }}</p>
    <UiAlert v-if="labelsFailed">{{ t('history.labelsFailed') }}</UiAlert>
    <section v-if="loaded" :aria-label="t('history.results')" :aria-busy="loading" class="grid gap-4"><p class="text-sm text-slate-400" role="status">{{ t('history.count', { count: n(count) }) }}</p><div v-if="!items.length" class="grid gap-3 rounded-xl border border-border p-6"><h2 class="font-medium text-white">{{ t(appliedSearch ? 'history.noResults' : 'history.empty') }}</h2><p class="text-sm leading-6 text-slate-400">{{ t(appliedSearch ? 'history.trySearch' : 'history.emptyHint') }}</p><NuxtLink v-if="!appliedSearch" to="/map" class="inline-flex min-h-11 items-center text-sm text-accent">{{ t('session.backMap') }}</NuxtLink></div><HistorySessionCard v-for="session in items" :key="session.id" :session="session" :topic="labels[session.topicId]" /></section>
    <nav v-if="totalPages > 1" :aria-label="t('history.pagination')" class="flex flex-wrap items-center justify-center gap-4"><UiButton variant="secondary" :disabled="loading || page <= 1" @click="load(page - 1)">{{ t('history.previous') }}</UiButton><p role="status" class="text-sm tabular-nums text-slate-400">{{ t('history.page', { page: n(page), pages: n(totalPages) }) }}</p><UiButton variant="secondary" :disabled="loading || page >= totalPages" @click="load(page + 1)">{{ t('history.next') }}</UiButton></nav>
  </div>
</template>
