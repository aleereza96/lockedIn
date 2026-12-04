const prefix = 'lockedin:draft:'
export function draftKey(userId: string, sessionId: number, kind: 'notes' | 'reflection' | 'dump'): string { return `${prefix}${userId}:${sessionId}:${kind}` }
export function readDraft(key: string): string | null {
  try { return typeof window === 'undefined' ? null : window.sessionStorage.getItem(key) } catch { return null }
}
export function writeDraft(key: string, value: string | null): boolean {
  try {
    if (typeof window === 'undefined') return false
    if (value === null) window.sessionStorage.removeItem(key); else window.sessionStorage.setItem(key, value)
    return true
  } catch { return false }
}
export function clearSessionDrafts(userId?: string) {
  if (!userId) return
  try {
    if (typeof window === 'undefined') return
    const match = `${prefix}${userId}:`
    for (const key of Object.keys(window.sessionStorage)) if (key.startsWith(match)) window.sessionStorage.removeItem(key)
  } catch { /* Storage can be unavailable; in-memory state is still reset. */ }
}
