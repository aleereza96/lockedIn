import { describe, expect, it, vi } from 'vitest'
import { createFeaturesRepository } from '../app/repositories/features.repository'

describe('optional Progress preview', () => {
  const signal = new AbortController().signal
  it.each([false, undefined, 'true'])('requires explicit eligibility (%s)', async value => {
    const request = vi.fn().mockResolvedValue({ 'progress.reflection-count': value })
    expect(await createFeaturesRepository({ request }).reflectionCount(signal)).toBeNull()
    expect(request).toHaveBeenCalledTimes(1)
  })
  it('renders a real zero and tolerates revocation or unavailable configuration', async () => {
    const flags = { 'progress.reflection-count': true }
    const request = vi.fn().mockResolvedValueOnce(flags).mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce(flags).mockRejectedValueOnce(new Error('revoked')).mockRejectedValueOnce(new Error('offline'))
    const features = createFeaturesRepository({ request })
    expect(await features.reflectionCount(signal)).toBe(0)
    expect(await features.reflectionCount(signal)).toBeNull()
    expect(await features.reflectionCount(signal)).toBeNull()
  })
})
