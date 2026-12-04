import { BadRequestException, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { createHash, randomBytes } from 'node:crypto'
import { User } from '../../users/entities/user.entity'
import { AuthMailService } from './auth-mail.service'
import { HashHelper } from '../../../common/helpers/hash.helper'
@Injectable()
export class AccountRecoveryService {
	constructor(
		private readonly source: DataSource,
		private readonly mail: AuthMailService
	) {}
	private hash(token: string) {
		return createHash('sha256').update(token).digest('hex')
	}
	async request(email: string, purpose: 'reset' | 'verify') {
		this.mail.configuration()
		await this.source.query(
			'DELETE FROM auth_action_tokens WHERE expires_at < now()'
		)
		const user = await this.source
			.getRepository(User)
			.findOne({ where: { email } })
		if (!user || (purpose === 'verify' && user.emailVerifiedAt)) return true
		const token = randomBytes(32).toString('hex'),
			hash = this.hash(token)
		// Serialize requests with reset/verification consumption on the same account.
		await this.source.transaction(async (manager) => {
			await manager.findOneOrFail(User, {
				where: { id: user.id },
				loadEagerRelations: false,
				lock: { mode: 'pessimistic_write' }
			})
			await manager.query(
				'DELETE FROM auth_action_tokens WHERE user_id = $1 AND purpose = $2',
				[user.id, purpose]
			)
			await manager.query(
				"INSERT INTO auth_action_tokens(token_hash, user_id, purpose, email, expires_at) VALUES ($1, $2, $3, $4, now() + ($5 * interval '1 second'))",
				[hash, user.id, purpose, email, purpose === 'reset' ? 1800 : 86400]
			)
		})
		try {
			await this.mail.send(email, purpose, token, `auth/${hash}`)
		} catch (error) {
			await this.source.query(
				'DELETE FROM auth_action_tokens WHERE token_hash = $1',
				[hash]
			)
			throw error
		}
		return true
	}
	async consume(token: string, purpose: 'reset' | 'verify', password?: string) {
		const hash = this.hash(token)
		const candidate: { user_id: number }[] = await this.source.query(
			'SELECT user_id FROM auth_action_tokens WHERE token_hash = $1 AND purpose = $2 AND expires_at > now()',
			[hash, purpose]
		)
		if (!candidate[0])
			throw new BadRequestException('This link is invalid or expired')
		const encrypted =
			password === undefined ? undefined : await HashHelper.encrypt(password)
		await this.source.transaction(async (manager) => {
			const user = await manager.findOne(User, {
				where: { id: candidate[0].user_id },
				loadEagerRelations: false,
				lock: { mode: 'pessimistic_write' }
			})
			const tokens: { email: string }[] = await manager.query(
				'SELECT email FROM auth_action_tokens WHERE token_hash = $1 AND purpose = $2 AND expires_at > now()',
				[hash, purpose]
			)
			if (!user || !tokens[0] || tokens[0].email !== user.email)
				throw new BadRequestException('This link is invalid or expired')
			if (purpose === 'reset') {
				if (!encrypted) throw new BadRequestException('Password is required')
				await manager.update(User, user.id, {
					password: encrypted,
					authVersion: user.authVersion + 1
				})
			} else
				await manager.update(User, user.id, { emailVerifiedAt: new Date() })
			await manager.query(
				'DELETE FROM auth_action_tokens WHERE user_id = $1 AND purpose = $2',
				[user.id, purpose]
			)
		})
		return true
	}
}
