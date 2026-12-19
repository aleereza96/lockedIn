<script setup lang="ts">
import type { Session } from '../../types/domain/models'
import { clockText } from '../../utils/sessions/session'
const props = defineProps<{ session: Session; topic?: string }>()
const { locale } = useI18n()
const date = computed(() => new Intl.DateTimeFormat(locale.value, { timeStyle: 'short' }).format(new Date(props.session.startedAt)))
const status = computed(() => props.session.status === 'active' ? props.session.isPaused ? 'history.paused' : 'history.active' : props.session.autoClosedAt ? 'history.autoSaved' : props.session.hitGoal ? 'history.goalMet' : 'history.saved')
</script>
<template>
  <article class="grid min-w-0 grid-cols-1 gap-3 py-4 [overflow-wrap:anywhere] md:grid-cols-[minmax(0,1fr)_auto]">
    <div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><h3 class="text-lg font-medium text-white">{{ topic ?? $t('history.topicFallback', { id: session.topicId }) }}</h3><time :datetime="session.startedAt" class="mt-1 block text-xs text-slate-400">{{ date }}</time></div><span class="rounded-md bg-surface-raise px-3 py-2 text-xs text-slate-300">{{ $t(status) }}</span></div>
    <dl class="flex flex-wrap gap-x-6 gap-y-3 text-sm"><div><dt class="text-xs text-slate-400">{{ $t('history.focused') }}</dt><dd class="mt-1 font-mono tabular-nums">{{ clockText(session.netFocusSecs) }}</dd></div><div><dt class="text-xs text-slate-400">{{ $t('history.target') }}</dt><dd class="mt-1 font-mono tabular-nums">{{ clockText(session.targetSecs) }}</dd></div></dl>
    <p v-if="session.notes" class="col-span-full line-clamp-2 break-words text-sm leading-6 text-slate-400">{{ session.notes }}</p>
    <nav :aria-label="$t('history.sessionLinks', { id: session.id })" class="col-span-full flex flex-wrap gap-1 sm:gap-2"><NuxtLink :to="`/sessions/${session.id}`" class="inline-flex min-h-11 items-center rounded-md bg-accent-soft px-2 text-sm sm:px-3 text-accent">{{ $t(session.status === 'active' ? 'history.returnToSession' : 'history.notes') }}</NuxtLink><NuxtLink :to="`/sessions/${session.id}/dump`" class="inline-flex min-h-11 items-center rounded-md px-2 text-sm sm:px-3 text-slate-300 hover:bg-surface-raise">{{ $t('history.thoughts') }}</NuxtLink><NuxtLink v-if="session.status !== 'active'" :to="`/sessions/${session.id}/reflect`" class="inline-flex min-h-11 items-center rounded-md px-2 text-sm sm:px-3 text-slate-300 hover:bg-surface-raise">{{ $t('history.reflection') }}</NuxtLink></nav>
  </article>
</template>
