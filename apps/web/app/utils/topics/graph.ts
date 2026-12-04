import { graphlib, layout } from '@dagrejs/dagre'
import type { GraphLabel, NodeLabel, EdgeLabel } from '@dagrejs/dagre'
import type { Topic, Edge } from '../../types/domain/models'
import type { TopicGraphNode, TopicGraphConnection } from '../../types/topics/graph'

/** Sublinear growth keeps frequently studied topics prominent without swallowing the map. */
export function topicDiameter(sessionCount: number): number {
  const count = Number.isFinite(sessionCount) ? Math.max(0, sessionCount) : 0
  return Math.min(200, Math.round(80 + 12 * Math.sqrt(count)))
}

export function buildTopicGraph(topics: readonly Topic[], edges: readonly Edge[]): { nodes: TopicGraphNode[]; connections: TopicGraphConnection[] } {
  const ordered = [...topics].sort((a, b) => a.id - b.id)
  const ids = new Set(ordered.map(topic => topic.id))
  const connections: TopicGraphConnection[] = edges.filter(edge => ids.has(edge.fromTopicId) && ids.has(edge.toTopicId) && edge.fromTopicId !== edge.toTopicId)
    .sort((a, b) => a.id - b.id)
    .map(edge => ({ id: `connection-${edge.id}`, source: String(edge.fromTopicId), target: String(edge.toTopicId), kind: 'connection' }))
  for (const topic of ordered) if (topic.parentId !== null && topic.parentId !== topic.id && ids.has(topic.parentId)) {
    connections.push({ id: `parent-${topic.id}`, source: String(topic.parentId), target: String(topic.id), kind: 'parent' })
  }
  if (!ordered.length) return { nodes: [], connections: [] }
  const nodes: TopicGraphNode[] = ordered.map(topic => {
    const diameter = topicDiameter(topic.sessionCount), width = Math.max(176, diameter), height = diameter + 72
    return { id: String(topic.id), type: 'topic', position: { x: 0, y: 0 }, width, height,
      data: { topic, diameter, width, height }, draggable: false, connectable: false, deletable: false, focusable: false }
  })
  const graph = new graphlib.Graph<GraphLabel, NodeLabel, EdgeLabel>({ multigraph: true })
  graph.setGraph({ rankdir: 'LR', nodesep: 64, ranksep: 112, marginx: 0, marginy: 0 })
  graph.setDefaultEdgeLabel(() => ({}))
  for (const node of nodes) graph.setNode(node.id, { width: node.data.width, height: node.data.height })
  for (const edge of connections) graph.setEdge(edge.source, edge.target, {}, edge.id)
  layout(graph)

  // Pack disconnected groups too, so unconnected topics don't form one endless column.
  const byId = new Map(nodes.map(node => [node.id, node]))
  const groups = graphlib.alg.components(graph).sort((a, b) => Math.min(...a.map(Number)) - Math.min(...b.map(Number))).map(ids => {
    const group = ids.map(id => {
      const node = byId.get(id)!
      const point = graph.node(id)!
      node.position = { x: (point.x ?? 0) - node.data.width / 2, y: (point.y ?? 0) - node.data.height / 2 }
      return node
    })
    const x = Math.min(...group.map(node => node.position.x)), y = Math.min(...group.map(node => node.position.y))
    const width = Math.max(...group.map(node => node.position.x + node.data.width)) - x
    const height = Math.max(...group.map(node => node.position.y + node.data.height)) - y
    return { nodes: group, x, y, width, height }
  })
  const gap = 80
  const targetHeight = Math.max(...groups.map(group => group.height), Math.sqrt(groups.reduce((sum, group) => sum + (group.width + gap) * (group.height + gap), 0) / 1.6))
  let x = 0, y = 0, columnWidth = 0
  for (const group of groups) {
    if (y > 0 && y + group.height > targetHeight) { y = 0; x += columnWidth + gap; columnWidth = 0 }
    for (const node of group.nodes) node.position = { x: node.position.x - group.x + x, y: node.position.y - group.y + y }
    y += group.height + gap; columnWidth = Math.max(columnWidth, group.width)
  }
  return { nodes, connections }
}
