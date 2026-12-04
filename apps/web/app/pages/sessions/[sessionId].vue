<script setup lang="ts">
import { useSessionWorkspace } from '../../composables/sessions/useSessionWorkspace'
import { sessionWorkspaceKey } from '../../types/sessions/workspace'
import { entityId, clockText } from '../../utils/sessions/session'
import { useAuthStore } from '../../stores/auth.store'
definePageMeta({ layout: 'default', key: route => String(route.params.sessionId) })
const id = entityId(useRoute().params.sessionId)
if (id === null) throw createError({ statusCode: 404, statusMessage: 'Session not found' })
const workspace = useSessionWorkspace(id), account = useAuthStore(), route = useRoute()
provide(sessionWorkspaceKey, workspace)
const { session, topic, loading, error, syncError, active, busy, elapsed, recovered, dirty } = workspace
const { t } = useI18n()
useHead({ title: () => `${topic.value?.label ?? t('session.title')} · lockedIn` })
onBeforeRouteLeave(async () => { if (!account.authenticated) return true; if (busy.value) return false; if (dirty.value && active.value) await workspace.saveNotes(); return true })
</script>
<template>
  <div class="mx-auto max-w-5xl space-y-6 p-5 sm:p-8">
    <p v-if="loading" role="status" class="py-16 text-center text-slate-400">{{ t('common.loading') }}</p>
    <div v-else-if="!session" class="grid gap-4"><UiAlert v-if="error" tone="error">{{ error }}</UiAlert><UiButton variant="secondary" @click="workspace.sync">{{ t('common.retry') }}</UiButton><NuxtLink to="/map" class="rounded py-3 text-accent">{{ t('session.backMap') }}</NuxtLink></div>
    <template v-else>
      <header class="flex flex-wrap items-start justify-between gap-5"><div class="min-w-0"><p class="font-mono text-xs uppercase tracking-widest text-accent">{{ t(active ? session.isPaused ? 'session.paused' : 'session.running' : 'session.finished') }}</p><h1 class="mt-2 break-words text-2xl font-semibold text-white">{{ topic?.label }}</h1><p class="mt-2 text-sm text-slate-400">{{ t('session.goal', { duration: clockText(session.targetSecs) }) }}</p></div><div class="rounded-xl border border-border bg-surface px-5 py-3 text-center"><p class="font-mono text-3xl tabular-nums text-white" :aria-label="t('session.focusTime')">{{ clockText(elapsed) }}</p><p class="mt-2 text-xs text-slate-400">{{ t('session.focusTime') }}</p></div></header>
      <UiAlert v-if="syncError" tone="error">{{ syncError }} <button type="button" class="ml-2 rounded underline" :disabled="busy" @click="workspace.sync">{{ t('common.retry') }}</button></UiAlert>
      <UiAlert v-if="session.status === 'saved'">{{ t('session.autoSaved') }}</UiAlert>
      <UiAlert v-else-if="!active">{{ t(session.hitGoal ? 'session.goalHit' : 'session.completed') }}</UiAlert>
      <UiAlert v-if="active && session.isPaused">{{ t('session.pauseLimit') }}</UiAlert>
      <div v-if="recovered !== null" class="grid gap-3 rounded-lg border border-accent/30 bg-accent-soft p-4"><p class="text-sm leading-6">{{ t('session.notes.recovered') }}</p><div class="flex flex-wrap gap-2"><UiButton variant="secondary" @click="workspace.restoreNotes">{{ t('session.notes.restore') }}</UiButton><UiButton variant="secondary" @click="workspace.discardRecovered">{{ t('session.notes.useServer') }}</UiButton></div></div>
      <UiAlert v-if="!active && dirty">{{ t('session.notes.endedDraft') }}</UiAlert>
      <nav class="flex flex-wrap gap-2 border-b border-border pb-4" :aria-label="t('session.navigation')"><NuxtLink :to="`/sessions/${id}`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path === `/sessions/${id}` ? 'page' : undefined" :class="route.path === `/sessions/${id}` ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.notes.title') }}</NuxtLink><NuxtLink :to="`/sessions/${id}/dump`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path.endsWith('/dump') ? 'page' : undefined" :class="route.path.endsWith('/dump') ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.dump.title') }}</NuxtLink><NuxtLink v-if="!active" :to="`/sessions/${id}/reflect`" class="rounded-md px-4 py-3 text-sm" :aria-current="route.path.endsWith('/reflect') ? 'page' : undefined" :class="route.path.endsWith('/reflect') ? 'bg-accent-soft text-accent' : 'text-slate-400'">{{ t('session.reflection.title') }}</NuxtLink></nav>
      <NuxtPage />
      <SessionsMusicPlayer v-if="active" />
      <footer class="flex flex-wrap gap-3 border-t border-border pt-5"><template v-if="active"><UiButton variant="secondary" :pending="busy" :disabled="recovered !== null" @click="workspace.action(session.isPaused ? 'resume' : 'pause')">{{ t(session.isPaused ? 'session.resume' : 'session.pause') }}</UiButton><UiButton :pending="busy" :disabled="recovered !== null" @click="workspace.action('stop')">{{ t('session.end') }}</UiButton></template><NuxtLink v-else to="/map" class="rounded-md px-4 py-3 text-sm text-accent">{{ t('session.backMap') }}</NuxtLink></footer>
    </template>
  </div>
</template>
