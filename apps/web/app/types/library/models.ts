export type Kind = 'note' | 'braindump' | 'reflection'
export interface Source { id?: string; url: string; title?: string | null }
export interface Entry {
  id: string; kind: Kind; topicId: number | null; topic: string | null; sessionId: number | null
  duration: number | null; created: string; title: string | null; bookmarked: boolean
}
export type Result = Entry & { heading: string; excerpt: string }
export type Detail = Entry & { body: string; revision: string; sources: Source[] }
export interface Draft { title: string; body: string; topicId: number | null; sources: Source[]; revision?: string }
export interface Results { items: Result[]; topics: { id: number; label: string }[]; total: number; pages: number }
