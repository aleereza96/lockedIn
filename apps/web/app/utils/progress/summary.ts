import type { Topic } from '../../types/domain/models'
export function summarizeProgress(topics: Topic[]) {
  const sessions = topics.reduce((sum, topic) => sum + topic.sessionCount, 0)
  const focusSecs = topics.reduce((sum, topic) => sum + topic.totalFocusSecs, 0)
  return { sessions, focusSecs, averageSecs: sessions ? Math.round(focusSecs / sessions) : 0, studiedTopics: topics.filter(topic => topic.sessionCount > 0).length }
}
