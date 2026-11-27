import { backendTest } from './backend-test'
import { Session } from '../src/app/modules/sessions/entities/session.entity'
import { SessionPause } from '../src/app/modules/session-pauses/entities/session-pause.entity'
import { SessionStatus } from '../src/app/modules/sessions/sessions.types'
import { DumpItem } from '../src/app/modules/dumps/entities/dump.entity'
import { DumpType } from '../src/app/modules/dumps/dumps.types'
import { provisionAdministrator } from '../src/app/common/database/admin-provisioning'

describe('Brain dump API', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>,
		owner: { id: number; token: string },
		other: { id: number; token: string },
		sessionId: number,
		otherSession: number,
		savedId: number,
		trashId: number
	const now = new Date('2031-01-01T12:00:00Z')
	const create = (body: object, token = owner.token) =>
		ctx.api().post('/dumps').auth(token, { type: 'bearer' }).send(body)
	beforeAll(async () => {
		ctx = await backendTest({ now: () => now })
		owner = await ctx.register('dump_owner')
		other = await ctx.register('dump_other')
		for (const user of [owner, other]) {
			const topic = await ctx
				.api()
				.post('/topics')
				.auth(user.token, { type: 'bearer' })
				.send({ label: 'Study' })
				.expect(201)
			const session = await ctx.source
				.getRepository(Session)
				.save({
					userId: user.id,
					topicId: topic.body.payload.id,
					startedAt: now,
					targetSecs: 600
				})
			if (user === owner) sessionId = session.id
			else otherSession = session.id
		}
	})
	afterAll(async () => {
		if (ctx) await ctx.close()
	})
	it('validates inputs, requires authentication and rejects owner spoofing', async () => {
		await ctx
			.api()
			.post('/dumps')
			.send({ sessionId, body: 'Later', type: 'save' })
			.expect(401)
		for (const body of [
			{ sessionId, body: '  ', type: 'save' },
			{ sessionId, body: 'Later', type: 'invalid' },
			{ sessionId: null, body: 'Later', type: 'save' },
			{ sessionId, body: 'Later', type: 'save', userId: other.id }
		])
			await create(body).expect(400)
		await create({
			sessionId: otherSession,
			body: 'Private',
			type: 'save'
		}).expect(404)
	})
	it('persists saved thoughts and hides retained trash from creation and reads', async () => {
		const saved = await create({
			sessionId,
			body: '  Email professor later  ',
			type: 'save'
		}).expect(201)
		savedId = saved.body.payload.items[0].id
		expect(saved.body.payload.items[0]).toMatchObject({
			body: 'Email professor later',
			type: 'save'
		})
		const trashed = await create({
			sessionId,
			body: 'Hidden distraction secret',
			type: 'trash'
		}).expect(201)
		expect(JSON.stringify(trashed.body)).not.toContain(
			'Hidden distraction secret'
		)
		const row = await ctx.source
			.getRepository(DumpItem)
			.findOneByOrFail({ sessionId, type: DumpType.TRASH })
		trashId = row.id
		const detail = await ctx
			.api()
			.get(`/dumps/${sessionId}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(detail.body.payload.items).toHaveLength(1)
		expect(JSON.stringify(detail.body)).not.toContain(
			'Hidden distraction secret'
		)
		const filtered = await ctx
			.api()
			.get('/dumps?type=trash&keyword=Hidden')
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(filtered.body.payload.count).toBe(0)
		await ctx
			.api()
			.delete('/dumps/empty-trash')
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(
			await ctx.source.getRepository(DumpItem).existsBy({ id: trashId })
		).toBe(true)
	})
	it('never loses ownership predicates when filtering and paginates by session groups', async () => {
		await create(
			{
				sessionId: otherSession,
				body: 'Email professor secret other',
				type: 'save'
			},
			other.token
		).expect(201)
		const list = await ctx
			.api()
			.get('/dumps?keyword=Email&type=save&limit=1')
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(list.body.payload.count).toBe(1)
		expect(list.body.payload.content[0].sessionId).toBe(sessionId)
		expect(JSON.stringify(list.body)).not.toContain('secret other')
		await ctx
			.api()
			.get(`/dumps/${otherSession}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(404)
		await ctx
			.api()
			.get('/dumps?type=bad')
			.auth(owner.token, { type: 'bearer' })
			.expect(400)
		await ctx
			.api()
			.get('/dumps?sortBy=password')
			.auth(owner.token, { type: 'bearer' })
			.expect(400)
	})
	it('allows paused sessions but saves expired sessions before rejecting new dump writes', async () => {
		await ctx.source
			.getRepository(SessionPause)
			.save({ sessionId, pausedAt: new Date(now.getTime() - 1000) })
		await create({
			sessionId,
			body: 'Still parked while paused',
			type: 'save'
		}).expect(201)
		await ctx.source
			.getRepository(SessionPause)
			.update({ sessionId }, { pausedAt: new Date(now.getTime() - 31 * 60000) })
		// Keep imported timestamps coherent with the artificial timeout.
		await ctx.source
			.getRepository(Session)
			.update(sessionId, { startedAt: new Date(now.getTime() - 35 * 60000) })
		await create({ sessionId, body: 'Too late', type: 'save' }).expect(409)
		expect(
			(
				await ctx.source
					.getRepository(Session)
					.findOneByOrFail({ id: sessionId })
			).status
		).toBe(SessionStatus.SAVED)
		expect(
			await ctx.source
				.getRepository(DumpItem)
				.countBy({ sessionId, body: 'Too late' })
		).toBe(0)
		await ctx
			.api()
			.get(`/dumps/${sessionId}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
	})
	it('deletes only owned saved items and never exposes trash by item ID', async () => {
		await ctx
			.api()
			.delete(`/dumps/items/${savedId}`)
			.auth(other.token, { type: 'bearer' })
			.expect(404)
		await ctx
			.api()
			.delete(`/dumps/items/${trashId}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(404)
		await ctx
			.api()
			.delete(`/dumps/items/${savedId}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(
			await ctx.source.getRepository(DumpItem).existsBy({ id: savedId })
		).toBe(false)
	})
	it('gates admin CRUD and validates session-owner consistency', async () => {
		await ctx
			.api()
			.get('/admin/dumps')
			.auth(owner.token, { type: 'bearer' })
			.expect(403)
		await provisionAdministrator(ctx.source, 'dump_owner')
		const listed = await ctx
			.api()
			.get('/admin/dumps?type=trash&keyword=Hidden')
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		expect(listed.body.payload.content[0].body).toBe(
			'Hidden distraction secret'
		)
		await ctx
			.api()
			.post('/admin/dumps')
			.auth(owner.token, { type: 'bearer' })
			.send({
				userId: owner.id,
				sessionId: otherSession,
				body: 'Wrong owner',
				type: 'save'
			})
			.expect(404)
		const made = await ctx
			.api()
			.post('/admin/dumps')
			.auth(owner.token, { type: 'bearer' })
			.send({
				userId: owner.id,
				sessionId,
				body: 'Admin correction',
				type: 'save'
			})
			.expect(201)
		const id = made.body.payload.id
		await ctx
			.api()
			.put(`/admin/dumps/${id}`)
			.auth(owner.token, { type: 'bearer' })
			.send({ body: 'Corrected thought' })
			.expect(200)
		await ctx
			.api()
			.put(`/admin/dumps/${id}`)
			.auth(owner.token, { type: 'bearer' })
			.send({ body: 'Corrected thought', userId: other.id })
			.expect(400)
		const read = await ctx
			.api()
			.get(`/admin/dumps/${id}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
		expect(read.body.payload.body).toBe('Corrected thought')
		await ctx
			.api()
			.delete(`/admin/dumps/${id}`)
			.auth(owner.token, { type: 'bearer' })
			.expect(200)
	})
})
