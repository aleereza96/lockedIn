<script setup lang="ts">
import { Handle, Position } from '@xyflow/vue'
import type { TopicGraphData } from '../../../types/topics/graph'
defineProps<{ data: TopicGraphData; selected: boolean; showLabel: boolean }>()
const emit = defineEmits<{ select: []; focus: [] }>()
const { t, n } = useI18n()

function onFocus(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) emit('focus')
}
</script>

<template>
  <div class="relative" :style="{ width: `${data.width}px`, height: `${data.height}px` }">
    <Handle id="in" type="target" :position="Position.Left" :is-connectable="false" aria-hidden="true" class="topic-handle" />
    <button
      type="button"
      class="group nopan pointer-events-auto cursor-grab active:cursor-grabbing absolute top-1/2 left-1/2 grid min-h-8 min-w-8 -translate-1/2 place-items-center rounded-full focus-visible:outline-none"
      :aria-label="t('map.graph.topicLabel', { topic: data.topic.label, count: n(data.topic.sessionCount) }, data.topic.sessionCount)"
      :aria-pressed="selected"
      :style="{ width: `${data.diameter}px`, height: `${data.diameter}px` }"
      @click.stop="emit('select')"
      @focus="onFocus"
      @keydown.stop
    >
      <span
        aria-hidden="true"
        class="rounded-full border border-white/25 transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-white group-focus-visible:ring-offset-4 group-focus-visible:ring-offset-bg"
        :class="selected ? 'ring-2 ring-accent ring-offset-3 ring-offset-bg' : 'group-hover:ring-2 group-hover:ring-white/40 group-hover:ring-offset-3 group-hover:ring-offset-bg'"
        :style="{ width: `${data.diameter}px`, height: `${data.diameter}px`, backgroundColor: `color-mix(in srgb, ${data.topic.color || 'var(--color-accent)'} 78%, white)` }"
      />
      <span
        aria-hidden="true"
        class="pointer-events-none absolute top-full left-1/2 mt-0.5 max-w-40 -translate-x-1/2 truncate rounded-sm bg-bg/90 px-1.5 py-0.5 text-xs whitespace-nowrap"
        :class="selected ? 'font-semibold text-white' : ['text-slate-300', showLabel ? '' : 'invisible group-hover:visible group-focus-visible:visible']"
      >{{ data.topic.label }}</span>
    </button>
    <Handle id="out" type="source" :position="Position.Right" :is-connectable="false" aria-hidden="true" class="topic-handle" />
  </div>
</template>

<style scoped>
.topic-handle.vue-flow__handle {
  top: 50%;
  left: 50%;
  right: auto;
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;
  border: 0;
  opacity: 0;
  pointer-events: none;
  transform: none;
}
</style>
