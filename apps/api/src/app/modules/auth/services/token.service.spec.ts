import { createCache } from 'cache-manager'
import { JwtService } from '@nestjs/jwt'
import { TokenService } from './token.service'
describe('Token revocation cache', () => {
	const jwt = new JwtService({
		secret: 'test-secret',
		signOptions: { expiresIn: 3600 }
	})
	it('revokes tokens independently and uses the remaining lifetime in milliseconds', async () => {
		const cache = createCache()
		const service = new TokenService(jwt, cache)
		const first = jwt.sign({ id: '1', username: 'learner', jti: 'first' })
		const second = jwt.sign({ id: '1', username: 'learner', jti: 'second' })
		const set = jest.spyOn(cache.stores[0], 'set')
		expect(await service.isBlacklisted(first, 'learner')).toBe(false)
		await service.saveTokenOnBlacklist(first, 'learner')
		await service.saveTokenOnBlacklist(second, 'learner')
		expect(await service.isBlacklisted(first, 'learner')).toBe(true)
		expect(await service.isBlacklisted(second, 'learner')).toBe(true)
		const [key, value, ttl] = set.mock.calls[0]
		expect(key).not.toContain(first)
		expect(value).toBe(true)
		expect(ttl).toBeGreaterThan(3590000)
		expect(ttl).toBeLessThanOrEqual(3600000)
		await cache.disconnect()
	})
	it('propagates store failures rather than accepting a revoked token', async () => {
		const cache = createCache()
		jest
			.spyOn(cache.stores[0], 'get')
			.mockRejectedValue(new Error('Redis unavailable'))
		await expect(
			new TokenService(jwt, cache).isBlacklisted('token', 'learner')
		).rejects.toThrow('Redis unavailable')
		await cache.disconnect()
	})
	it('rejects invalid and expired tokens', async () => {
		const cache = createCache()
		const service = new TokenService(jwt, cache)
		await expect(
			service.saveTokenOnBlacklist('invalid', 'learner')
		).rejects.toThrow('Access Denied')
		const expired = jwt.sign(
			{ id: '1', username: 'learner' },
			{ expiresIn: -1 }
		)
		await expect(
			service.saveTokenOnBlacklist(expired, 'learner')
		).rejects.toThrow('Access Denied')
		await cache.disconnect()
	})
})
