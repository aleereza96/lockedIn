import { validateEnvironment } from './validate'
const valid = {
	DB_HOST: 'localhost',
	DB_USER: 'test',
	DB_PASSWORD: 'test',
	DB_NAME: 'test',
	TOKEN_SECRET: 'x'.repeat(32),
	REDIS_URL: 'redis://localhost:6379'
}
describe('Environment validation', () => {
	it('normalizes duration units and supplies defaults', () => {
		expect(validateEnvironment(valid)).toMatchObject({
			PORT: 3001,
			CACHE_TTL_MS: 60000,
			ACCESS_TOKEN_EXPIRES_IN: 3600
		})
	})
	it.each([
		{ PORT: 'abc' },
		{ CACHE_TTL_MS: '-1' },
		{ TOKEN_SECRET: 'short' },
		{ DB_NAME: '' },
		{ REDIS_URL: 'https://localhost' }
	])('rejects invalid configuration %j', (override) => {
		expect(() => validateEnvironment({ ...valid, ...override })).toThrow()
	})
})
