import type { Node } from '@xyflow/vue'
import type { Topic } from '../domain/models'

/** Renderer-only data. Coordinates and library types never enter API/store models. */
export type TopicGraphData = { topic: Topic; diameter: number; width: number; height: number }
export type TopicGraphNode = Node<TopicGraphData, 'topic'>
export interface TopicGraphConnection { id: string; source: string; target: string; kind: 'connection' | 'parent' }
