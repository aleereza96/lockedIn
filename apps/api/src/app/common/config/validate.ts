export function validateEnvironment(env: Record<string, unknown>) {
	const result = { ...env }
	for (const [key, fallback] of Object.entries({
		PORT: 3001,
		DB_PORT: 5432,
		CACHE_TTL_MS: 60000,
		ACCESS_TOKEN_EXPIRES_IN: 3600
	})) {
		const value = Number(env[key] ?? fallback)
		if (!Number.isInteger(value) || value <= 0)
			throw new Error(`${key} must be a positive integer`)
		result[key] = value
	}
	for (const key of env.LOCKEDIN_DESKTOP === '1'
		? ['DB_NAME', 'TOKEN_SECRET']
		: [
				'DB_HOST',
				'DB_USER',
				'DB_PASSWORD',
				'DB_NAME',
				'TOKEN_SECRET',
				'REDIS_URL'
			]) {
		if (typeof env[key] !== 'string' || !env[key].trim())
			throw new Error(`${key} is required`)
	}
	if (String(env.TOKEN_SECRET).length < 32)
		throw new Error('TOKEN_SECRET must contain at least 32 characters')
	if (env.LOCKEDIN_DESKTOP === '1') return result
	const redisUrl = new URL(String(env.REDIS_URL))
	if (!['redis:', 'rediss:'].includes(redisUrl.protocol))
		throw new Error('REDIS_URL must use redis:// or rediss://')
	return result
}
