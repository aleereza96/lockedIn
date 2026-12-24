<script setup lang="ts">
import type { Draft, Results } from '../../types/library/models'
defineProps<{ topics: Results['topics']; linked: boolean; saving: boolean }>()
const draft = defineModel<Draft>({ required: true })
defineEmits<{ save: []; cancel: [] }>()
</script>
<template>
  <form @submit.prevent="$emit('save')">
    <fieldset class="grid min-w-0 gap-4" :disabled="saving">
      <div class="flex items-center justify-between gap-2">
        <button class="lib-control" type="button" @click="$emit('cancel')">Cancel</button>
        <button class="lib-primary" type="submit" :disabled="!draft.body.trim()">{{ saving ? 'Saving…' : 'Save note' }}</button>
      </div>
      <input v-model="draft.title" aria-label="Title (optional)" placeholder="Title (optional)" class="min-w-0 p-3 text-xl font-semibold" maxlength="200">
      <select v-if="!linked" v-model="draft.topicId" aria-label="Topic (optional)" class="lib-control w-full">
        <option :value="null">No topic</option>
        <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.label }}</option>
      </select>
      <textarea v-model="draft.body" required maxlength="100000" aria-label="Note body" placeholder="Write a thought…" class="min-h-56 w-full resize-y p-4 leading-7" />
      <small class="text-muted">Markdown supported · {{ draft.body.length.toLocaleString() }} / 100,000</small>
      <div v-for="(link, i) in draft.sources" :key="i" class="grid min-w-0 gap-2 rounded-lg border border-border p-3">
        <div class="flex items-center justify-between text-sm"><span>Source {{ i + 1 }}</span><button class="lib-icon" :aria-label="'Remove source ' + (i + 1)" type="button" @click="draft.sources.splice(i, 1)"><LibraryIcon name="close" /></button></div>
        <input v-model="link.url" class="min-w-0 p-3" type="url" required maxlength="2048" placeholder="https://…" :aria-label="'Source URL ' + (i + 1)">
        <input v-model="link.title" class="min-w-0 p-3" maxlength="200" placeholder="Source title (optional)" :aria-label="'Source title ' + (i + 1)">
      </div>
      <button type="button" class="lib-control justify-self-start" :disabled="draft.sources.length >= 20" @click="draft.sources.push({ url: '' })"><LibraryIcon name="plus" />Add source</button>
    </fieldset>
  </form>
</template>
