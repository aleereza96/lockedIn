import type { Topic, Edge } from '../../types/domain/models'

export function parentCandidates(topics: readonly Topic[], topicId?: number): Topic[] {
  const children = new Map<number, number[]>()
  for (const topic of topics) if (topic.parentId !== null) children.set(topic.parentId, [...(children.get(topic.parentId) ?? []), topic.id])
  const excluded = new Set<number>(), pending = topicId === undefined ? [] : [topicId]
  while (pending.length) {
    const id = pending.pop()!
    if (excluded.has(id)) continue
    excluded.add(id)
    for (const child of children.get(id) ?? []) pending.push(child)
  }
  return topics.filter(topic => !excluded.has(topic.id)).sort((a, b) => a.label.localeCompare(b.label))
}
export function connectionExists(edges: readonly Edge[], from: number, to: number): boolean {
  return edges.some(edge => edge.fromTopicId === from && edge.toTopicId === to)
}
/** Native color inputs accept RGB; retain the original stored value unless changed. */
export function pickerColor(color: string | null): string {
  const hex = color?.replace(/^#/, '') ?? '7C6FE8'
  if (/^[a-f\d]{3,4}$/i.test(hex)) return `#${hex.slice(0, 3).split('').map(value => value + value).join('')}`
  return /^(?:[a-f\d]{6}|[a-f\d]{8})$/i.test(hex) ? `#${hex.slice(0, 6)}` : '#7C6FE8'
}
