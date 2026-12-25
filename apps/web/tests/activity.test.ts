import { afterEach, expect, it, vi } from 'vitest'
import { effectScope, ref, watch } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { groupHistory } from '../app/utils/history/group'
import { activityDays, activityMonths, validActivity } from '../app/utils/progress/activity'
import { useActivity } from '../app/composables/progress/useActivity'
import { useAuthStore } from '../app/stores/auth.store'
import type { Session } from '../app/types/domain/models'

const zone = 'America/New_York'
const calendar = { timeZone: zone, from: '2029-12-24', through: '2030-03-11', seconds: Array<number>(78).fill(0) }
afterEach(() => vi.unstubAllGlobals())

it('keeps zero days and rejects incomplete, mismatched and invalid calendars', () => {
  expect(validActivity(calendar, zone)).toBe(true)
  expect(validActivity(calendar, 'UTC')).toBe(false)
  expect(validActivity({ ...calendar, seconds: calendar.seconds.slice(1) }, zone)).toBe(false)
  expect(validActivity({ ...calendar, through: '2030-03-12' }, zone)).toBe(false)
  expect(validActivity({ ...calendar, seconds: calendar.seconds.map(() => -1) }, zone)).toBe(false)
  const days = activityDays(calendar)
  expect(days.at(-1)?.date.toISOString().slice(0, 10)).toBe(calendar.through)
  expect(days).toHaveLength(78)
  expect(days[0]?.level).toBe(0)
})

it('places durations in the displayed minute bands', () => {
  expect(activityDays({ ...calendar, seconds: [0, 1, 899, 900, 1800, 3600] }).map(day => day.level)).toEqual([0, 1, 1, 2, 3, 4])
})

it('groups adjacent history entries by local start day without sorting them', () => {
  const items = ['2030-01-02T14:00', '2030-01-02T00:00', '2030-01-01T23:59'].map((startedAt, id) => ({ id, startedAt } as Session))
  expect(groupHistory(items, 'en').map(group => group.sessions.map(s => s.id))).toEqual([[0, 1], [2]])
  expect(groupHistory([], 'en')).toEqual([])
})

it('isolates failures, retries and discards results after an account change', async () => {
  setActivePinia(createPinia())
  const account = useAuthStore()
  const activity = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(calendar)
    .mockImplementationOnce(async () => { account.reset(); return calendar })
  vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { activity } } }))
  for (const [key, value] of Object.entries({ ref, watch, onMounted: vi.fn(), onScopeDispose: vi.fn() })) vi.stubGlobal(key, value)
  const scope = effectScope()
  const state = scope.run(useActivity)!
  await state.load()
  expect(state.failed.value).toBe(true)
  await state.load()
  expect(state.data.value).toEqual(calendar)
  await state.load()
  expect(state.data.value).toBeNull()
  expect(state.failed.value).toBe(false)
  scope.stop()
})

it.each([
  ['2026-09-28', '2026-12-19', [['2026-09', 1], ['2026-10', 2], ['2026-11', 6], ['2026-12', 11]]],
  ['2026-11-30', '2027-02-15', [['2026-11', 1], ['2026-12', 2], ['2027-01', 6], ['2027-02', 10]]],
  ['2026-01-12', '2026-04-01', [['2026-01', 1], ['2026-02', 4], ['2026-03', 8], ['2026-04', 12]]],
  ['2026-01-12', '2026-03-31', [['2026-01', 1], ['2026-02', 4], ['2026-03', 8]]],
] as const)('labels each represented month from %s through %s', (from, through, expected) => {
  const length = (Date.parse(through) - Date.parse(from)) / 86400000 + 1
  const days = activityDays({ from, through, timeZone: zone, seconds: Array<number>(length).fill(0) })
  expect(activityMonths(days).map(({ key, column }) => [key, column])).toEqual(expected)
})

it('renders no month captions for an empty calendar', () => {
  expect(activityMonths([])).toEqual([])
})

it('marks unfinished work independently of the daily focus scale', () => {
  const unfinished = calendar.seconds.map((_, i) => i < 2 ? 1 : 0)
  const data = { ...calendar, unfinished }
  expect(validActivity(data, zone)).toBe(true)
  expect(validActivity({ ...data, unfinished: [-1] }, zone)).toBe(false)
  expect(activityDays(data)[0]).toMatchObject({ level: 0, unfinished: true })
  expect(activityDays(data)[2]?.unfinished).toBe(false)
})
