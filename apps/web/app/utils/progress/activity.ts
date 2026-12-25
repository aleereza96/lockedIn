import type { ActivityDto } from '../../types/api/contracts'
import { isRecord } from '../api/errors'

const dayMs = 86400000
export function validActivity(value: unknown, zone: string): value is ActivityDto {
  if (!isRecord(value) || value.timeZone !== zone || typeof value.from !== 'string' || typeof value.through !== 'string') return false
  const start = new Date(value.from + 'T00:00:00Z')
  if (start.getUTCDay() !== 1 || start.toISOString().slice(0, 10) !== value.from) return false
  const seconds = value.seconds
  const counts = value.unfinished
  return Array.isArray(seconds)
    && (counts === undefined || (Array.isArray(counts) && counts.length === seconds.length && counts.every(n => Number.isSafeInteger(n) && n >= 0))) && seconds.length >= 78 && seconds.length <= 84
    && new Date(start.getTime() + (seconds.length - 1) * dayMs).toISOString().slice(0, 10) === value.through
    && seconds.every(n => Number.isSafeInteger(n) && n >= 0)
}

// These are civil dates already grouped in the user's zone. Keep them in UTC
// for formatting so a second offset or DST transition cannot shift a cell.
export function activityDays(data: ActivityDto) {
  const start = Date.parse(data.from)
  return data.seconds.map((seconds, index) => ({
    date: new Date(start + index * dayMs),
    seconds,
    unfinished: Boolean(data.unfinished?.[index]),
    level: seconds === 0 ? 0 : seconds < 900 ? 1 : seconds < 1800 ? 2 : seconds < 3600 ? 3 : 4,
  }))
}

// Use the first visible Monday of each month. Also check the final day
// in case a new month began after the last Monday in the range.
export function activityMonths(days: readonly { date: Date }[]) {
  const captions: { key: string; date: Date; column: number }[] = []
  days.forEach(({ date }, index) => {
    if (index % 7 !== 0 && index !== days.length - 1) return
    const key = date.toISOString().slice(0, 7)
    if (captions.at(-1)?.key !== key) {
      captions.push({ key, date, column: Math.floor(index / 7) + 1 })
    }
  })
  return captions
}
