<script setup lang="ts">
import type { Topic, Edge } from '../../types/domain/models'
const props = defineProps<{ topic: Topic; topics: Topic[]; connections: Edge[]; pending: boolean }>()
const emit = defineEmits<{ start: []; edit: []; connect: []; delete: []; close: []; select: [id: number]; disconnect: [edge: Edge] }>()
const { t, n, d } = useI18n()
const parent = computed(() => props.topics.find(topic => topic.id === props.topic.parentId))
const children = computed(() => props.topics.filter(topic => topic.parentId === props.topic.id))
const related = computed(() => props.connections.filter(edge => edge.fromTopicId === props.topic.id || edge.toTopicId === props.topic.id))
const labels = computed(() => new Map(props.topics.map(topic => [topic.id, topic.label])))
function label(id: number) { return labels.value.get(id) ?? t('topics.unavailable') }
</script>
<template>
  <aside class="min-w-0 rounded-xl border border-border bg-surface p-5" :aria-label="t('map.topicDetails')">
    <header class="flex items-start justify-between gap-3"><h2 class="break-words text-xl font-medium text-white">{{ topic.label }}</h2><button type="button" class="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded text-slate-400 hover:text-white" :disabled="pending" :aria-label="t('topics.closeDetails')" @click="emit('close')">×</button></header>
    <UiButton class="mt-4 w-full" :disabled="pending" @click="emit('start')">{{ t('session.start.action') }}</UiButton>
    <div class="mt-3 flex flex-wrap gap-2"><UiButton variant="secondary" :disabled="pending" @click="emit('edit')">{{ t('topics.edit') }}</UiButton><UiButton variant="secondary" :disabled="pending || topics.length < 2" @click="emit('connect')">{{ t('topics.connect') }}</UiButton></div>
    <dl class="mt-6 grid gap-4 text-sm">
      <div class="flex justify-between gap-4"><dt class="text-slate-400">{{ t('map.sessions') }}</dt><dd class="font-mono">{{ n(topic.sessionCount) }}</dd></div>
      <div class="flex justify-between gap-4"><dt class="text-slate-400">{{ t('map.focusTime') }}</dt><dd>{{ t('onboarding.minutes', { count: n(Math.floor(topic.totalFocusSecs / 60)) }, Math.floor(topic.totalFocusSecs / 60)) }}</dd></div>
      <div class="grid gap-1"><dt class="text-slate-400">{{ t('map.lastStudied') }}</dt><dd>{{ topic.lastStudiedAt ? d(new Date(topic.lastStudiedAt), 'short') : t('map.notStarted') }}</dd></div>
    </dl>
    <section class="mt-6 border-t border-border pt-5"><h3 class="text-sm font-medium text-white">{{ t('topics.hierarchy') }}</h3><p class="mt-2 text-xs leading-5 text-slate-400">{{ t('topics.hierarchyHint') }}</p>
      <p v-if="!parent" class="mt-3 text-sm text-slate-400">{{ t('topics.noParent') }}</p>
      <button v-else type="button" class="mt-2 min-h-11 break-words rounded text-left text-sm text-accent hover:underline" :disabled="pending" @click="emit('select', parent.id)">{{ t('topics.parentOf', { topic: parent.label }) }}</button>
      <ul v-if="children.length" class="mt-2 border-l border-border pl-3"><li v-for="child in children" :key="child.id"><button type="button" class="min-h-11 break-words rounded text-left text-sm text-slate-300 hover:text-white" :disabled="pending" @click="emit('select', child.id)">{{ child.label }}</button></li></ul>
    </section>
    <section class="mt-5 border-t border-border pt-5"><h3 class="text-sm font-medium text-white">{{ t('topics.connections') }}</h3><p class="mt-2 text-xs leading-5 text-slate-400">{{ t('topics.connectionHint') }}</p>
      <p v-if="!related.length" class="mt-3 text-sm text-slate-400">{{ t('topics.noConnections') }}</p>
      <ul v-else class="mt-3 grid gap-3"><li v-for="edge in related" :key="edge.id" class="flex items-start gap-2 rounded-md bg-bg p-2"><button type="button" class="min-h-11 min-w-0 flex-1 break-words rounded px-1 text-left text-sm leading-6 text-slate-300 hover:text-white" :disabled="pending" @click="emit('select', edge.fromTopicId === topic.id ? edge.toTopicId : edge.fromTopicId)">{{ t('topics.connectionLabel', { from: label(edge.fromTopicId), to: label(edge.toTopicId) }) }}</button><button type="button" class="flex size-11 shrink-0 items-center justify-center rounded text-slate-400 hover:text-trash" :disabled="pending" :aria-label="t('topics.disconnectLabel', { from: label(edge.fromTopicId), to: label(edge.toTopicId) })" @click="emit('disconnect', edge)">×</button></li></ul>
    </section>
    <blockquote v-if="topic.latestReflectionSnippet" class="mt-6 break-words border-l-2 border-accent pl-3 text-sm leading-6 text-slate-300">{{ topic.latestReflectionSnippet }}</blockquote>
    <div class="mt-6 border-t border-border pt-4"><button type="button" class="min-h-11 rounded text-sm text-trash hover:underline" :disabled="pending" @click="emit('delete')">{{ t('topics.delete') }}</button></div>
  </aside>
</template>
