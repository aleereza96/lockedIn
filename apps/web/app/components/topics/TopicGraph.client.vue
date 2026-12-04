<script setup lang="ts">
import { Background, MarkerType, VueFlow, setupVueFlow } from '@xyflow/vue'
import type { Edge as FlowEdge, FitViewOptions } from '@xyflow/vue'
import type { Topic, Edge } from '../../types/domain/models'
import type { TopicGraphNode } from '../../types/topics/graph'
import { buildTopicGraph } from '../../utils/topics/graph'
import TopicNode from './graph/TopicNode.vue'

const props = defineProps<{ topics: Topic[]; connections: Edge[]; selectedId: number | null }>()
const emit = defineEmits<{ select: [id: number] }>()
const { t, n } = useI18n()
const host = ref<HTMLElement | null>(null)
const flow = setupVueFlow<TopicGraphNode, FlowEdge>()
const graph = computed(() => buildTopicGraph(props.topics, props.connections))
const nodes = computed(() => graph.value.nodes.map(node => ({ ...node, selected: Number(node.id) === props.selectedId })))
const edges = computed<FlowEdge[]>(() => {
  const labels = new Map(props.topics.map(topic => [String(topic.id), topic.label]))
  return graph.value.connections.map(edge => ({ ...edge, type: 'default', sourceHandle: edge.kind === 'parent' ? 'parent-out' : 'out', targetHandle: edge.kind === 'parent' ? 'parent-in' : 'in',
    ariaLabel: t(edge.kind === 'parent' ? 'map.graph.parentLabel' : 'map.graph.connectionLabel', { from: labels.get(edge.source), to: labels.get(edge.target) }),
    markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: edge.kind === 'parent' ? '#687089' : '#9B8EF4' },
    style: { stroke: edge.kind === 'parent' ? '#687089' : '#9B8EF4', strokeWidth: 1.5, strokeDasharray: edge.kind === 'parent' ? '6 5' : undefined }, selectable: false, deletable: false, focusable: false, reconnectable: false }))
})
const fitOptions: FitViewOptions<TopicGraphNode> = { padding: '8%', maxZoom: 1, duration: 0 }
function fit() { return flow.fitView(fitOptions) }
function reveal(id: string, keyboard = false) {
  const node = graph.value.nodes.find(node => node.id === id)
  if (!node || !host.value || !flow.viewportInitialized.value) return
  const view = flow.getViewport(), { width, height } = node.data
  const left = node.position.x * view.zoom + view.x, top = node.position.y * view.zoom + view.y
  const zoom = keyboard ? Math.max(view.zoom, 0.65) : view.zoom
  if (view.zoom >= zoom && left >= 24 && top >= 24 && left + width * view.zoom <= host.value.clientWidth - 24 && top + height * view.zoom <= host.value.clientHeight - 24) return
  void flow.setCenter(node.position.x + width / 2, node.position.y + height / 2, { zoom, duration: 0 })
}
watch(graph, async () => { await nextTick(); await fit() }, { flush: 'post' })
watch(() => props.selectedId, async id => { if (id !== null) { await nextTick(); reveal(String(id)) } })
const ariaLabels = computed(() => ({
  'node.a11yDescription.default': t('map.graph.keyboardHint'),
  'node.a11yDescription.keyboardDisabled': t('map.graph.keyboardHint'),
  'edge.a11yDescription.default': t('map.graph.connectionHint'),
  'controls.ariaLabel': t('map.graph.controls'),
}))
</script>
<template>
  <div class="grid gap-4">
    <div ref="host" class="relative h-[min(65dvh,680px)] min-h-[360px] overflow-hidden rounded-xl border border-border bg-bg" role="region" :aria-label="t('map.graphLabel')">
      <VueFlow :nodes="nodes" :edges="edges" color-mode="dark" :nodes-draggable="false" :nodes-connectable="false" :nodes-focusable="false" :edges-focusable="false" :edges-reconnectable="false" :elements-selectable="false" :delete-key-code="null" :zoom-on-scroll="false" :zoom-on-pinch="true" :prevent-scrolling="false" :min-zoom="0.1" :max-zoom="2" fit-view :fit-view-options="fitOptions" :aria-label-config="ariaLabels" :style="{ '--xy-background-color': 'var(--color-bg)' }">
        <template #node-topic="node"><TopicNode :data="node.data" :selected="selectedId === node.data.topic.id" @select="emit('select', node.data.topic.id)" @focus="reveal(node.id, true)" /></template>
        <Background :gap="24" :size="1" color="#252936" />
      </VueFlow>
      <div class="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-border bg-surface p-1 shadow-lg" role="group" :aria-label="t('map.graph.controls')">
        <button type="button" class="flex size-11 items-center justify-center rounded-md text-xl text-slate-300 hover:bg-surface-raise hover:text-white" :aria-label="t('map.graph.zoomIn')" :title="t('map.graph.zoomIn')" @click="flow.zoomIn()">+</button>
        <button type="button" class="flex size-11 items-center justify-center rounded-md text-xl text-slate-300 hover:bg-surface-raise hover:text-white" :aria-label="t('map.graph.zoomOut')" :title="t('map.graph.zoomOut')" @click="flow.zoomOut()">−</button>
        <button type="button" class="min-h-11 rounded-md px-3 text-xs text-slate-300 hover:bg-surface-raise hover:text-white" @click="fit">{{ t('map.graph.fit') }}</button>
      </div>
    </div>
    <div class="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400"><span class="inline-flex items-center gap-2"><span class="w-7 border-t-2 border-dashed border-slate-500" aria-hidden="true" />{{ t('map.graph.parentLegend') }}</span><span class="inline-flex items-center gap-2"><span class="w-7 border-t-2 border-accent" aria-hidden="true" />{{ t('map.graph.connectionLegend') }}</span></div>
    <p class="text-xs leading-5 text-slate-400">{{ t('map.graph.sizeHint') }} {{ t('map.graph.panHint') }}</p>
    <details class="rounded-lg border border-border bg-surface/40 text-sm">
      <summary class="cursor-pointer rounded-lg px-4 py-3 text-slate-300">{{ t('map.graph.list') }}</summary>
      <ul class="grid gap-1 p-2 sm:grid-cols-2">
        <li v-for="topic in topics" :key="topic.id"><button type="button" class="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left hover:bg-surface-raise" :class="selectedId === topic.id ? 'bg-accent-soft text-white' : 'text-slate-400'" :aria-pressed="selectedId === topic.id" @click="emit('select', topic.id)"><span class="min-w-0 break-words">{{ topic.label }}</span><span class="shrink-0 font-mono text-xs">{{ n(topic.sessionCount) }}</span></button></li>
      </ul>
    </details>
  </div>
</template>
