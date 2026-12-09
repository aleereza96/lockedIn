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
      const radiusA = a.data.diameter / 2
      const radiusB = b.data.diameter / 2
      const dx = a.position.x + radiusA - b.position.x - radiusB
      const dy = a.position.y + radiusA - b.position.y - radiusB
      expect(Math.hypot(dx, dy), `Overlapping nodes ${a.id} and ${b.id}`).toBeGreaterThanOrEqual(radiusA + radiusB)
    }
  }
}
describe('session-based topic size', () => {
  it('sizes topics relative to the most studied topic and compresses the difference', () => {
    expect(topicDiameter(0, 0)).toBe(12)
    expect(topicDiameter(1, 25)).toBeGreaterThan(topicDiameter(0, 25))
    expect(topicDiameter(25, 100)).toBe(30)
    expect(topicDiameter(25, 100)).toBeLessThan(topicDiameter(25, 25))
    expect(topicDiameter(1_000_000, 1_000_000)).toBe(48)
    expect(topicDiameter(-1, 100)).toBe(12)
    expect(topicDiameter(Number.NaN, 100)).toBe(12)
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
    const links = [edge(1, 1, 2), edge(2, 2, 3)]
    const original = buildTopicGraph(topics, links)
    const grown = buildTopicGraph([{ ...topics[0]!, sessionCount: 100 }, ...topics.slice(1)], links, original.nodes)
    expectSeparated(grown.nodes)
    expect(grown.nodes[0]!.data.diameter).toBe(48)
    const previous = original.nodes[0]!
    const current = grown.nodes[0]!
    const radiusChange = (current.data.diameter - previous.data.diameter) / 2
    expect(Math.hypot(current.position.x - previous.position.x + radiusChange, current.position.y - previous.position.y + radiusChange)).toBeLessThan(30)
    const reduced = buildTopicGraph(topics.slice(0, 1), [edge(1, 1, 2)])
    expect(reduced.nodes).toHaveLength(1); expect(reduced.connections).toEqual([])
  })
})
