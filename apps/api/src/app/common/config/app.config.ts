import { registerAs } from '@nestjs/config'
export default registerAs('app', () => ({
	port: Number(process.env.PORT ?? 3001),
	env: process.env.NODE_ENV ?? 'development',
	apiPrefix: process.env.API_PREFIX ?? 'api',
	allowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://localhost:3000')
		.split(',')
		.map((value) => value.trim())
		.filter(Boolean),
	version: process.env.APP_VERSION ?? '0.1.0'
}))
