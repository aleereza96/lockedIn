import type { Session } from '../../types/domain/models'

export function groupHistory(items: Session[], locale: string) {
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'full' })
  const groups: { date: string; sessions: Session[] }[] = []
  for (const session of items) {
    const date = format.format(new Date(session.startedAt))
    const last = groups.at(-1)
    if (last?.date === date) last.sessions.push(session)
    else groups.push({ date, sessions: [session] })
  }
  return groups
}
