<script setup lang="ts">
import { useSessionRecovery } from '../../composables/sessions/useSessionRecovery'
import { clockText } from '../../utils/sessions/session'
const route = useRoute()
const { session, elapsed, error, pending, refresh } = useSessionRecovery()
</script>
<template>
  <div v-if="!route.path.startsWith('/sessions/')" class="space-y-2">
    <div v-if="session" class="flex flex-wrap items-center justify-between gap-3 border-b border-accent/30 bg-accent-soft px-5 py-3 text-sm"><p><span role="status">{{ $t(session.isPaused ? 'session.recovery.paused' : 'session.recovery.active') }}</span> <span aria-live="off" class="ml-2 font-mono">{{ clockText(elapsed) }}</span></p><NuxtLink :to="`/sessions/${session.id}`" class="inline-flex min-h-11 items-center rounded px-3 py-2 text-accent hover:underline">{{ $t('session.recovery.return') }}</NuxtLink></div>
    <div v-else-if="error" class="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3 text-sm text-slate-400"><p>{{ $t('session.recovery.failed') }}</p><button type="button" class="min-h-11 rounded px-3 text-accent" :disabled="pending" @click="refresh">{{ $t('common.retry') }}</button></div>
  </div>
</template>
