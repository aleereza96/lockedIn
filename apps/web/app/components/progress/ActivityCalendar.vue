<script setup lang="ts">
import { useActivity } from '../../composables/progress/useActivity'
import { activityDays, activityMonths } from '../../utils/progress/activity'
import { clockText } from '../../utils/sessions/session'

const { data, failed, load } = useActivity()
const { t, locale } = useI18n()
const days = computed(() => data.value ? activityDays(data.value) : [])
const captions = computed(() => activityMonths(days.value))
const selected = ref<number | null>(null)
const current = computed(() => selected.value ?? days.value.length - 1)
const colors = ['bg-surface-raise', 'bg-accent/25', 'bg-accent/50', 'bg-accent/75', 'bg-accent']
const bands = ['zero', 'short', 'medium', 'long', 'hour']
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'medium', timeZone: 'UTC' }))
const weekday = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'short', timeZone: 'UTC' }))
const month = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'short', timeZone: 'UTC' }))
function description(index: number) {
  const day = days.value[index]
  return day ? date.value.format(day.date) + ' · ' + clockText(day.seconds) + (day.unfinished ? ' · ' + t('progress.activity.unfinished') : '') : ''
}
function move(event: KeyboardEvent, index: number) {
  const offsets: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowDown: 1, ArrowUp: -1 }
  const offset = offsets[event.key]
  if (!offset) return
  event.preventDefault()
  const next = index + offset
  if (next < 0 || next >= days.value.length) return
  if (Math.abs(offset) === 1 && Math.floor(index / 7) !== Math.floor(next / 7)) return
  const grid = (event.currentTarget as HTMLElement).parentElement
  grid?.querySelectorAll('button')[next]?.focus()
}
</script>
<template>
  <section class="space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-white">{{ t('progress.activity.title') }}</h2>
      <output class="font-mono text-sm text-accent">{{ description(current) }}</output>
    </div>
    <UiAlert v-if="failed" tone="error">
      {{ t('progress.activity.error') }}
      <button class="rounded px-2 underline" @click="load">{{ t('common.retry') }}</button>
    </UiAlert>
    <template v-else-if="data">
      <div class="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 gap-y-1 text-xs text-muted">
        <div class="col-start-2 grid grid-cols-12 gap-x-0.5 sm:gap-x-1" aria-hidden="true">
          <span v-for="(caption, i) in captions" :key="caption.key"
            :style="{ gridColumn: caption.column }"
            class="row-start-1 w-max whitespace-nowrap"
            :class="{
              'max-sm:row-start-2': captions[i - 1]?.column === caption.column - 1,
              'justify-self-end': caption.column === 12,
            }">
            {{ month.format(caption.date) }}
          </span>
        </div>
        <div class="grid grid-rows-7 items-center" aria-hidden="true">
          <span v-for="(day, i) in days.slice(0, 7)" :key="i">{{ i % 2 ? '' : weekday.format(day.date) }}</span>
        </div>
        <div class="grid grid-flow-col grid-cols-12 grid-rows-7 gap-0.5 sm:gap-1">
          <button v-for="(day, i) in days" :key="i" class="grid h-6 place-items-center rounded-xs hover:ring-1 hover:ring-white"
            :class="[colors[day.level], { 'ring-1 ring-white': current === i }]"
            :title="description(i)" :aria-label="description(i)" :tabindex="current === i ? 0 : -1"
            @keydown="move($event, i)" @focus="selected = i" @click="selected = i">
            <span v-if="day.unfinished" aria-hidden="true" class="size-1.5 rounded-full bg-amber-300 ring-1 ring-black/60" />
          </button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span>{{ t('progress.activity.legend') }}</span>
        <span v-for="(band, i) in bands" :key="band" class="inline-flex items-center gap-1">
          <span class="size-3 rounded-xs" :class="colors[i]" />{{ t('progress.activity.' + band) }}
        </span>
        <span class="inline-flex items-center gap-1"><span class="size-1.5 rounded-full bg-amber-300" />{{ t('progress.activity.unfinished') }}</span>
      </div>
      <p class="text-xs leading-5 text-muted">{{ t('progress.activity.hint', { zone: data.timeZone }) }}</p>
    </template>
    <p v-else role="status">{{ t('common.loading') }}</p>
  </section>
</template>
