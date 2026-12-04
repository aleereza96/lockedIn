import { describe, expect, it } from 'vitest'
import { buildTopicGraph, topicDiameter } from '../app/utils/topics/graph'
import type { Topic, Edge } from '../app/types/domain/models'
const topic = (id: number, sessionCount = 0): Topic => ({ id, label: `Topic ${id}`, sessionCount, color: null, parentId: null, totalFocusSecs: 0, lastStudiedAt: null, latestReflectionSnippet: null, createdAt: '2026-12-04T00:00:00Z' })
const edge = (id: number, from: number, to: number): Edge => ({ id, fromTopicId: from, toTopicId: to, createdAt: '2026-12-04T00:00:00Z', updatedAt: '2026-12-04T00:00:00Z' })
function expectSeparated(nodes: ReturnType<typeof buildTopicGraph>['nodes']) {
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!
    expect(Number.isFinite(a.position.x) && Number.isFinite(a.position.y)).toBe(true)
    for (const b of nodes.slice(i + 1)) {
      const overlap = a.position.x < b.position.x + b.data.width && a.position.x + a.data.width > b.position.x && a.position.y < b.position.y + b.data.height && a.position.y + a.data.height > b.position.y
      expect(overlap, `Overlapping nodes ${a.id} and ${b.id}`).toBe(false)
    }
  }
}
describe('session-based topic size', () => {
  it('grows sublinearly and caps frequently studied topics', () => {
    expect(topicDiameter(0)).toBe(80)
    expect(topicDiameter(1)).toBeGreaterThan(topicDiameter(0))
    expect(topicDiameter(25)).toBeGreaterThan(topicDiameter(4))
    expect(topicDiameter(1_000_000)).toBe(200)
    expect(topicDiameter(-1)).toBe(80); expect(topicDiameter(Number.NaN)).toBe(80)
  })
  it('uses session count rather than selection or total focus duration', () => {
    const a = topic(1, 4), b = { ...topic(2, 4), totalFocusSecs: 100000 }
    const graph = buildTopicGraph([a, b], [])
    expect(graph.nodes[0]?.data.diameter).toBe(graph.nodes[1]?.data.diameter)
    expect(graph.nodes[0]?.data.diameter).toBeGreaterThan(buildTopicGraph([topic(1)], []).nodes[0]!.data.diameter)
  })
})
describe('automatic graph layout', () => {
  it('handles an empty map and drops dangling/self connections', () => {
    expect(buildTopicGraph([], [])).toEqual({ nodes: [], connections: [] })
    expect(buildTopicGraph([topic(1)], [edge(1, 1, 2), edge(2, 1, 1)]).connections).toEqual([])
  })
  it('respects variable node bounds and packs isolated topics without overlap', () => {
    const topics = Array.from({ length: 24 }, (_, i) => topic(i + 1, i * i))
    const links = [edge(1, 1, 2), edge(2, 1, 3), edge(3, 3, 4), edge(4, 5, 6), edge(5, 6, 7)]
    const graph = buildTopicGraph(topics, links)
    expectSeparated(graph.nodes)
    expect(graph.nodes.length).toBe(24)
    expect(graph.nodes.find(node => node.id === '2')!.position.x).toBeGreaterThan(graph.nodes.find(node => node.id === '1')!.position.x)
  })
  it('accepts directed cycles and preserves edge direction', () => {
    const graph = buildTopicGraph([topic(1), topic(2, 25), topic(3, 80)], [edge(1, 1, 2), edge(2, 2, 3), edge(3, 3, 1)])
    expectSeparated(graph.nodes)
    expect(graph.connections[2]).toMatchObject({ source: '3', target: '1' })
  })
  it('is deterministic regardless of API ordering and does not mutate domain data', () => {
    const topics = [topic(3, 9), topic(1, 1), topic(2)], links = [edge(2, 2, 3), edge(1, 1, 2)]
    const before = structuredClone(topics)
    expect(buildTopicGraph(topics, links)).toEqual(buildTopicGraph([...topics].reverse(), [...links].reverse()))
    expect(topics).toEqual(before); expect(topics.every(value => !('position' in value))).toBe(true)
  })
  it('reflows safely after session counts change or topics are removed', () => {
    const topics = [topic(1), topic(2), topic(3)]
    const grown = buildTopicGraph([{ ...topics[0]!, sessionCount: 100 }, ...topics.slice(1)], [edge(1, 1, 2), edge(2, 2, 3)])
    expectSeparated(grown.nodes); expect(grown.nodes[0]!.data.diameter).toBe(200)
    const reduced = buildTopicGraph(topics.slice(0, 1), [edge(1, 1, 2)])
    expect(reduced.nodes).toHaveLength(1); expect(reduced.connections).toEqual([])
  })
})
