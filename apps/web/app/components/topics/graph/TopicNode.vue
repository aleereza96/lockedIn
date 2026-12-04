<script setup lang="ts">
import { Handle, Position } from '@xyflow/vue'
import type { TopicGraphData } from '../../../types/topics/graph'
defineProps<{ data: TopicGraphData; selected: boolean }>()
const emit = defineEmits<{ select: []; focus: [] }>()
const { t, n } = useI18n()
function onFocus(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) emit('focus')
}
</script>
<template>
  <div class="relative" :style="{ width: `${data.width}px`, height: `${data.height}px` }">
    <Handle id="in" type="target" :position="Position.Left" :is-connectable="false" aria-hidden="true" class="pointer-events-none opacity-0" :style="{ top: `${data.diameter / 2}px`, left: `${(data.width - data.diameter) / 2}px` }" />
    <Handle id="parent-in" type="target" :position="Position.Left" :is-connectable="false" aria-hidden="true" class="pointer-events-none opacity-0" :style="{ top: `${data.diameter * 0.28}px`, left: `${(data.width - data.diameter) / 2 + data.diameter * 0.051}px` }" />
    <button type="button" class="nodrag nopan pointer-events-auto flex size-full flex-col items-center gap-3 rounded-xl outline-offset-8" :aria-label="t('map.graph.topicLabel', { topic: data.topic.label, count: n(data.topic.sessionCount) }, data.topic.sessionCount)" :aria-pressed="selected" :title="data.topic.label" @click.stop="emit('select')" @focus="onFocus" @keydown.stop>
      <span class="flex shrink-0 flex-col items-center justify-center rounded-full border-2 transition-[background-color,box-shadow]" :class="selected ? 'bg-accent-soft ring-2 ring-accent ring-offset-4 ring-offset-bg' : 'bg-surface-raise hover:bg-accent-soft'" :style="{ width: `${data.diameter}px`, height: `${data.diameter}px`, borderColor: data.topic.color || 'var(--color-accent)' }">
        <span class="font-mono text-2xl font-medium text-white" aria-hidden="true">{{ n(data.topic.sessionCount, { notation: 'compact', maximumFractionDigits: 1 }) }}</span>
        <span class="mt-1 text-[10px] text-slate-400" aria-hidden="true">{{ t('map.graph.sessions', data.topic.sessionCount) }}</span>
      </span>
      <span class="line-clamp-2 w-full break-words px-1 text-center text-sm leading-5" :class="selected ? 'text-white' : 'text-slate-300'" aria-hidden="true">{{ data.topic.label }}</span>
    </button>
    <Handle id="out" type="source" :position="Position.Right" :is-connectable="false" aria-hidden="true" class="pointer-events-none opacity-0" :style="{ top: `${data.diameter / 2}px`, right: `${(data.width - data.diameter) / 2}px` }" />
    <Handle id="parent-out" type="source" :position="Position.Right" :is-connectable="false" aria-hidden="true" class="pointer-events-none opacity-0" :style="{ top: `${data.diameter * 0.28}px`, right: `${(data.width - data.diameter) / 2 + data.diameter * 0.051}px` }" />
  </div>
</template>
