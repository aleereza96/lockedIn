import {
	CanActivate,
	ExecutionContext,
	HttpException,
	HttpStatus,
	Injectable
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { DataSource } from 'typeorm'
import { createHmac } from 'node:crypto'
@Injectable()
export class AuthThrottleGuard implements CanActivate {
	constructor(
		private readonly source: DataSource,
		private readonly config: ConfigService
	) {}
	async canActivate(context: ExecutionContext) {
		const request = context.switchToHttp().getRequest<{
			ip?: string
			socket?: { remoteAddress?: string }
			body?: Record<string, unknown>
		}>()
		const action = context.getHandler().name
		const identity = request.body?.username ?? request.body?.email
		const keys: [string, number][] = [
			[
				`${action}:ip:${request.ip ?? request.socket?.remoteAddress ?? 'unknown'}`,
				action === 'login' ? 600 : 60
			]
		]
		if (typeof identity === 'string')
			keys.push([
				`${action}:account:${identity.trim().toLowerCase().slice(0, 254)}`,
				['login', 'register'].includes(action) ? 10 : 3
			])
		for (const [value, max] of keys) {
			const key = createHmac(
				'sha256',
				this.config.getOrThrow<string>('auth.tokenSecret')
			)
				.update(value)
				.digest('hex')
			const sqlite = this.source.options.type === 'better-sqlite3'
			const rows: { attempts: number }[] = await this.source.query(
				sqlite
					? `INSERT INTO auth_rate_limits(key, attempts, expires_at)
					VALUES (?, 1, datetime('now', '+15 minutes'))
					ON CONFLICT (key) DO UPDATE SET
					attempts = CASE WHEN expires_at <= CURRENT_TIMESTAMP THEN 1 ELSE attempts + 1 END,
					expires_at = CASE WHEN expires_at <= CURRENT_TIMESTAMP THEN excluded.expires_at ELSE expires_at END
					RETURNING attempts`
					: `INSERT INTO auth_rate_limits(key, attempts, expires_at) VALUES ($1, 1, now() + interval '15 minutes') ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN auth_rate_limits.expires_at <= now() THEN 1 ELSE auth_rate_limits.attempts + 1 END, expires_at = CASE WHEN auth_rate_limits.expires_at <= now() THEN now() + interval '15 minutes' ELSE auth_rate_limits.expires_at END RETURNING attempts`,
				[key]
			)
			if (rows[0].attempts > max)
				throw new HttpException(
					'Too many attempts. Try again later.',
					HttpStatus.TOO_MANY_REQUESTS
				)
		}
		await this.source.query(
			'DELETE FROM auth_rate_limits WHERE expires_at < CURRENT_TIMESTAMP'
		)
		return true
	}
}
