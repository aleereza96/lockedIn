import { Inject, Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { CACHE_MANAGER } from '@nestjs/cache-manager'
import type { Cache } from 'cache-manager'
import { createHash, randomUUID } from 'node:crypto'
import { BLACKLIST_TOKENS_PREFIX } from '../../../common/constants/constants'
import { JwtPayload } from '../dto/jwt-payload.dto'
import { TokenDto } from '../dto/token.dto'

@Injectable()
export class TokenService {
	constructor(
		private readonly jwtService: JwtService,
		@Inject(CACHE_MANAGER) private readonly cacheManager: Cache
	) {}
	async generateAuthToken(payload: JwtPayload): Promise<TokenDto> {
		return {
			accessToken: await this.jwtService.signAsync(payload, {
				jwtid: randomUUID()
			})
		}
	}
	verifyToken(token: string) {
		try {
			return this.jwtService.verify<JwtPayload & { exp: number }>(token)
		} catch {
			throw new UnauthorizedException('Access Denied')
		}
	}
	async isBlacklisted(token: string, _username: string): Promise<boolean> {
		// Use the backing store directly: cache-manager treats store errors as misses.
		return (
			(await this.cacheManager.stores[0].get<boolean>(this.key(token))) === true
		)
	}
	async saveTokenOnBlacklist(
		token: string,
		_username: string
	): Promise<string> {
		const payload = this.verifyToken(token)
		const ttl = payload.exp * 1000 - Date.now()
		if (!Number.isFinite(ttl) || ttl <= 0)
			throw new UnauthorizedException('Access Denied')
		const saved = await this.cacheManager.stores[0].set(
			this.key(token),
			true,
			ttl
		)
		if (!saved) throw new Error('Token revocation could not be stored')
		return token
	}
	private key(token: string) {
		return `${BLACKLIST_TOKENS_PREFIX}:${createHash('sha256').update(token).digest('hex')}`
	}
}
