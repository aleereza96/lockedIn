import { enabled, register, registry } from './registry'
describe('feature registry', () => {
	const flag = registry[0]
	it('rejects duplicates and malformed entries', () => {
		expect(() => register([flag, flag])).toThrow(/Duplicate/)
		expect(() => register([{ ...flag, description: ' ' }])).toThrow(/Invalid/)
	})
	it('fails closed for unknown keys, missing settings and invalid modes', () => {
		expect(enabled('unregistered', 'everyone', true)).toBe(false)
		expect(enabled(flag.key, undefined, true)).toBe(false)
		expect(enabled(flag.key, 'unknown', true)).toBe(false)
	})
	it('gives off precedence over membership', () => {
		expect(enabled(flag.key, 'off', true)).toBe(false)
		expect(enabled(flag.key, 'testers', true)).toBe(true)
		expect(enabled(flag.key, 'testers', false)).toBe(false)
		expect(enabled(flag.key, 'everyone', false)).toBe(true)
	})
})
