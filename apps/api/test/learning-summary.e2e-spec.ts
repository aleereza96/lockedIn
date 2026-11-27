import { backendTest } from './backend-test'
import { Session } from '../src/app/modules/sessions/entities/session.entity'
import { SessionStatus } from '../src/app/modules/sessions/sessions.types'
import { Reflection } from '../src/app/modules/reflections/entities/reflection.entity'
describe('Learning graph summaries', () => {
	jest.setTimeout(30000)
	let ctx: Awaited<ReturnType<typeof backendTest>>
	beforeAll(async () => {
		ctx = await backendTest()
	})
	afterAll(async () => {
		if (ctx) await ctx.close()
	})
	it('returns nulls before studying, then derives last-study time and bounded latest reflection text', async () => {
		const user = await ctx.register('summary_owner')
		const response = await ctx
			.api()
			.post('/topics')
			.auth(user.token, { type: 'bearer' })
			.send({ label: 'Physics' })
			.expect(201)
		const id = response.body.payload.id
		expect(response.body.payload).toMatchObject({
			lastStudiedAt: null,
			latestReflectionSnippet: null
		})
		const older = await ctx.source
			.getRepository(Session)
			.save({
				userId: user.id,
				topicId: id,
				startedAt: new Date('2029-01-01'),
				endedAt: new Date('2029-01-01T00:10:00Z'),
				status: SessionStatus.COMPLETED,
				targetSecs: 600,
				netFocusSecs: 600
			})
		const newer = await ctx.source
			.getRepository(Session)
			.save({
				userId: user.id,
				topicId: id,
				startedAt: new Date('2029-01-02'),
				endedAt: new Date('2029-01-02T00:10:00Z'),
				status: SessionStatus.SAVED,
				targetSecs: 600,
				netFocusSecs: 300
			})
		await ctx.source
			.getRepository(Reflection)
			.save({
				sessionId: older.id,
				userId: user.id,
				body: 'Earlier understanding'
			})
		await ctx.source
			.getRepository(Reflection)
			.save({
				sessionId: newer.id,
				userId: user.id,
				body: 'Latest understanding '.repeat(30)
			})
		const detail = await ctx
			.api()
			.get(`/topics/${id}`)
			.auth(user.token, { type: 'bearer' })
			.expect(200)
		expect(detail.body.payload).toMatchObject({
			sessionCount: 2,
			totalFocusSecs: 900,
			lastStudiedAt: '2029-01-02T00:10:00.000Z'
		})
		expect(detail.body.payload.latestReflectionSnippet).toBe(
			'Latest understanding '.repeat(30).slice(0, 280)
		)
		const list = await ctx
			.api()
			.get('/topics')
			.auth(user.token, { type: 'bearer' })
			.expect(200)
		expect(list.body.payload.content[0].latestReflectionSnippet).toBe(
			detail.body.payload.latestReflectionSnippet
		)
		await ctx.source.getRepository(Reflection).delete({ sessionId: newer.id })
		const fallback = await ctx
			.api()
			.get(`/topics/${id}`)
			.auth(user.token, { type: 'bearer' })
			.expect(200)
		expect(fallback.body.payload.latestReflectionSnippet).toBe(
			'Earlier understanding'
		)
	})
})
