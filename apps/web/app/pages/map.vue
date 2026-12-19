<script setup lang="ts">
import { useFirstSessionGuide } from '../composables/onboarding/useFirstSessionGuide'
import { useTopicMap } from '../composables/topics/useTopicMap'
import TopicGraph from '../components/topics/TopicGraph.client.vue'
import type { Topic, Edge } from '../types/domain/models'
import type { TopicInput, EdgeInput } from '../types/api/contracts'
import { useAuthStore } from '../stores/auth.store'
import { useSessionStart } from '../composables/sessions/useSessionStart'
definePageMeta({ layout: 'default' })
const { t } = useI18n()
useHead({ title: () => `${t('navigation.map')} · intenti` })
const map = useTopicMap()
const account = useAuthStore()
const sessionStart = useSessionStart()
const { topics, selected, connections, loading, saving, error, actionError, notice, createOpen, syncWarning, load, select, create } = map
const { enabled: guideEnabled, topicId: guideTopicId, followTopic, dismiss: dismissGuide } = useFirstSessionGuide()
const guideTopic = computed(() => topics.value.find(topic => topic.id === guideTopicId.value))
const guideStep = computed(() => {
  if (!guideEnabled.value || loading.value || error.value) return null
  if (guideTopic.value) {
    if (guideTopic.value.sessionCount > 0) return 'progress'
    return sessionStart.active.value ? null : 'start'
  }
  return topics.value.length === 0 ? 'topic' : null
})

async function createFirstTopic(input: TopicInput) {
  const guiding = guideStep.value === 'topic'
  if (await create(input) && guiding && guideEnabled.value && selected.value) followTopic(selected.value.id)
}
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
const expanded = ref(false)
let opener: HTMLElement | null = null
function chooseTopic(id: number) {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  void select(id)
}
async function closeDetails() {
  await select(null)
  await nextTick()
  const target = opener?.isConnected && opener.getClientRects().length ? opener : heading.value
  target?.focus({ preventScroll: true })
  opener = null
}
watch(() => selected.value?.id, () => { expanded.value = false })
function openCreate() {
  map.resetAction()
  createOpen.value = true
}
onMounted(load)
</script>
<template>
  <div class="flex min-h-0 flex-1 flex-col [&>*:not(.map-canvas)]:shrink-0">
    <header class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-6">
      <h1 ref="heading" tabindex="-1" class="rounded text-lg font-semibold text-white sm:text-xl">{{ t('map.title') }}</h1>
      <div v-if="!loading" class="flex items-center gap-3">
        <button class="min-h-11 rounded px-1 text-sm text-muted hover:text-white" :disabled="saving" @click="load">{{ t('topics.refresh') }}</button>
        <UiButton v-if="!error && topics.length" class="max-lg:hidden" :disabled="saving" @click="openCreate">＋ {{ t('topics.createTitle') }}</UiButton>
      </div>
    </header>
    <UiAlert v-if="notice" class="m-4">{{ notice }}</UiAlert>
    <div v-if="syncWarning" class="m-4 grid gap-2"><UiAlert>{{ t('topics.syncWarning') }}</UiAlert><UiButton variant="secondary" @click="map.refreshAccount">{{ t('common.retry') }}</UiButton></div>
    <OnboardingFirstSessionGuide v-if="guideStep" :step="guideStep" class="m-4" @dismiss="dismissGuide">
      <template v-if="guideTopic">
        <UiButton v-if="guideStep === 'start'" :disabled="saving" @click="sessionStart.open(guideTopic)" class="min-w-0 [overflow-wrap:anywhere]">
          {{ selected && selected.id !== guideTopic.id ? t('firstSessionGuide.start.action', { topic: guideTopic.label }) : t('session.start.action') }}
        </UiButton>
        <UiButton v-else-if="selected?.id !== guideTopic.id" @click="chooseTopic(guideTopic.id)">{{ t('firstSessionGuide.viewTopic') }}</UiButton>
      </template>
    </OnboardingFirstSessionGuide>
    <p v-if="loading" role="status" class="py-16 text-center text-slate-400">{{ t('common.loading') }}</p>
    <div v-else-if="error" class="m-5 grid max-w-md gap-4"><UiAlert tone="error">{{ error }}</UiAlert><UiButton variant="secondary" @click="load">{{ t('common.retry') }}</UiButton></div>
    <div v-else-if="!topics.length" class="mx-auto flex max-w-lg flex-col items-center px-4 py-6 text-center sm:py-12">
      <template v-if="guideStep !== 'topic'">
        <span class="mb-6 inline-flex size-16 items-center justify-center rounded-full border border-accent/30 bg-accent-soft text-2xl text-accent" aria-hidden="true">＋</span>
        <h2 class="text-2xl font-medium text-white">{{ t('map.emptyTitle') }}</h2><p class="mt-3 mb-8 text-sm leading-6 text-slate-400">{{ t('map.emptyBody') }}</p>
      </template>
      <TopicsCreateForm :hide-heading="guideStep === 'topic'" :pending="saving" :error="actionError" first @submit="createFirstTopic" />
    </div>
    <div v-else class="map-canvas relative flex flex-1 flex-col xl:flex-row" :class="selected && expanded ? 'min-h-[460px] xl:min-h-[360px]' : 'min-h-[360px]'">
      <section class="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <ClientOnly>
          <TopicGraph :topics="topics" :connections="connections" :selected-id="selected?.id ?? null" @select="chooseTopic" />
          <template #fallback><p role="status" class="m-auto text-slate-400">{{ t('map.graph.loading') }}</p></template>
        </ClientOnly>
        <button class="absolute right-3 bottom-3 z-10 size-12 rounded-full bg-accent-dark text-2xl text-white shadow-lg lg:hidden" :disabled="saving" :aria-label="t('topics.createTitle')" @click="openCreate">+</button>
      </section>
      <TopicsTopicDetails v-if="selected" v-model:expanded="expanded" :topic="selected" :topics="topics" :connections="connections" :pending="saving"
        @start="sessionStart.open(selected)" @edit="open('edit')" @connect="open('connect')" @delete="open('delete')" @close="closeDetails" @select="select" @disconnect="removeConnection" />
    </div>
    <UiDialog v-if="createOpen" :title="t('topics.createTitle')" :pending="saving" @cancel="createOpen = false">
      <TopicsTopicForm :topics="topics" :pending="saving" :error="actionError" :first="false" @submit="create" @cancel="createOpen = false" />
    </UiDialog>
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

<style scoped>
.map-canvas {
  background-image: radial-gradient(var(--color-border) 1px, transparent 1px);
  background-size: 22px 22px;
}
</style>
