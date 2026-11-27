import { Reflector } from '@nestjs/core'
import { AuthGuard } from '@nestjs/passport'
import type { ExecutionContext } from '@nestjs/common'
import { JwtAuthGuard } from './jwt-auth.guard'
import { TokenService } from '../../modules/auth/services/token.service'
describe('JWT cache guard', () => {
	const context = {
		switchToHttp: () => ({
			getRequest: () => ({ headers: { authorization: 'Bearer token' } })
		}),
		getHandler: () => () => {},
		getClass: () => class {}
	} as unknown as ExecutionContext
	afterEach(() => jest.restoreAllMocks())
	it('waits for an asynchronous cache miss before authenticating', async () => {
		const parent = jest
			.spyOn(AuthGuard('jwt').prototype, 'canActivate')
			.mockResolvedValue(true)
		const service = {
			verifyToken: () => ({ username: 'learner' }),
			isBlacklisted: async () => false
		} as unknown as TokenService
		const guard = new JwtAuthGuard(service, new Reflector())
		expect(await guard.canActivate(context)).toBe(true)
		expect(parent).toHaveBeenCalled()
	})
	it('rejects revoked tokens before authenticating', async () => {
		const parent = jest
			.spyOn(AuthGuard('jwt').prototype, 'canActivate')
			.mockResolvedValue(true)
		const service = {
			verifyToken: () => ({ username: 'learner' }),
			isBlacklisted: async () => true
		} as unknown as TokenService
		await expect(
			new JwtAuthGuard(service, new Reflector()).canActivate(context)
		).rejects.toThrow('Access Denied')
		expect(parent).not.toHaveBeenCalled()
	})
})
