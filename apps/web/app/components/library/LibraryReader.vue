<script setup lang="ts">
import type { Detail } from '../../types/library/models'
import { displayTitle, downloadNote, exportText, readerText, renderBody } from '../../utils/library/content'
import { clockText } from '../../utils/sessions/session'
const props = defineProps<{ entry: Detail; marking: boolean }>()
defineEmits<{ bookmark: []; edit: []; close: [] }>()
const { desktop } = useRuntimeConfig().public
const notice = ref('')
const html = computed(() => renderBody(readerText(props.entry)))
const date = computed(() => new Date(props.entry.created).toLocaleDateString(undefined, { dateStyle: 'medium' }))
const links = computed(() => props.entry.sources.map(source => ({ ...source, host: new URL(source.url).hostname, icon: new URL('/favicon.ico', source.url).href })))
const icons = ref(false)
async function copy() {
  try {
    await navigator.clipboard.writeText(exportText(props.entry))
    notice.value = 'Copied'
  } catch { notice.value = 'Clipboard unavailable. Select the text to copy it.' }
}
async function download() {
  try {
    const file = await downloadNote(props.entry, desktop)
    notice.value = file ? 'Saved to Downloads · ' + file : 'Download started'
  } catch { notice.value = 'Could not download this note. Try copying it instead.' }
}
</script>
<template>
  <article class="min-w-0 [overflow-wrap:anywhere]">
    <header class="flex flex-wrap items-center justify-between gap-y-2">
      <button class="lib-icon mr-auto gap-1" aria-label="Back to Library" @click="$emit('close')"><LibraryIcon name="back" /><span class="text-sm">Library</span></button>
      <button class="lib-icon" :aria-pressed="entry.bookmarked" :disabled="marking" aria-label="Bookmark entry" title="Bookmark" @click="$emit('bookmark')"><LibraryIcon name="bookmark" :filled="entry.bookmarked" /></button>
      <button class="lib-icon" title="Copy" aria-label="Copy entry" @click="copy"><LibraryIcon name="copy" /></button>
      <template v-if="entry.kind === 'note'">
        <button class="lib-icon" title="Download Markdown" aria-label="Download Markdown" @click="download"><LibraryIcon name="download" /></button>
        <button class="lib-icon" title="Edit note" aria-label="Edit note" @click="$emit('edit')"><LibraryIcon name="edit" /></button>
      </template>
    </header>
    <p role="status" class="text-sm text-accent empty:hidden">{{ notice }}</p>
    <div class="mt-7 flex items-center gap-2 text-sm text-muted"><LibraryIcon :name="entry.kind" /><span><span class="capitalize">{{ entry.kind }}</span>{{ entry.topic ? ' · ' + entry.topic : '' }} · {{ date }}</span></div>
    <h2 class="mt-5 text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl">{{ displayTitle(entry) }}</h2>
    <!-- MarkdownIt escapes HTML and rejects non-web links. Remote images are disabled. -->
    <div class="lib-prose" v-html="html" />
    <section v-if="links.length" class="mt-9 space-y-4">
      <h3 class="text-xs font-medium tracking-widest text-muted uppercase">Sources</h3>
      <a v-for="link in links" :key="link.id" :href="link.url" target="_blank" rel="noopener noreferrer" class="flex items-start gap-3 text-accent hover:underline">
        <span class="relative mt-1"><LibraryIcon name="link" /><img v-if="icons" :src="link.icon" referrerpolicy="no-referrer" alt="" class="absolute inset-0 size-5 bg-bg" @error="($event.target as HTMLImageElement).hidden = true"></span>
        <span>{{ link.title || link.url }} ↗<span class="block text-sm text-muted">{{ link.host }}</span></span>
      </a>
      <button v-if="!desktop && !icons" class="text-xs text-muted hover:text-white" @click="icons = true">Load icons from source sites</button>
    </section>
    <div v-if="entry.sessionId" class="mt-8 flex items-center justify-between gap-3 border-t border-border pt-5">
      <NuxtLink :to="{ path: '/sessions/' + entry.sessionId, query: { from: 'library' } }" class="py-3 text-accent hover:underline">Open session ↗</NuxtLink>
      <span class="font-mono text-sm text-muted">{{ clockText(entry.duration ?? 0) }}</span>
    </div>
  </article>
</template>
