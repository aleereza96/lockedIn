<script setup lang="ts">
import { VueFlow, setupVueFlow } from '@xyflow/vue'
import type { Edge as FlowEdge, FitViewOptions, NodeDragEvent, XYPosition } from '@xyflow/vue'
import { forceSimulation, forceX, forceY } from 'd3-force'
import type { Topic, Edge } from '../../types/domain/models'
import type { TopicGraphNode } from '../../types/topics/graph'
import { buildTopicGraph } from '../../utils/topics/graph'
import TopicNode from './graph/TopicNode.vue'

const props = defineProps<{ topics: Topic[]; connections: Edge[]; selectedId: number | null }>()
const emit = defineEmits<{ select: [id: number] }>()
const { t, n } = useI18n()
const host = ref<HTMLElement | null>(null)
const panel = ref<'help' | 'list' | null>(null)
async function pick(id: number) {
  panel.value = null
  await nextTick()
  emit('select', id)
}
const flow = setupVueFlow<TopicGraphNode, FlowEdge>()
const graph = shallowRef(buildTopicGraph(props.topics, props.connections))
const nodes = ref<TopicGraphNode[]>(graph.value.nodes)

interface Neighbor {
  id: string
  origin: XYPosition
  distance: number
  x: number
  y: number
}

let drag: { id: string; move: (position: XYPosition) => void } | undefined
let stopMotion: (() => void) | undefined

function startDrag({ node }: NodeDragEvent<TopicGraphNode>) {
  stopMotion?.()
  const adjacency = new Map<string, string[]>()
  for (const { source, target } of graph.value.connections) {
    const outgoing = adjacency.get(source) ?? []
    outgoing.push(target)
    adjacency.set(source, outgoing)
    const incoming = adjacency.get(target) ?? []
    incoming.push(source)
    adjacency.set(target, incoming)
  }

  // Visit each topic once, using its shortest path from the grabbed topic.
  const distances = new Map([[node.id, 0]])
  const queue = [node.id]
  for (const id of queue) {
    const nextDistance = distances.get(id)! + 1
    for (const neighbor of adjacency.get(id) ?? []) {
      if (distances.has(neighbor)) continue
      distances.set(neighbor, nextDistance)
      queue.push(neighbor)
    }
  }
  distances.delete(node.id)

  const neighbors: Neighbor[] = nodes.value.flatMap(({ id, position }) => {
    const distance = distances.get(id)
    return distance === undefined ? [] : [{ id, distance, origin: { ...position }, ...position }]
  })
  const origin = { ...node.position }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pullX = forceX<Neighbor>().strength(neighbor => 0.16 / Math.sqrt(neighbor.distance))
  const pullY = forceY<Neighbor>().strength(neighbor => 0.16 / Math.sqrt(neighbor.distance))
  const simulation = forceSimulation(neighbors).stop()
    .force('x', pullX)
    .force('y', pullY)
    .alphaDecay(0.1)
    .alphaMin(0.01)
    .on('tick', () => {
      const positions = new Map(neighbors.map(({ id, x, y }) => [id, { x, y }]))
      nodes.value = nodes.value.map(item => {
        const position = positions.get(item.id)
        return position ? { ...item, position } : item
      })
    })
  stopMotion = () => { simulation.stop() }
  drag = {
    id: node.id,
    move(position) {
      if (reducedMotion || neighbors.length === 0) return
      const dx = position.x - origin.x
      const dy = position.y - origin.y
      pullX.x(neighbor => neighbor.origin.x + dx * 0.55 ** neighbor.distance)
      pullY.y(neighbor => neighbor.origin.y + dy * 0.55 ** neighbor.distance)
      simulation.alpha(0.75).restart()
    },
  }
}

function moveDrag({ node }: NodeDragEvent<TopicGraphNode>) {
  if (drag?.id === node.id) drag.move(node.position)
}

function endDrag(event: NodeDragEvent<TopicGraphNode>) {
  moveDrag(event)
  drag = undefined
}

watch([() => props.topics, () => props.connections], () => {
  stopMotion?.()
  drag = undefined
  graph.value = buildTopicGraph(props.topics, props.connections, nodes.value)
  nodes.value = graph.value.nodes
})
onScopeDispose(() => stopMotion?.())
const showLabels = computed(() => flow.getViewport().zoom >= 1.25)
const edges = computed<FlowEdge[]>(() => {
  const labels = new Map(props.topics.map(topic => [String(topic.id), topic.label]))
  return graph.value.connections.map(edge => {
    const isParent = edge.kind === 'parent'
    const isConnected = props.selectedId === Number(edge.source) || props.selectedId === Number(edge.target)
    return {
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'straight',
      sourceHandle: 'out',
      targetHandle: 'in',
      ariaLabel: t(isParent ? 'map.graph.parentLabel' : 'map.graph.connectionLabel', {
        from: labels.get(edge.source),
        to: labels.get(edge.target),
      }),
      style: {
        stroke: isConnected ? 'var(--color-accent)' : 'var(--color-dim)',
        strokeWidth: isConnected ? 1.5 : 1,
        strokeDasharray: isParent ? '3 5' : undefined,
        opacity: isConnected ? 0.95 : 0.62,
      },
      interactionWidth: 0,
      selectable: false,
      deletable: false,
      focusable: false,
      reconnectable: false,
    }
  })
})
const fitOptions: FitViewOptions<TopicGraphNode> = { padding: '8%', maxZoom: 1, duration: 0 }
function fit() { return flow.fitView(fitOptions) }
function reveal(id: string, keyboard = false) {
  const node = nodes.value.find(node => node.id === id)
  if (!node || !host.value || !flow.viewportInitialized.value) return
  const view = flow.getViewport(), { width, height } = node.data
  const left = node.position.x * view.zoom + view.x, top = node.position.y * view.zoom + view.y
  const zoom = keyboard ? Math.max(view.zoom, 0.65) : view.zoom
  if (view.zoom >= zoom && left >= 24 && top >= 24 && left + width * view.zoom <= host.value.clientWidth - 24 && top + height * view.zoom <= host.value.clientHeight - 24) return
  void flow.setCenter(node.position.x + width / 2, node.position.y + height / 2, { zoom, duration: 0 })
}
watch(
  [() => props.selectedId, flow.viewportInitialized],
  ([id, initialized]) => { if (id !== null && initialized) reveal(String(id)) },
  { flush: 'post' },
)
// The host excludes the toolbar and the visible sheet or side panel.
// Let Vue Flow measure the new bounds before revealing the selected node.
onMounted(() => {
  let frame = 0
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (props.selectedId !== null) reveal(String(props.selectedId))
    })
  })
  if (host.value) observer.observe(host.value)
  onScopeDispose(() => { observer.disconnect(); cancelAnimationFrame(frame) })
})
const ariaLabels = computed(() => ({
  'node.a11yDescription.default': t('map.graph.keyboardHint'),
  'node.a11yDescription.keyboardDisabled': t('map.graph.keyboardHint'),
  'edge.a11yDescription.default': t('map.graph.connectionHint'),
  'controls.ariaLabel': t('map.graph.controls'),
}))
</script>
<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div class="flex shrink-0 items-center justify-between gap-2 px-3 text-xs text-muted">
      <button class="min-h-11 rounded px-1 hover:text-white" @click="panel = 'list'">{{ t('map.graph.list') }}</button>
      <button class="min-h-11 rounded px-1 hover:text-white" @click="panel = 'help'">{{ t('map.help') }}</button>
    </div>
    <div ref="host" class="topic-map relative min-h-0 flex-1 overflow-hidden" role="region" :aria-label="t('map.graphLabel')">
      <VueFlow v-model:nodes="nodes" :edges="edges" color-mode="dark" :select-nodes-on-drag="false" :nodes-connectable="false" :nodes-focusable="false" :edges-focusable="false" :elevate-edges-on-select="false" :edges-reconnectable="false" :elements-selectable="false" :delete-key-code="null" :zoom-on-scroll="false" :zoom-on-pinch="true" :prevent-scrolling="false" :min-zoom="0.1" :max-zoom="2" fit-view :fit-view-options="fitOptions" :aria-label-config="ariaLabels" :style="{ '--xy-background-color': 'transparent' }" @node-drag-start="startDrag" @node-drag="moveDrag" @node-drag-stop="endDrag">
        <template #node-topic="node"><TopicNode :data="node.data" :selected="selectedId === node.data.topic.id" :show-label="showLabels" @select="emit('select', node.data.topic.id)" @focus="reveal(node.id, true)" /></template>
      </VueFlow>
    </div>
    <p v-if="selectedId === null" class="px-3 text-center text-xs text-muted">{{ t('map.selectHint') }}</p>
    <div class="flex shrink-0 p-3">
      <div class="flex items-center gap-1 rounded-lg border border-border bg-surface/90 p-1" role="group" :aria-label="t('map.graph.controls')">
        <button type="button" class="flex size-11 items-center justify-center rounded-md text-xl text-slate-300 hover:bg-surface-raise hover:text-white" :aria-label="t('map.graph.zoomIn')" :title="t('map.graph.zoomIn')" @click="flow.zoomIn()">+</button>
        <button type="button" class="flex size-11 items-center justify-center rounded-md text-xl text-slate-300 hover:bg-surface-raise hover:text-white" :aria-label="t('map.graph.zoomOut')" :title="t('map.graph.zoomOut')" @click="flow.zoomOut()">−</button>
        <button type="button" class="min-h-11 rounded-md px-3 text-xs text-slate-300 hover:bg-surface-raise hover:text-white" @click="fit">{{ t('map.graph.fit') }}</button>
      </div>
    </div>
    <UiDialog v-if="panel === 'help'" :title="t('map.help')" @cancel="panel = null">
      <div class="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400"><span class="inline-flex items-center gap-2"><span class="w-7 border-t-2 border-dashed border-dim" aria-hidden="true" />{{ t('map.graph.parentLegend') }}</span><span class="inline-flex items-center gap-2"><span class="w-7 border-t-2 border-dim" aria-hidden="true" />{{ t('map.graph.connectionLegend') }}</span></div>
      <p class="text-xs leading-5 text-slate-400">{{ t('map.graph.sizeHint') }} {{ t('map.graph.panHint') }}</p>
      <p class="mt-2 text-xs text-muted">{{ t('map.graph.keyboardHint') }}</p>
    </UiDialog>
    <UiDialog v-if="panel === 'list'" :title="t('map.graph.list')" @cancel="panel = null">
      <ul class="grid grid-cols-1 gap-1 p-2 sm:grid-cols-2">
        <li v-for="topic in topics" :key="topic.id" class="min-w-0"><button type="button" class="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left hover:bg-surface-raise" :class="selectedId === topic.id ? 'bg-accent-soft text-white' : 'text-slate-400'" :aria-pressed="selectedId === topic.id" @click="pick(topic.id)"><span class="min-w-0 [overflow-wrap:anywhere]">{{ topic.label }}</span><span class="shrink-0 font-mono text-xs">{{ n(topic.sessionCount) }}</span></button></li>
      </ul>
    </UiDialog>
  </div>
</template>

<style scoped>
.topic-map :deep(.vue-flow__node-topic:hover),
.topic-map :deep(.vue-flow__node-topic:focus-within) {
  z-index: 1001 !important;
}
</style>
