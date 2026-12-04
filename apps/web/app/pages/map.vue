<script setup lang="ts">
import { useTopicMap } from '../composables/topics/useTopicMap'
import TopicGraph from '../components/topics/TopicGraph.client.vue'
import type { Topic, Edge } from '../types/domain/models'
import type { TopicInput, EdgeInput } from '../types/api/contracts'
import { useAuthStore } from '../stores/auth.store'
import { useSessionStart } from '../composables/sessions/useSessionStart'
definePageMeta({ layout: 'default' })
const { t } = useI18n()
useHead({ title: () => `${t('navigation.map')} · lockedIn` })
const map = useTopicMap()
const account = useAuthStore()
const sessionStart = useSessionStart()
const { topics, selected, connections, loading, saving, error, actionError, notice, createOpen, syncWarning, load, select, create } = map
const heading = ref<HTMLElement | null>(null), confirmation = ref('')
type Dialog = { kind: 'edit' | 'delete' | 'connect'; topic: Topic } | { kind: 'disconnect'; edge: Edge; from: string; to: string }
const dialog = ref<Dialog | null>(null)
function open(kind: 'edit' | 'delete' | 'connect') { if (selected.value && !saving.value) { map.resetAction(); confirmation.value = ''; dialog.value = { kind, topic: { ...selected.value } } } }
function removeConnection(edge: Edge) {
  if (saving.value) return
  map.resetAction(); dialog.value = { kind: 'disconnect', edge: { ...edge }, from: topics.value.find(topic => topic.id === edge.fromTopicId)?.label ?? t('topics.unavailable'), to: topics.value.find(topic => topic.id === edge.toTopicId)?.label ?? t('topics.unavailable') }
}
function close() { if (!saving.value) dialog.value = null }
async function save(input: TopicInput) {
  const target = dialog.value
  if (target?.kind === 'edit' && await map.update(target.topic.id, input)) dialog.value = null
}
async function connect(input: EdgeInput) { if (await map.connect(input)) dialog.value = null }
async function confirmDelete() {
  const target = dialog.value
  if (target?.kind !== 'delete' || confirmation.value.trim() !== target.topic.label) return
  if (await map.removeTopic(target.topic.id)) { dialog.value = null; await nextTick(); heading.value?.focus() }
}
async function confirmDisconnect() {
  const target = dialog.value
  if (target?.kind === 'disconnect' && await map.disconnect(target.edge.id)) dialog.value = null
}
onBeforeRouteLeave(() => !saving.value || !account.authenticated)
onMounted(load)
</script>
<template>
  <div class="p-5 sm:p-8 lg:p-10">
    <header class="mb-8 flex flex-wrap items-center justify-between gap-5">
      <div><p class="font-mono text-xs uppercase tracking-widest text-accent">{{ t('map.eyebrow') }}</p><h1 ref="heading" tabindex="-1" class="mt-2 rounded text-3xl font-semibold text-white">{{ t('map.title') }}</h1></div>
      <div class="flex flex-wrap gap-2"><UiButton v-if="!loading" variant="secondary" :disabled="saving" @click="load">{{ t('topics.refresh') }}</UiButton><UiButton v-if="!loading && !error && topics.length" variant="secondary" :disabled="saving" @click="map.resetAction(); createOpen = !createOpen">{{ t('topics.createTitle') }}</UiButton></div>
    </header>
    <UiAlert v-if="notice" class="mb-5">{{ notice }}</UiAlert>
    <div v-if="syncWarning" class="mb-5 grid gap-2"><UiAlert>{{ t('topics.syncWarning') }}</UiAlert><UiButton variant="secondary" @click="map.refreshAccount">{{ t('common.retry') }}</UiButton></div>
    <p v-if="loading" role="status" class="py-16 text-center text-slate-400">{{ t('common.loading') }}</p>
    <div v-else-if="error" class="grid max-w-md gap-4"><UiAlert tone="error">{{ error }}</UiAlert><UiButton variant="secondary" @click="load">{{ t('common.retry') }}</UiButton></div>
    <div v-else-if="!topics.length" class="mx-auto flex max-w-lg flex-col items-center py-6 text-center sm:py-12">
      <span class="mb-6 inline-flex size-16 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-2xl text-accent" aria-hidden="true">＋</span>
      <h2 class="text-2xl font-medium text-white">{{ t('map.emptyTitle') }}</h2><p class="mt-3 mb-8 text-sm leading-6 text-slate-400">{{ t('map.emptyBody') }}</p>
      <TopicsCreateForm :pending="saving" :error="actionError" first @submit="create" />
    </div>
    <div v-else class="grid items-start gap-6" :class="selected ? 'xl:grid-cols-[minmax(0,1fr)_18rem]' : ''">
      <section class="min-w-0">
        <TopicsCreateForm v-if="createOpen" class="mb-6" :topics="topics" :pending="saving" :error="actionError" :first="false" @submit="create" @cancel="createOpen = false" />
        <ClientOnly><TopicGraph :topics="topics" :connections="connections" :selected-id="selected?.id ?? null" @select="select" /><template #fallback><p role="status" class="flex min-h-[360px] items-center justify-center rounded-xl border border-border text-slate-400">{{ t('map.graph.loading') }}</p></template></ClientOnly>
        <p class="mt-4 text-sm text-slate-400">{{ t('map.selectHint') }}</p>
      </section>
      <TopicsTopicDetails v-if="selected" :topic="selected" :topics="topics" :connections="connections" :pending="saving" @start="sessionStart.open(selected)" @edit="open('edit')" @connect="open('connect')" @delete="open('delete')" @close="select(null)" @select="select" @disconnect="removeConnection" />
    </div>
    <SessionsStartDialog :start="sessionStart" />
    <UiDialog v-if="dialog" :title="dialog.kind === 'edit' ? t('topics.editTitle', { topic: dialog.topic.label }) : dialog.kind === 'delete' ? t('topics.deleteTitle', { topic: dialog.topic.label }) : dialog.kind === 'connect' ? t('topics.connectTitle', { topic: dialog.topic.label }) : t('topics.disconnectTitle')" :pending="saving" @cancel="close">
      <TopicsTopicForm v-if="dialog.kind === 'edit'" :key="dialog.topic.id" :topic="dialog.topic" :topics="topics" :pending="saving" :error="actionError" @submit="save" @cancel="close" />
      <TopicsConnectionForm v-else-if="dialog.kind === 'connect'" :topic="dialog.topic" :topics="topics" :connections="connections" :pending="saving" :error="actionError" @submit="connect" @cancel="close" />
      <form v-else-if="dialog.kind === 'delete'" class="grid gap-5" :aria-busy="saving" @submit.prevent="confirmDelete">
        <p class="text-sm font-medium text-trash">{{ t('topics.deleteWarning') }}</p>
        <ul class="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300"><li>{{ t('topics.deleteHistory') }}</li><li>{{ t('topics.deleteActive') }}</li><li>{{ t('topics.deleteConnections') }}</li><li>{{ t('topics.keepChildren') }}</li></ul>
        <UiField v-slot="field" :label="t('topics.confirmName', { topic: dialog.topic.label })"><UiInput :id="field.id" v-model="confirmation" name="confirmation" autocomplete="off" :disabled="saving" /></UiField>
        <UiAlert v-if="actionError" tone="error">{{ actionError }}</UiAlert>
        <div class="flex flex-wrap gap-3"><UiButton type="submit" variant="danger" :pending="saving" :disabled="confirmation.trim() !== dialog.topic.label">{{ t('topics.deleteForever') }}</UiButton><UiButton variant="secondary" :disabled="saving" @click="close">{{ t('common.cancel') }}</UiButton></div>
      </form>
      <form v-else-if="dialog.kind === 'disconnect'" class="grid gap-5" :aria-busy="saving" @submit.prevent="confirmDisconnect"><p class="break-words text-sm leading-6 text-slate-300">{{ t('topics.disconnectConfirm', { from: dialog.from, to: dialog.to }) }}</p><p class="text-sm leading-6 text-slate-400">{{ t('topics.disconnectSafe') }}</p><UiAlert v-if="actionError" tone="error">{{ actionError }}</UiAlert><div class="flex gap-3"><UiButton type="submit" variant="danger" :pending="saving">{{ t('topics.disconnect') }}</UiButton><UiButton variant="secondary" :disabled="saving" @click="close">{{ t('common.cancel') }}</UiButton></div></form>
    </UiDialog>
  </div>
</template>
