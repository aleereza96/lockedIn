import { registerAs } from '@nestjs/config'
export default registerAs('auth', () => ({
	accessTokenExpiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN ?? 3600),
	tokenSecret: process.env.TOKEN_SECRET
}))
