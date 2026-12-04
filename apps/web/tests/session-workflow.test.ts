import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { ref, computed, watch } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { entityId, manualTarget, musicEmbed } from '../app/utils/sessions/session'
import { draftKey, readDraft, writeDraft, clearSessionDrafts } from '../app/utils/sessions/drafts'
import { useSessionStart } from '../app/composables/sessions/useSessionStart'
import { useAuthStore } from '../app/stores/auth.store'
import type { Topic } from '../app/types/domain/models'

describe('session entry and local recovery', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('ref', ref); vi.stubGlobal('computed', computed); vi.stubGlobal('watch', watch)
    vi.stubGlobal('useI18n', () => ({ t: (key: string) => key }))
  })
  afterEach(() => vi.unstubAllGlobals())
  it('rejects invalid route IDs and targets before issuing a request', () => {
    for (const value of ['0', '-1', '1e3', '1.5', '2147483648', ['1']]) expect(entityId(value)).toBeNull()
    expect(entityId('42')).toBe(42)
    for (const value of ['', '0', '-1', '1.5', '1441']) expect(manualTarget(value)).toBeNull()
    expect(manualTarget('1440')).toBe(86400)
  })
  it('allows supported music sources without accepting lookalike hosts or scripts', () => {
    expect(musicEmbed('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(musicEmbed('https://soundcloud.com/artist/track')).toContain('auto_play=false')
    for (const url of ['javascript:alert(1)', 'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ', 'https://youtube.com@evil.test/watch?v=dQw4w9WgXcQ', 'http://youtu.be/dQw4w9WgXcQ']) expect(musicEmbed(url)).toBeNull()
  })
  it('clears only the signed-out account drafts', () => {
    const storage: Record<string, unknown> = {}
    Object.defineProperties(storage, {
      getItem: { value: (key: string) => storage[key] ?? null },
      setItem: { value: (key: string, value: string) => { storage[key] = value } },
      removeItem: { value: (key: string) => { delete storage[key] } },
    })
    vi.stubGlobal('window', { sessionStorage: storage })
    const first = draftKey('alice', 1, 'notes'), second = draftKey('bob', 1, 'notes')
    writeDraft(first, 'private'); writeDraft(second, 'other')
    clearSessionDrafts('alice')
    expect(readDraft(first)).toBeNull(); expect(readDraft(second)).toBe('other')
  })
  it('discovers a committed session after a lost start response without repeating POST', async () => {
    const active = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 7, status: 'active' })
    const start = vi.fn().mockRejectedValue({ statusCode: 503 })
    const push = vi.fn()
    vi.stubGlobal('useRouter', () => ({ push }))
    vi.stubGlobal('useNuxtApp', () => ({ $repositories: { sessions: { active, start }, progression: { suggestion: async () => ({ currentTargetSecs: 1500 }) } } }))
    useAuthStore().user = { id: 'alice', plan: { defaultSessionSecs: 1500 } } as NonNullable<ReturnType<typeof useAuthStore>['user']>
    const flow = useSessionStart()
    await flow.open({ id: 9, label: 'Study' } as Topic)
    await flow.start()
    expect(start).toHaveBeenCalledTimes(1)
    expect(start).toHaveBeenCalledWith({ topicId: 9, targetSecs: 1500 })
    expect(push).toHaveBeenCalledWith('/sessions/7')
  })
})
