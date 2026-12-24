<script setup lang="ts">
import { useFirstSessionGuide } from '../../composables/onboarding/useFirstSessionGuide'
import { useSessionWorkspace } from '../../composables/sessions/useSessionWorkspace'
import { sessionWorkspaceKey } from '../../types/sessions/workspace'
import { entityId, clockText } from '../../utils/sessions/session'
import { useAuthStore } from '../../stores/auth.store'
definePageMeta({ layout: 'focus', key: route => String(route.params.sessionId) })
const id = entityId(useRoute().params.sessionId)
if (id === null) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
const workspace = useSessionWorkspace(id), account = useAuthStore(), route = useRoute()
provide(sessionWorkspaceKey, workspace)
const { session, topic, loading, error, syncError, active, busy, elapsed, recovered, dirty } = workspace
const { t } = useI18n()
const { topicId: guideTopicId, dismiss: dismissGuide } = useFirstSessionGuide()
const guided = computed(() => guideTopicId.value !== null && session.value?.topicId === guideTopicId.value)
const mapDestination = computed(() => route.query.from === 'library' ? '/library' : guided.value ? { path: '/map', query: { topic: guideTopicId.value } } : '/map')
useHead({ title: () => `${topic.value?.label ?? t('session.title')} · intenti` })
onBeforeRouteLeave(async () => { if (!account.authenticated) return true; if (busy.value) return false; if (dirty.value && active.value) await workspace.saveNotes(); return true })
</script>
<template>
  <div class="mx-auto max-w-3xl space-y-5 px-4 py-3 sm:px-8 sm:py-5">
    <p v-if="loading" role="status" class="py-16 text-center text-slate-400">{{ t('common.loading') }}</p>
    <div v-else-if="!session" class="grid gap-4"><UiAlert v-if="error" tone="error">{{ error }}</UiAlert><UiButton variant="secondary" @click="workspace.sync">{{ t('common.retry') }}</UiButton><NuxtLink to="/map" class="rounded py-3 text-accent">{{ t('session.backMap') }}</NuxtLink></div>
    <template v-else>
      <header>
        <div class="flex items-center justify-between gap-4 border-b border-border pb-2">
          <NuxtLink :to="mapDestination" class="inline-flex min-h-11 shrink-0 items-center gap-2 rounded text-sm text-accent"><span aria-hidden="true">←</span>{{ route.query.from === 'library' ? t('navigation.library') : t('session.backMap') }}</NuxtLink>
          <h1 class="min-w-0 text-right font-medium text-white [overflow-wrap:anywhere]">{{ topic?.label ?? t('session.title') }}</h1>
        </div>
        <div class="pt-5 text-center [@media(max-height:500px)]:pt-2">
          <p class="font-mono text-xs uppercase tracking-widest text-accent">{{ t(active ? session.isPaused ? 'session.paused' : 'session.running' : 'session.finished') }}</p>
          <p class="my-2 font-mono leading-tight tracking-tight tabular-nums text-white" :class="active ? 'text-[clamp(1.75rem,10vw,4.5rem)] [@media(max-height:500px)]:text-3xl' : 'text-3xl'">
            <span class="sr-only">{{ t('session.focusTime') }}</span>{{ clockText(elapsed) }}
          </p>
          <p class="text-sm text-muted">{{ t('session.goal', { duration: clockText(session.targetSecs) }) }}</p>
        </div>
        <div v-if="active" class="mt-4 flex flex-wrap justify-center gap-3">
          <UiButton variant="secondary" :pending="busy" :disabled="recovered !== null" @click="workspace.action(session.isPaused ? 'resume' : 'pause')">{{ t(session.isPaused ? 'session.resume' : 'session.pause') }}</UiButton>
          <UiButton :pending="busy" :disabled="recovered !== null" @click="workspace.action('stop')">{{ t('session.end') }}</UiButton>
        </div>
      </header>
      <UiAlert v-if="syncError" tone="error">{{ syncError }} <button type="button" class="ml-2 rounded underline" :disabled="busy" @click="workspace.sync">{{ t('common.retry') }}</button></UiAlert>
      <UiAlert v-if="session.status === 'saved'">{{ t('session.autoSaved') }}</UiAlert>
      <UiAlert v-else-if="!active">{{ t(session.hitGoal ? 'session.goalHit' : 'session.completed') }}</UiAlert>
      <UiAlert v-if="active && session.isPaused">{{ t('session.pauseLimit') }}</UiAlert>
      <div v-if="recovered !== null" class="grid gap-3 rounded-lg border border-accent/30 bg-accent-soft p-4"><p class="text-sm leading-6">{{ t('session.notes.recovered') }}</p><div class="flex flex-wrap gap-2"><UiButton variant="secondary" @click="workspace.restoreNotes">{{ t('session.notes.restore') }}</UiButton><UiButton variant="secondary" @click="workspace.discardRecovered">{{ t('session.notes.useServer') }}</UiButton></div></div>
      <UiAlert v-if="!active && dirty">{{ t('session.notes.endedDraft') }}</UiAlert>
      <OnboardingFirstSessionGuide v-if="guided" :step="active ? 'focus' : 'reflect'" @dismiss="dismissGuide">
        <NuxtLink v-if="!active && !route.path.endsWith('/reflect')" :to="`/sessions/${id}/reflect`" class="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-accent">
          {{ t('session.reflection.title') }}
        </NuxtLink>
      </OnboardingFirstSessionGuide>
      <nav class="flex flex-wrap gap-2 border-b border-border pb-4" :aria-label="t('session.navigation')"><NuxtLink :to="`/sessions/${id}`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path === `/sessions/${id}` ? 'page' : undefined" :class="route.path === `/sessions/${id}` ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.notes.title') }}</NuxtLink><NuxtLink :to="`/sessions/${id}/dump`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path.endsWith('/dump') ? 'page' : undefined" :class="route.path.endsWith('/dump') ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.dump.title') }}</NuxtLink><NuxtLink v-if="!active" :to="`/sessions/${id}/reflect`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path.endsWith('/reflect') ? 'page' : undefined" :class="route.path.endsWith('/reflect') ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.reflection.title') }}</NuxtLink></nav>
      <NuxtPage />
      <SessionsMusicPlayer v-if="active" />
    </template>
  </div>
</template>
