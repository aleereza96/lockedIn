import { backendTest } from './backend-test'
import { AuthMailService } from '../src/app/modules/auth/services/auth-mail.service'
import { ServiceUnavailableException } from '@nestjs/common'
import { User } from '../src/app/modules/users/entities/user.entity'
describe('Account recovery and authentication abuse protection', () => {
	let backend: Awaited<ReturnType<typeof backendTest>>,
		token: string,
		userId: number,
		actionToken: string
	const password = 'ChangedPass456!'
	beforeAll(async () => {
		backend = await backendTest()
		const identity = await backend.register('recover_user')
		token = identity.token
		userId = identity.id
		const mail = backend.app.get(AuthMailService)
		jest.spyOn(mail, 'configuration').mockReturnValue({
			apiKey: 'test',
			from: 'test@example.com',
			origin: 'https://example.com'
		})
		jest
			.spyOn(mail, 'send')
			.mockImplementation(async (_email, _purpose, value) => {
				actionToken = value
				return Promise.resolve()
			})
	})
	afterAll(async () => backend?.close())
	it('fails uniformly when account mail is not configured', async () => {
		const mail = backend.app.get(AuthMailService)
		const implementation = jest
			.spyOn(mail, 'configuration')
			.getMockImplementation()!
		jest.spyOn(mail, 'configuration').mockImplementation(() => {
			throw new ServiceUnavailableException('Account email is not configured')
		})
		for (const email of ['recover_user@example.com', 'absent@example.com'])
			await backend
				.api()
				.post('/auth/forgot-password')
				.send({ email })
				.expect(503)
		jest.spyOn(mail, 'configuration').mockImplementation(implementation)
	})
	it('does not return action tokens or store plaintext tokens', async () => {
		const unknown = await backend
			.api()
			.post('/auth/forgot-password')
			.send({ email: 'absent@example.com' })
			.expect(201)
		const known = await backend
			.api()
			.post('/auth/forgot-password')
			.send({ email: 'recover_user@example.com' })
			.expect(201)
		expect((unknown.body as { payload: boolean }).payload).toBe(true)
		expect((known.body as { payload: boolean }).payload).toBe(true)
		expect(JSON.stringify(known.body)).not.toContain(actionToken)
		const rows: { token_hash: string; key: string }[] =
			await backend.source.query(
				'SELECT token_hash FROM auth_action_tokens WHERE user_id = $1',
				[userId]
			)
		expect(rows[0].token_hash).not.toBe(actionToken)
	})
	it('rejects wrong, expired and wrong-purpose tokens', async () => {
		await backend
			.api()
			.post('/auth/reset-password')
			.send({ token: 'a'.repeat(64), password, confirmPassword: password })
			.expect(400)
		await backend
			.api()
			.post('/auth/verify-email')
			.send({ token: actionToken })
			.expect(400)
		await backend.source.query(
			"UPDATE auth_action_tokens SET expires_at = now() - interval '1 second'"
		)
		await backend
			.api()
			.post('/auth/reset-password')
			.send({ token: actionToken, password, confirmPassword: password })
			.expect(400)
	})
	it('consumes reset once, validates passwords and revokes existing JWTs', async () => {
		await backend
			.api()
			.post('/auth/forgot-password')
			.send({ email: 'recover_user@example.com' })
			.expect(201)
		await backend
			.api()
			.post('/auth/reset-password')
			.send({ token: actionToken, password: 'weak', confirmPassword: 'weak' })
			.expect(400)
		await backend
			.api()
			.post('/auth/reset-password')
			.send({ token: actionToken, password, confirmPassword: 'mismatch' })
			.expect(400)
		const payload = { token: actionToken, password, confirmPassword: password }
		const results = await Promise.all([
			backend.api().post('/auth/reset-password').send(payload),
			backend.api().post('/auth/reset-password').send(payload)
		])
		expect(results.map((r) => r.status).sort()).toEqual([201, 400])
		await backend
			.api()
			.get('/auth/me')
			.set('Authorization', `Bearer ${token}`)
			.expect(401)
		await backend
			.api()
			.post('/auth/login')
			.send({ username: 'recover_user', password: 'StudyPass123!' })
			.expect(401)
		await backend
			.api()
			.post('/auth/login')
			.send({ username: 'recover_user', password })
			.expect(201)
	})
	it('verifies identity email once without changing auth version', async () => {
		await backend
			.api()
			.post('/auth/request-verification')
			.send({ email: 'recover_user@example.com' })
			.expect(201)
		await backend
			.api()
			.post('/auth/verify-email')
			.send({ token: actionToken })
			.expect(201)
		const user = await backend.source
			.getRepository(User)
			.findOneByOrFail({ id: userId })
		expect(user.emailVerifiedAt).toBeInstanceOf(Date)
		expect(user.authVersion).toBe(1)
		await backend
			.api()
			.post('/auth/verify-email')
			.send({ token: actionToken })
			.expect(400)
	})
	it('limits repeated failures using shared hashed account buckets', async () => {
		for (let n = 0; n < 10; n++)
			await backend
				.api()
				.post('/auth/login')
				.send({ username: 'missing_account', password: 'WrongPass123!' })
				.expect(401)
		await backend
			.api()
			.post('/auth/login')
			.send({ username: 'missing_account', password: 'WrongPass123!' })
			.expect(429)
		const rows: { token_hash: string; key: string }[] =
			await backend.source.query('SELECT key FROM auth_rate_limits')
		expect(
			rows.every((row: { key: string }) => /^[a-f0-9]{64}$/.test(row.key))
		).toBe(true)
	})
})
