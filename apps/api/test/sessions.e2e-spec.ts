import 'reflect-metadata'
import { Global, Module, INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { PGlite } from '@electric-sql/pglite'
import { CacheModule } from '@nestjs/cache-manager'
import request from 'supertest'
import { AppModule } from '../src/app/app.module'
import { DatabaseModule } from '../src/app/common/database/database.module'
import { CacheManagerModule } from '../src/app/common/cache-manager/cache-manager.module'
import { LoggerService } from '../src/app/common/logger/logger.service'
import {
	SessionClock,
	PAUSE_TIMEOUT_MS
} from '../src/app/modules/sessions/session-clock'
import { SessionExpiryService } from '../src/app/modules/sessions/session-expiry.service'
import { User } from '../src/app/modules/users/entities/user.entity'
import { Role } from '../src/app/modules/roles/role.entity'
import { Permission } from '../src/app/modules/permissions/permission.entity'
import type { ActivityDto } from '../src/app/modules/sessions/dto/activity.dto'
import { Session } from '../src/app/modules/sessions/entities/session.entity'
import type { Server } from 'node:http'
import type { SessionResponseDto } from '../src/app/modules/sessions/dto/user-session.dto'
import { SessionPause } from '../src/app/modules/session-pauses/entities/session-pause.entity'
import { Plan } from '../src/app/modules/plans/entities/plan.entity'
import { pgliteDataSource } from './pglite-data-source'
import { applyChangelog } from './sql-changelog'
import { seedPlans } from '../src/app/common/database/seed-plans'
// Supertest exposes JSON as any. Check the envelope before reading the wire payload.
function payloadOf<T = unknown>(response: request.Response): T {
	const body: unknown = response.body
	if (!body || typeof body !== 'object' || !('payload' in body)) {
		throw new Error('Expected an API response with a payload')
	}
	return body.payload as T
}

type Registration = { token: { accessToken: string }; user: { id: string } }
type SessionPayload = Pick<
	SessionResponseDto,
	'id' | 'notes' | 'status' | 'isPaused'
> & {
	startedAt: string
	pauses: unknown[]
}
const sessionOf = (response: request.Response) =>
	payloadOf<SessionPayload>(response)

const db = new PGlite()
const source = pgliteDataSource(db)
@Global()
@Module({
	providers: [{ provide: DataSource, useValue: source }],
	exports: [DataSource]
})
class TestDatabaseModule {}
@Module({ imports: [CacheModule.register({ isGlobal: true })] })
class TestCacheModule {}

describe('Session lifecycle API', () => {
	jest.setTimeout(30000)
	let app: INestApplication<Server>, token: string, otherToken: string
	let ownerId: number,
		topicId: number,
		otherTopic: number,
		activeId: number,
		loggedId: number
	let now = new Date('2030-01-01T00:00:00Z')
	const advance = (ms: number) => {
		now = new Date(now.getTime() + ms)
	}
	const api = () => request(app.getHttpServer())
	const act = (action: string, body: object, bearer = token) =>
		api()
			.post(`/sessions/${action}`)
			.auth(bearer, { type: 'bearer' })
			.send(body)
	const start = (extra: object = {}) => act('start', { topicId, ...extra })
	const read = (id: number, bearer = token) =>
		api().get(`/sessions/${id}`).auth(bearer, { type: 'bearer' })
	beforeAll(async () => {
		await source.initialize()
		const runner = source.createQueryRunner()
		try {
			for (const file of [
				'001-initial-schema',
				'002-edge-constraints',
				'003-session-lifecycle',
				'005-account-recovery',
				'006-sync-metadata',
				'008-library'
			])
				await applyChangelog(runner, file)
		} finally {
			await runner.release()
		}
		await seedPlans(source)
		const fixture = await Test.createTestingModule({ imports: [AppModule] })
			.overrideModule(DatabaseModule)
			.useModule(TestDatabaseModule)
			.overrideModule(CacheManagerModule)
			.useModule(TestCacheModule)
			.overrideProvider(SessionClock)
			.useValue({ now: () => new Date(now) })
			.overrideProvider(LoggerService)
			.useValue({ warn: jest.fn(), error: jest.fn() })
			.compile()
		app = fixture.createNestApplication<INestApplication<Server>>()
		app.useLogger(false)
		// Keep one test server alive across concurrent requests instead of reopening it per request.
		await app.listen(0, '127.0.0.1')
		for (const name of ['session_owner', 'session_other']) {
			const account = await api()
				.post('/auth/register')
				.send({
					username: name,
					email: `${name}@example.com`,
					password: 'StudyPass123!',
					confirmPassword: 'StudyPass123!'
				})
				.expect(201)
			const registration = payloadOf<Registration>(account)
			const bearer = registration.token.accessToken
			const topic = await api()
				.post('/topics')
				.auth(bearer, { type: 'bearer' })
				.send({ label: name })
				.expect(201)
			if (name === 'session_owner') {
				token = bearer
				ownerId = Number(registration.user.id)
				topicId = payloadOf<{ id: number }>(topic).id
			} else {
				otherToken = bearer
				otherTopic = payloadOf<{ id: number }>(topic).id
			}
		}
	})
	afterAll(async () => {
		if (app) await app.close()
		if (source.isInitialized) await source.destroy()
		await db.close()
	})
	it('requires a chosen plan and rejects malformed, client-timed and cross-owner requests', async () => {
		await api().post('/sessions/start').send({ topicId }).expect(401)
		await start().expect(409)
		const growth = await source
			.getRepository(Plan)
			.findOneByOrFail({ name: 'growth' })
		await api()
			.post(`/plans/${growth.id}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		for (const extra of [
			{ targetSecs: 0 },
			{ targetSecs: 1.2 },
			{ targetSecs: null },
			{ targetSecs: 86401 },
			{ startedAt: now.toISOString() },
			{ userId: 999 }
		])
			await start(extra).expect(400)
		await start({ topicId: otherTopic }).expect(404)
		await start({ topicId: 999999 }).expect(404)
		const business = await source
			.getRepository(Plan)
			.findOneByOrFail({ name: 'business' })
		await api()
			.post(`/plans/${business.id}`)
			.auth(otherToken, { type: 'bearer' })
			.expect(201)
		await act('start', { topicId: otherTopic }, otherToken).expect(400)
	})
	it('allows one active session per owner and returns a live server-timed snapshot', async () => {
		const response = await start().expect(201)
		activeId = sessionOf(response).id
		expect(sessionOf(response)).toMatchObject({
			targetSecs: 600,
			netFocusSecs: 0,
			durationSecs: 0,
			isPaused: false,
			status: 'active',
			endedAt: null
		})
		expect(sessionOf(response).startedAt).toBe(now.toISOString())
		advance(10000)
		const active = await api()
			.get('/sessions/active-session')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(sessionOf(active)).toMatchObject({
			id: activeId,
			durationSecs: 10,
			netFocusSecs: 10
		})
		const duplicates = await Promise.all([start(), start()])
		expect(duplicates.map((r) => r.status)).toEqual([409, 409])
		await expect(
			source
				.getRepository(Session)
				.save({ userId: ownerId, topicId, startedAt: now, targetSecs: 600 })
		).rejects.toMatchObject({ driverError: { code: '23505' } })
	})
	it('persists notes, requires explicit action IDs and enforces ownership', async () => {
		for (const action of ['pause', 'resume', 'stop']) {
			await act(action, {}).expect(400)
			await act(action, { sessionId: activeId }, otherToken).expect(404)
			await act(action, { sessionId: 999999 }).expect(404)
		}
		await api()
			.put('/sessions/notes')
			.auth(token, { type: 'bearer' })
			.send({ sessionId: activeId, notes: 'Working notes' })
			.expect(200)
		expect(sessionOf(await read(activeId).expect(200)).notes).toBe(
			'Working notes'
		)
		await api()
			.put('/sessions/notes')
			.auth(token, { type: 'bearer' })
			.send({ sessionId: activeId, notes: '' })
			.expect(200)
		await read(activeId, otherToken).expect(404)
		const list = await api()
			.get('/sessions?keyword=session_owner')
			.auth(otherToken, { type: 'bearer' })
			.expect(200)
		expect(payloadOf<{ count: number }>(list).count).toBe(0)
		await api()
			.get('/sessions?sortBy=password')
			.auth(token, { type: 'bearer' })
			.expect(400)
	})
	it('persists pauses, makes duplicate pause/resume harmless, and resumes the correct session', async () => {
		const paused = await act('pause', { sessionId: activeId }).expect(201)
		expect(sessionOf(paused).isPaused).toBe(true)
		advance(20500)
		await act('pause', { sessionId: activeId }).expect(201)
		const persisted = await read(activeId).expect(200)
		expect(sessionOf(persisted)).toMatchObject({
			durationSecs: 30,
			netFocusSecs: 10,
			isPaused: true
		})
		expect(sessionOf(persisted).pauses).toHaveLength(1)
		await expect(
			source
				.getRepository(SessionPause)
				.save({ sessionId: activeId, pausedAt: now })
		).rejects.toMatchObject({ driverError: { code: '23505' } })
		const resumed = await act('resume', { sessionId: activeId }).expect(201)
		expect(sessionOf(resumed)).toMatchObject({ isPaused: false })
		expect(sessionOf(resumed).pauses[0]).toMatchObject({
			durationSecs: 20,
			resumedAt: now.toISOString()
		})
		await act('resume', { sessionId: activeId }).expect(201)
		advance(590000)
	})
	it('finishes transactionally, uses net focus for goals and prevents duplicate counter updates', async () => {
		const stopped = await act('stop', {
			sessionId: activeId,
			notes: 'Final notes'
		}).expect(201)
		loggedId = activeId
		expect(sessionOf(stopped)).toMatchObject({
			status: 'completed',
			durationSecs: 620,
			netFocusSecs: 600,
			hitGoal: true,
			isPaused: false,
			notes: 'Final notes'
		})
		advance(5000)
		const repeated = await act('stop', {
			sessionId: activeId,
			notes: 'Must not overwrite'
		}).expect(201)
		expect(sessionOf(repeated)).toEqual(sessionOf(stopped))
		expect(
			await source.getRepository(User).findOneByOrFail({ id: ownerId })
		).toMatchObject({ totalSessions: 1, avgSessionSecs: 600 })
		const topic = await api()
			.get(`/topics/${topicId}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(payloadOf(topic)).toMatchObject({
			sessionCount: 1,
			totalFocusSecs: 600
		})
		expect(
			payloadOf<SessionPayload | null>(
				await api()
					.get('/sessions/active-session')
					.auth(token, { type: 'bearer' })
					.expect(200)
			)
		).toBeNull()
		await act('pause', { sessionId: activeId }).expect(409)
		await act('resume', { sessionId: activeId }).expect(409)
	})
	it('finishes while paused with no pause-time credit and protects a newer session from old requests', async () => {
		activeId = sessionOf(await start({ targetSecs: 60 }).expect(201)).id
		advance(900)
		await act('pause', { sessionId: activeId }).expect(201)
		advance(400)
		await act('resume', { sessionId: activeId }).expect(201)
		advance(900)
		await act('pause', { sessionId: activeId }).expect(201)
		advance(400)
		const stopped = await act('stop', { sessionId: activeId }).expect(201)
		expect(sessionOf(stopped)).toMatchObject({
			durationSecs: 2,
			netFocusSecs: 1,
			hitGoal: false
		})
		expect(sessionOf(stopped).pauses[1]).toMatchObject({
			resumedAt: null,
			durationSecs: 0
		})
		const newer = sessionOf(await start().expect(201)).id
		await act('stop', { sessionId: activeId }).expect(201)
		expect(
			payloadOf<SessionPayload | null>(
				await api()
					.get('/sessions/active-session')
					.auth(token, { type: 'bearer' })
					.expect(200)
			)?.id
		).toBe(newer)
		activeId = newer
	})
	it('auto-closes at the pause deadline and commits closure even when a late resume conflicts', async () => {
		advance(10000)
		await act('pause', { sessionId: activeId }).expect(201)
		const deadline = new Date(now.getTime() + PAUSE_TIMEOUT_MS)
		advance(PAUSE_TIMEOUT_MS + 60000)
		const lateResume = await act('resume', { sessionId: activeId })
		expect(lateResume.status).toBe(409)
		const closed = sessionOf(await read(activeId).expect(200))
		expect(closed).toMatchObject({
			status: 'saved',
			endedAt: deadline.toISOString(),
			autoClosedAt: now.toISOString(),
			durationSecs: 1810,
			netFocusSecs: 10
		})
		expect(closed.pauses[0]).toMatchObject({
			resumedAt: null,
			durationSecs: 1800
		})
		expect(
			(await source.getRepository(User).findOneByOrFail({ id: ownerId }))
				.totalSessions
		).toBe(3)
		await act('stop', { sessionId: activeId }).expect(201)
		expect(
			(await source.getRepository(User).findOneByOrFail({ id: ownerId }))
				.totalSessions
		).toBe(3)
	})
	it('runs a repeatable background sweep without closing unpaused sessions', async () => {
		activeId = sessionOf(await start({ targetSecs: 60 }).expect(201)).id
		advance(PAUSE_TIMEOUT_MS + 1000)
		expect(await app.get(SessionExpiryService).run()).toBe(0)
		await act('pause', { sessionId: activeId }).expect(201)
		advance(PAUSE_TIMEOUT_MS - 1)
		expect(await app.get(SessionExpiryService).run()).toBe(0)
		advance(1)
		expect(await app.get(SessionExpiryService).run()).toBe(1)
		expect(await app.get(SessionExpiryService).run()).toBe(0)
		expect(sessionOf(await read(activeId).expect(200)).status).toBe('saved')
	})
	it('supports explicit business targets and admin read/pause/delete with permissions', async () => {
		const other = await act(
			'start',
			{ topicId: otherTopic, targetSecs: 300 },
			otherToken
		).expect(201)
		const id = sessionOf(other).id
		await api()
			.get('/admin/sessions')
			.auth(token, { type: 'bearer' })
			.expect(403)
		const permissions = await source.getRepository(Permission).save(
			['read', 'update', 'delete'].map((action) => ({
				slug: `admin.session.${action}`,
				description: action,
				active: true
			}))
		)
		const role = await source
			.getRepository(Role)
			.save({ name: 'session-admin', permissions })
		await source
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(ownerId)
			.add(role.id)
		advance(5000)
		const paused = await api()
			.put(`/admin/sessions/${id}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(sessionOf(paused)).toMatchObject({
			id,
			isPaused: true,
			netFocusSecs: 5
		})
		await api()
			.get(`/admin/sessions/${id}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		const list = await api()
			.get('/admin/sessions?keyword=session_other')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(payloadOf<{ count: number }>(list).count).toBe(1)
		await api()
			.delete(`/admin/sessions/${id}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		await read(id, otherToken).expect(404)
		await api()
			.delete(`/admin/sessions/${loggedId}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(
			(await source.getRepository(User).findOneByOrFail({ id: ownerId }))
				.totalSessions
		).toBe(3)
	})
	it('uses only the last five logged focus durations for the rolling average', async () => {
		for (const seconds of [10, 20, 30, 40, 50, 60]) {
			const id = sessionOf(await start({ targetSecs: 1 }).expect(201)).id
			advance(seconds * 1000)
			await act('stop', { sessionId: id }).expect(201)
		}
		expect(
			await source.getRepository(User).findOneByOrFail({ id: ownerId })
		).toMatchObject({ totalSessions: 9, avgSessionSecs: 40 })
	})
	it('recomputes counters after topic cascades and reports null active state after expiration', async () => {
		activeId = sessionOf(await start().expect(201)).id
		await act('pause', { sessionId: activeId }).expect(201)
		advance(PAUSE_TIMEOUT_MS)
		expect(
			payloadOf<SessionPayload | null>(
				await api()
					.get('/sessions/active-session')
					.auth(token, { type: 'bearer' })
					.expect(200)
			)
		).toBeNull()
		await api()
			.delete(`/topics/${topicId}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(
			await source.getRepository(User).findOneByOrFail({ id: ownerId })
		).toMatchObject({ totalSessions: 0, avgSessionSecs: 600 })
	})
	it('reports complete local days across midnight, DST and topic deletion', async () => {
		const activity = (bearer = token, timeZone = 'America/New_York') =>
			api()
				.get('/sessions/activity')
				.query({ timeZone })
				.auth(bearer, { type: 'bearer' })
		const totals = async (bearer = token) => {
			const result = await activity(bearer).expect(200)
			return payloadOf<ActivityDto>(result)
		}
		await activity(token, 'not-a-zone').expect(400)
		now = new Date('2030-03-10T04:59:59Z')
		const topic = await api()
			.post('/topics')
			.auth(token, { type: 'bearer' })
			.send({ label: 'Calendar' })
			.expect(201)
		const id = payloadOf<{ id: number }>(topic).id
		const begin = async () => {
			const result = await start({ topicId: id, targetSecs: 1 }).expect(201)
			return sessionOf(result).id
		}
		const overnight = await begin()
		advance(2000)
		await act('stop', { sessionId: overnight }).expect(201)
		for (let i = 0; i < 13; i++) {
			const sessionId = await begin()
			advance(1000)
			await act('stop', { sessionId }).expect(201)
		}
		now = new Date('2030-03-11T03:59:59Z')
		const paused = await begin()
		await api()
			.put('/sessions/notes')
			.auth(token, { type: 'bearer' })
			.send({ sessionId: paused, notes: 'Retained notes' })
			.expect(200)
		await api()
			.post('/dumps')
			.auth(token, { type: 'bearer' })
			.send({ sessionId: paused, type: 'save', body: 'Retained thought' })
			.expect(201)
		advance(3000)
		await act('pause', { sessionId: paused }).expect(201)
		advance(PAUSE_TIMEOUT_MS)
		const payload = await totals()
		expect(payload.through).toBe('2030-03-11')
		expect(payload.seconds).toHaveLength(78)
		expect(payload.seconds.slice(-3)).toEqual([2, 16, 0])
		expect(payload.unfinished.slice(-3)).toEqual([0, 1, 0])
		const history = (status: string, page = 1) =>
			api()
				.get('/sessions')
				.query({ status, keyword: 'Calendar', page, limit: 2 })
				.auth(token, { type: 'bearer' })
		await history('invalid').expect(400)
		expect(
			(await history('completed', 2).expect(200)).body.payload
		).toMatchObject({ count: 14, totalPages: 7, currentPage: 2 })
		expect((await history('saved').expect(200)).body.payload).toMatchObject({
			count: 1,
			content: [{ id: paused, netFocusSecs: 3 }]
		})
		await api()
			.post('/reflections')
			.auth(token, { type: 'bearer' })
			.send({ sessionId: paused, body: 'Retained reflection' })
			.expect(201)
		expect(sessionOf(await read(paused).expect(200))).toMatchObject({
			notes: 'Retained notes',
			netFocusSecs: 3
		})
		const library = await api()
			.get('/library?q=Retained')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(library.body.payload.items.map((item) => item.kind).sort()).toEqual([
			'braindump',
			'note',
			'reflection'
		])
		const live = await begin()
		expect(
			(await history('active').expect(200)).body.payload.content[0].id
		).toBe(live)
		advance(10000)
		expect((await totals()).seconds).toEqual(payload.seconds)
		expect((await totals(otherToken)).seconds.slice(-3)).toEqual([0, 0, 0])
		await act('pause', { sessionId: live }).expect(201)
		advance(PAUSE_TIMEOUT_MS)
		const savedDay = await totals()
		expect(savedDay.unfinished.slice(-3)).toEqual([0, 1, 1])
		expect(savedDay.seconds.slice(-3)).toEqual([2, 16, 10])
		await api()
			.delete('/topics/' + id)
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect((await totals()).seconds.every((v: number) => v === 0)).toBe(true)
	})
	it('rolls back and reapplies lifecycle indexes', async () => {
		const runner = source.createQueryRunner()
		try {
			await applyChangelog(runner, '003-session-lifecycle', true)
			await applyChangelog(runner, '003-session-lifecycle')
		} finally {
			await runner.release()
		}
	})
})
