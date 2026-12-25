import { backendTest } from './backend-test'
import { provisionAdministrator } from '../src/app/common/database/admin-provisioning'
import { AuthMailService } from '../src/app/modules/auth/services/auth-mail.service'
import { ServiceUnavailableException } from '@nestjs/common'

describe('private beta', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>, admin: string, other: string
	const original = process.env.PRIVATE_BETA
	const join = (email: string) =>
		ctx.api().post('/beta/requests').send({ email })
	const list = (token: string, kind = 'requests') =>
		ctx.api().get('/admin/beta').query({ kind }).auth(token, { type: 'bearer' })
	const invite = (id: number, token = admin) =>
		ctx
			.api()
			.post('/admin/beta/' + id + '/invite')
			.auth(token, { type: 'bearer' })
	const register = (
		email: string,
		invitation?: string,
		username = 'applicant'
	) =>
		ctx
			.api()
			.post('/auth/register')
			.send({
				email,
				username,
				invitation,
				password: 'StudyPass123!',
				confirmPassword: 'StudyPass123!'
			})
	beforeAll(async () => {
		process.env.PRIVATE_BETA = 'false'
		ctx = await backendTest()
		admin = (await ctx.register('beta_admin')).token
		other = (await ctx.register('ordinary')).token
		await provisionAdministrator(ctx.source, 'beta_admin')
		process.env.PRIVATE_BETA = 'true'
	})
	afterAll(async () => {
		if (original === undefined) delete process.env.PRIVATE_BETA
		else process.env.PRIVATE_BETA = original
		await ctx.close()
	})
	it('normalizes duplicate requests, rejects malformed input and protects the inbox', async () => {
		await join('invalid').expect(400)
		await ctx
			.api()
			.post('/beta/requests')
			.send({ email: 'a@example.com', status: 'Invited' })
			.expect(400)
		const first = await join('  Reader@example.com ').expect(201)
		expect((await join('reader@example.com').expect(201)).body.payload).toEqual(
			first.body.payload
		)
		await ctx.api().get('/admin/beta').expect(401)
		await list(other).expect(403)
		await invite(1, other).expect(403)
		expect((await list(admin).expect(200)).body.payload.items).toMatchObject([
			{ email: 'reader@example.com', status: 'Requested' }
		])
		await join('reader@example.com').expect(201)
		await join('reader@example.com').expect(429)
	})
	it('keeps feedback private and rejects empty messages', async () => {
		await ctx.api().post('/beta/feedback').send({ message: ' ' }).expect(400)
		await ctx
			.api()
			.post('/beta/feedback')
			.send({ message: '  Useful! ' })
			.expect(201)
		await list(other, 'feedback').expect(403)
		expect((await list(admin, 'feedback')).body.payload.items[0].message).toBe(
			'Useful!'
		)
	})
	it('requires an unexpired, email-bound invitation and consumes it only on successful registration', async () => {
		const send = jest
			.spyOn(ctx.app.get(AuthMailService), 'send')
			.mockResolvedValue(undefined)
		const email = 'writer@example.com'
		await join(email).expect(201)
		const id = (await list(admin)).body.payload.items[0].id
		await register(email).expect(403)
		await invite(id).expect(201)
		const first = send.mock.calls[0][2]
		expect(send.mock.calls[0].slice(0, 2)).toEqual([email, 'invite'])
		expect(JSON.stringify((await list(admin)).body)).not.toContain(first)
		await register('another@example.com', first).expect(403)
		await ctx.db.exec(
			"UPDATE beta_requests SET expires_at=now()-interval '1 hour' WHERE email='writer@example.com'"
		)
		await register(email, first).expect(403)
		await invite(id).expect(201)
		const second = send.mock.calls[1][2]
		await register(email, first).expect(403)
		send.mockRejectedValueOnce(new ServiceUnavailableException())
		await invite(id).expect(503)
		await register(email, second, 'ordinary').expect(409)
		await register(email, second).expect(201)
		await register(email, second).expect(403)
		await invite(id).expect(404)
		expect((await list(admin)).body.payload.items[0].status).toBe('Joined')
	})
})
