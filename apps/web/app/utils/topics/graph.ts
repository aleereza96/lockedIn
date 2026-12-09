import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force'
import type { Topic, Edge } from '../../types/domain/models'
import type { TopicGraphNode, TopicGraphConnection } from '../../types/topics/graph'

const minDiameter = 12
const maxDiameter = 48

function validCount(count: number): number {
  return Number.isFinite(count) ? Math.max(0, count) : 0
}

export function topicDiameter(sessionCount: number, maxSessionCount: number): number {
  const count = validCount(sessionCount)
  const max = Math.max(count, validCount(maxSessionCount))
  const fraction = max > 0 ? Math.sqrt(count / max) : 0
  return minDiameter + (maxDiameter - minDiameter) * fraction
}

interface LayoutNode extends SimulationNodeDatum {
  id: string
  diameter: number
}

interface LayoutLink extends SimulationLinkDatum<LayoutNode> {
  kind: TopicGraphConnection['kind']
}

export function buildTopicGraph(
  topics: readonly Topic[],
  edges: readonly Edge[],
  previousNodes: readonly TopicGraphNode[] = [],
): { nodes: TopicGraphNode[]; connections: TopicGraphConnection[] } {
  const ordered = [...topics].sort((a, b) => a.id - b.id)
  const ids = new Set(ordered.map(topic => topic.id))
  const connections: TopicGraphConnection[] = edges.filter(edge => ids.has(edge.fromTopicId) && ids.has(edge.toTopicId) && edge.fromTopicId !== edge.toTopicId)
    .sort((a, b) => a.id - b.id)
    .map(edge => ({ id: `connection-${edge.id}`, source: String(edge.fromTopicId), target: String(edge.toTopicId), kind: 'connection' }))
  for (const topic of ordered) {
    if (topic.parentId !== null && topic.parentId !== topic.id && ids.has(topic.parentId)) {
      connections.push({ id: `parent-${topic.id}`, source: String(topic.parentId), target: String(topic.id), kind: 'parent' })
    }
  }
  if (ordered.length === 0) return { nodes: [], connections }

  const maxSessionCount = ordered.reduce((max, topic) => Math.max(max, validCount(topic.sessionCount)), 0)
  const previous = new Map(previousNodes.map(node => [node.id, node]))
  const layoutNodes = ordered.map((topic): LayoutNode => {
    const id = String(topic.id)
    const prior = previous.get(id)
    return {
      id,
      diameter: topicDiameter(topic.sessionCount, maxSessionCount),
      x: prior && prior.position.x + prior.data.width / 2,
      y: prior && prior.position.y + prior.data.height / 2,
    }
  })
  // d3-force updates source and target in place. Keep view edges as domain IDs.
  const links: LayoutLink[] = connections.map(({ source, target, kind }) => ({ source, target, kind }))
  const collision = forceCollide<LayoutNode>(node => node.diameter / 2 + 10).iterations(3)
  forceSimulation(layoutNodes)
    .stop()
    .force('link', forceLink<LayoutNode, LayoutLink>(links)
      .id(node => node.id)
      .distance(link => link.kind === 'parent' ? 84 : 112))
    .force('charge', forceManyBody<LayoutNode>().strength(-170).distanceMax(320))
    .force('x', forceX<LayoutNode>().strength(0.035))
    .force('y', forceY<LayoutNode>().strength(0.035))
    .force('collision', collision)
    .alpha(previous.size > 0 ? 0.25 : 1)
    .tick(previous.size > 0 ? 70 : 150)

  const nodes: TopicGraphNode[] = layoutNodes.map(({ id, x = 0, y = 0, diameter }, index) => ({
    id,
    type: 'topic',
    position: { x: x - diameter / 2, y: y - diameter / 2 },
    width: diameter,
    height: diameter,
    data: { topic: ordered[index]!, diameter, width: diameter, height: diameter },
    draggable: false,
    connectable: false,
    deletable: false,
    focusable: false,
  }))
  return { nodes, connections }
}
