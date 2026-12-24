<script setup lang="ts">
import { useLibrary } from '../composables/library/useLibrary'
const { filters, filtered, results, list, reader, selected, current, draft, loading, saving, marking, listError, detailError, actionError,
  load, read, edit, open, close, cancel, save, bookmark, reset, changePage } = useLibrary()
const showFilters = ref(false)
const filterCount = computed(() => [filters.kind, filters.topic, filters.from, filters.to].filter(Boolean).length)
const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
useHead({ title: 'Library · intenti' })
function move(event: KeyboardEvent) {
  const rows = Array.from(list.value?.querySelectorAll<HTMLElement>('[data-entry]') ?? [])
  const index = rows.indexOf(event.target as HTMLElement)
  const offset = event.key === 'ArrowDown' ? 1 : -1
  rows[Math.min(rows.length - 1, Math.max(0, index + offset))]?.focus()
}
function escape() {
  if (draft.value) cancel()
  else if (selected.value) close()
}
</script>
<template>
  <div class="library min-h-0 flex-1" :class="{ split: selected }" @keydown.esc="escape">
    <section ref="list" class="lib-list" aria-label="Browse Library">
      <header class="space-y-4 pb-4">
        <div class="flex items-center justify-between gap-3">
          <h1 class="text-2xl font-semibold tracking-tight text-white">Library</h1>
          <button class="lib-primary" aria-label="New note" :disabled="saving || selected === 'new'" @click="open('new')"><LibraryIcon name="plus" /><span class="hidden sm:inline">New note</span></button>
        </div>
        <div class="relative">
          <LibraryIcon name="search" class="absolute top-3.5 left-3.5 text-muted" />
          <input v-model="filters.q" type="search" class="h-12 w-full pr-4 pl-11" placeholder="Search notes, braindumps, reflections…" aria-label="Search Library" maxlength="200" @keydown.down.prevent="move" @keydown.esc.stop="filters.q = ''">
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button class="lib-control filter-toggle" :aria-expanded="showFilters" @click="showFilters = !showFilters"><LibraryIcon name="filters" />Filters {{ filterCount || '' }}</button>
          <button class="lib-control" :aria-pressed="filters.saved" @click="filters.saved = !filters.saved"><LibraryIcon name="bookmark" :filled="filters.saved" />Bookmarked</button>
          <button v-if="filtered" class="min-h-10 px-2 text-sm text-accent" @click="reset">Reset</button>
          <div class="lib-filters" :class="{ expanded: showFilters }">
            <select v-model="filters.kind" class="lib-control" aria-label="Type">
              <option value="">Type</option><option value="note">Notes</option><option value="braindump">Braindumps</option><option value="reflection">Reflections</option>
            </select>
            <select v-model="filters.topic" class="lib-control max-w-48" aria-label="Topic">
              <option value="">Topic</option><option v-for="topic in results.topics" :key="topic.id" :value="String(topic.id)">{{ topic.label }}</option>
            </select>
            <label class="text-xs text-muted">From <input v-model="filters.from" type="date" class="lib-date"></label>
            <label class="text-xs text-muted">To <input v-model="filters.to" type="date" class="lib-date"></label>
          </div>
        </div>
      </header>
      <div class="flex items-center justify-between gap-2 border-b border-border pb-3 text-sm text-muted">
        <span role="status">{{ loading ? 'Searching…' : listError ? '' : results.total + (results.total === 1 ? ' result' : ' results') }}</span>
        <select v-model="filters.sort" aria-label="Sort order" class="min-h-10 bg-bg text-text">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select>
      </div>
      <UiAlert v-if="actionError && !selected" tone="error">{{ actionError }}</UiAlert>
      <UiAlert v-if="listError" tone="error">{{ listError }} <button class="lib-control" @click="load">Try again</button></UiAlert>
      <template v-else-if="!loading">
        <div v-if="!results.items.length" class="space-y-3 py-12">
          <h2 class="font-medium text-white">{{ filtered ? 'No matching entries' : 'Your Library is empty' }}</h2>
          <p class="text-sm leading-6 text-muted">{{ filtered ? 'Try another phrase or reset the filters.' : 'Session notes, saved braindumps and reflections appear here automatically. You can also write a note without starting a session.' }}</p>
          <button v-if="filtered" class="lib-control" @click="reset">Reset filters</button>
          <button v-else class="lib-control" @click="open('new')">Write your first note</button>
        </div>
        <ul class="divide-y divide-border" @keydown.down.prevent="move" @keydown.up.prevent="move">
          <li v-for="row in results.items" :key="row.id" class="lib-row flex items-start" :class="{ chosen: selected === row.id }">
            <button class="min-w-0 flex-1 rounded-md py-5 text-left" :data-entry="row.id" :aria-current="selected === row.id ? 'true' : undefined" @click="open(row.id)">
              <span class="flex items-center gap-2 text-sm text-muted">
                <LibraryIcon :name="row.kind" /><span class="truncate"><span class="capitalize">{{ row.kind }}</span>{{ row.topic ? ' · ' + row.topic : '' }}</span>
                <time class="ml-auto shrink-0 text-xs">{{ date.format(new Date(row.created)) }}</time>
              </span>
              <strong class="mt-2 line-clamp-2 leading-snug font-semibold text-white [overflow-wrap:anywhere]"><LibraryMatch :text="row.heading" :term="filters.q" /></strong>
              <span v-if="row.excerpt" class="mt-1 line-clamp-2 text-sm leading-relaxed text-text [overflow-wrap:anywhere]"><LibraryMatch :text="row.excerpt" :term="filters.q" /></span>
            </button>
            <button class="lib-icon mt-2" :aria-label="'Bookmark ' + row.heading" :aria-pressed="row.bookmarked" :disabled="marking" @click="bookmark(row)"><LibraryIcon name="bookmark" :filled="row.bookmarked" /></button>
          </li>
        </ul>
        <nav v-if="results.pages > 1" aria-label="Library pages" class="flex items-center justify-between gap-1 py-5 text-sm">
          <button class="lib-control" :disabled="filters.page === 1" @click="changePage(filters.page - 1)">Previous</button>
          {{ filters.page }} / {{ results.pages }}
          <button class="lib-control" :disabled="filters.page === results.pages" @click="changePage(filters.page + 1)">Next</button>
        </nav>
      </template>
    </section>
    <section v-if="selected" ref="reader" class="lib-reader" tabindex="-1" aria-label="Library entry">
      <div class="mx-auto max-w-[68ch]">
        <UiAlert v-if="actionError" tone="error">{{ actionError }}</UiAlert>
        <LibraryEditor v-if="draft" v-model="draft" :topics="results.topics" :linked="!!current?.sessionId" :saving="saving" @save="save" @cancel="cancel" />
        <LibraryReader v-else-if="current" :key="current.id" :entry="current" :marking="marking" @bookmark="bookmark(current)" @close="close" @edit="edit" />
        <div v-else class="space-y-4">
          <button class="lib-control" @click="close">← Library</button>
          <UiAlert v-if="detailError" tone="error">{{ detailError }} <button class="lib-control" @click="read">Try again</button></UiAlert>
          <p v-else role="status">Opening…</p>
        </div>
      </div>
    </section>
  </div>
</template>
<style>
.library { display:flex; container-type:inline-size; }
.lib-list,.lib-reader { flex:1; min-width:0; overflow-y:auto; overscroll-behavior:contain; padding:clamp(1rem,3cqw,2.5rem); }
.lib-list { max-width:70rem; margin-inline:auto; }
.lib-reader:focus { outline:none; }
.lib-list strong { font-size:1.125rem; }
.library .lib-icon,.library .lib-control,.library .lib-primary { display:inline-flex; justify-content:center; gap:.45rem; align-items:center; min-height:2.75rem; border-radius:.55rem; font-size:.875rem; cursor:pointer; }
.library .lib-control,.lib-date { padding:.4rem .7rem; background:var(--color-surface); border:1px solid var(--color-border); }
.lib-date { min-height:2.75rem; font-size:.875rem; color-scheme:dark; }
.library .lib-primary { background:#b3a6ff; color:#141124; font-weight:600; padding:.5rem .85rem; }
.library .lib-icon { min-width:2.75rem; color:var(--color-text); }
.library button:hover:not(:disabled),.lib-row:hover { background-color:var(--color-surface-raise); color:white; }
.library button:disabled { opacity:.55; cursor:default; }
.library [aria-pressed=true],.lib-row.chosen { background-color:var(--color-accent-soft); color:#b9adff; }
.lib-row.chosen { box-shadow:0 0 0 1px #8b7cee55; border-radius:.65rem; padding-left:.75rem; }
.lib-filters { display:none; flex-wrap:wrap; align-items:center; gap:.5rem; width:100%; }
.lib-filters.expanded { display:flex; }
.split .lib-list { display:none; }
@container (min-width: 52rem) {
  .library:not(.split) .lib-filters { display:flex; width:auto; order:-1; }
  .library:not(.split) .filter-toggle { display:none; }
}
@container (min-width: 56rem) {
  .split .lib-list { display:block; flex:0 0 clamp(23rem,37%,32rem); border-right:1px solid var(--color-border); padding:1.25rem; }
  .split .lib-list strong { font-size:1rem; }
}
.lib-prose { line-height:1.8; }
.lib-prose :is(p,ul,ol,pre,blockquote,h1,h2,h3,h4,h5,h6) { margin-top:1.15rem; }
.lib-prose :is(h1,h2,h3,h4,h5,h6) { font-size:1.25rem; color:white; font-weight:600; }
.lib-prose :is(ul,ol) { padding-left:1.6rem; list-style:revert; }
.lib-prose a { color:#b9adff; text-decoration:underline; }
.lib-prose :is(pre,blockquote) { background:var(--color-surface); padding:1rem; overflow:auto; }
.lib-prose blockquote { border-left:2px solid var(--color-accent); }
.lib-prose code { font-family:var(--font-mono); font-size:.9em; }
.lib-prose table { display:block; overflow:auto; }
.lib-prose td,.lib-prose th { padding:.4rem; border:1px solid var(--color-border); }
</style>
