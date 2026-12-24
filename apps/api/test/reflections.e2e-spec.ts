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
import { Session } from '../src/app/modules/sessions/entities/session.entity'
import { SessionStatus } from '../src/app/modules/sessions/sessions.types'
import { User } from '../src/app/modules/users/entities/user.entity'
import { Reflection } from '../src/app/modules/reflections/entities/reflection.entity'
import { Role } from '../src/app/modules/roles/role.entity'
import { Permission } from '../src/app/modules/permissions/permission.entity'
import { pgliteDataSource } from './pglite-data-source'
import { applyChangelog } from './sql-changelog'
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

describe('Reflections API', () => {
	jest.setTimeout(30000)
	let app: INestApplication, token: string, otherToken: string
	let ownerId: number,
		otherId: number,
		topicId: number,
		otherTopicId: number,
		sessionId: number,
		savedId: number,
		activeId: number,
		reflectionId: number
	const api = () => request(app.getHttpServer())
	const create = (body: object, bearer = token) =>
		api().post('/reflections').auth(bearer, { type: 'bearer' }).send(body)
	const read = (id: number, bearer = token) =>
		api().get(`/reflections/${id}`).auth(bearer, { type: 'bearer' })
	const update = (id: number, body: object, bearer = token) =>
		api().put(`/reflections/${id}`).auth(bearer, { type: 'bearer' }).send(body)
	beforeAll(async () => {
		await source.initialize()
		const runner = source.createQueryRunner()
		try {
			for (const name of [
				'001-initial-schema',
				'002-edge-constraints',
				'003-session-lifecycle',
				'005-account-recovery',
				'006-sync-metadata'
			])
				await applyChangelog(runner, name)
		} finally {
			await runner.release()
		}
		const fixture = await Test.createTestingModule({ imports: [AppModule] })
			.overrideModule(DatabaseModule)
			.useModule(TestDatabaseModule)
			.overrideModule(CacheManagerModule)
			.useModule(TestCacheModule)
			.overrideProvider(LoggerService)
			.useValue({ warn: jest.fn(), error: jest.fn() })
			.compile()
		app = fixture.createNestApplication()
		app.useLogger(false)
		await app.init()
		for (const name of ['reflect_owner', 'reflect_other']) {
			const response = await api()
				.post('/auth/register')
				.send({
					username: name,
					email: `${name}@example.com`,
					password: 'StudyPass123!',
					confirmPassword: 'StudyPass123!'
				})
				.expect(201)
			const bearer = response.body.payload.token.accessToken
			const topic = await api()
				.post('/topics')
				.auth(bearer, { type: 'bearer' })
				.send({ label: name })
				.expect(201)
			if (name === 'reflect_owner') {
				token = bearer
				ownerId = Number(response.body.payload.user.id)
				topicId = topic.body.payload.id
			} else {
				otherToken = bearer
				otherId = Number(response.body.payload.user.id)
				otherTopicId = topic.body.payload.id
			}
		}
		const repository = source.getRepository(Session)
		sessionId = (
			await repository.save({
				userId: ownerId,
				topicId,
				startedAt: new Date(),
				endedAt: new Date(),
				targetSecs: 600,
				status: SessionStatus.COMPLETED,
				netFocusSecs: 600
			})
		).id
		savedId = (
			await repository.save({
				userId: ownerId,
				topicId,
				startedAt: new Date(),
				endedAt: new Date(),
				targetSecs: 600,
				status: SessionStatus.SAVED,
				netFocusSecs: 300
			})
		).id
		activeId = (
			await repository.save({
				userId: ownerId,
				topicId,
				startedAt: new Date(),
				targetSecs: 600,
				status: SessionStatus.ACTIVE
			})
		).id
	})
	afterAll(async () => {
		if (app) await app.close()
		if (source.isInitialized) await source.destroy()
		await db.close()
	})
	it('requires authentication, meaningful trimmed text, and valid focus ratings', async () => {
		await api()
			.post('/reflections')
			.send({ sessionId, body: 'Learned enough today' })
			.expect(401)
		for (const body of [undefined, null, '', '          ', '1234567890'])
			await create({ sessionId, body }).expect(400)
		for (const focusRating of [-1, 3, 0.5, null, '2'])
			await create({
				sessionId,
				body: 'Learned enough today',
				focusRating
			}).expect(400)
		await create({
			sessionId,
			body: 'Learned enough today',
			userId: otherId
		}).expect(400)
		await create({ sessionId: null, body: 'Learned enough today' }).expect(400)
		await api()
			.get('/reflections/2147483648')
			.auth(token, { type: 'bearer' })
			.expect(400)
	})
	it('rejects active sessions, missing sessions and sessions owned by another account', async () => {
		await create({ sessionId: activeId, body: 'Learned enough today' }).expect(
			409
		)
		await create({ sessionId: 999999, body: 'Learned enough today' }).expect(
			404
		)
		await create(
			{ sessionId, body: 'Learned enough today' },
			otherToken
		).expect(404)
		expect(await source.getRepository(Reflection).count()).toBe(0)
		expect(
			(await source.getRepository(Session).findOneByOrFail({ id: sessionId }))
				.focusRating
		).toBeNull()
	})
	it('saves a trimmed reflection and focus rating atomically without changing session counters', async () => {
		const before = await source
			.getRepository(User)
			.findOneByOrFail({ id: ownerId })
		const response = await create({
			sessionId,
			body: '  Understood wave interference clearly  ',
			focusRating: 0
		}).expect(201)
		reflectionId = response.body.payload.id
		expect(typeof reflectionId).toBe('number')
		expect(response.body.payload).toMatchObject({
			sessionId,
			body: 'Understood wave interference clearly',
			focusRating: 0
		})
		expect(response.body.payload.userId).toBeUndefined()
		expect(response.body.payload.createdAt).toBeDefined()
		expect(
			(await source.getRepository(Session).findOneByOrFail({ id: sessionId }))
				.focusRating
		).toBe(0)
		const after = await source
			.getRepository(User)
			.findOneByOrFail({ id: ownerId })
		expect([after.totalSessions, after.avgSessionSecs]).toEqual([
			before.totalSessions,
			before.avgSessionSecs
		])
	})
	it('makes identical concurrent retries idempotent but rejects changed duplicate submissions', async () => {
		const results = await Promise.all([
			create({
				sessionId,
				body: 'Understood wave interference clearly',
				focusRating: 0
			}),
			create({
				sessionId,
				body: 'Understood wave interference clearly',
				focusRating: 0
			})
		])
		for (const response of results) {
			expect(response.status).toBe(201)
			expect(response.body.payload.id).toBe(reflectionId)
		}
		await create({
			sessionId,
			body: 'A different reflection body',
			focusRating: 2
		}).expect(409)
		expect(
			(await source.getRepository(Session).findOneByOrFail({ id: sessionId }))
				.focusRating
		).toBe(0)
		expect(await source.getRepository(Reflection).count()).toBe(1)
	})
	it('reads only owned reflections, including lookup by session and filtered pagination', async () => {
		const listed = await api()
			.get('/reflections?keyword=interference&sortBy=createdAt&limit=1')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		expect(listed.body.payload.content[0].id).toBe(reflectionId)
		expect(
			(await read(reflectionId).expect(200)).body.payload.focusRating
		).toBe(0)
		await read(reflectionId, otherToken).expect(404)
		await api()
			.get(`/reflections/session/${sessionId}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		await api()
			.get(`/reflections/session/${sessionId}`)
			.auth(otherToken, { type: 'bearer' })
			.expect(404)
		await api()
			.get(`/reflections/session/${savedId}`)
			.auth(token, { type: 'bearer' })
			.expect(404)
		const foreignList = await api()
			.get('/reflections?keyword=interference')
			.auth(otherToken, { type: 'bearer' })
			.expect(200)
		expect(foreignList.body.payload.count).toBe(0)
		await api()
			.get('/reflections?sortBy=password')
			.auth(token, { type: 'bearer' })
			.expect(400)
	})
	it('allows owned updates and auto-saved sessions while keeping associations immutable', async () => {
		await update(
			reflectionId,
			{ body: 'New but unauthorized content' },
			otherToken
		).expect(404)
		await update(reflectionId, { body: null }).expect(400)
		await update(reflectionId, { body: '   ' }).expect(400)
		await update(reflectionId, { sessionId: savedId }).expect(400)
		const response = await update(reflectionId, {
			body: '  Now I can explain superposition too  ',
			focusRating: 2
		}).expect(200)
		expect(response.body.payload).toMatchObject({
			body: 'Now I can explain superposition too',
			sessionId,
			focusRating: 2
		})
		expect(
			(await source.getRepository(Session).findOneByOrFail({ id: sessionId }))
				.focusRating
		).toBe(2)
		const saved = await create({
			sessionId: savedId,
			body: 'An interrupted session still taught me something'
		}).expect(201)
		expect(saved.body.payload).toMatchObject({
			sessionId: savedId,
			focusRating: null
		})
	})
	it('gates admin actions on corrected permissions, rejects reassignment and deletes only reflection text', async () => {
		await api()
			.get('/admin/reflections')
			.auth(token, { type: 'bearer' })
			.expect(403)
		const wrong = await source
			.getRepository(Permission)
			.save({
				slug: 'admin.topics.update',
				description: 'Wrong permission',
				active: true
			})
		const role = await source
			.getRepository(Role)
			.save({ name: 'reflection-admin', permissions: [wrong] })
		await source
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(ownerId)
			.add(role.id)
		await api()
			.put(`/admin/reflections/${reflectionId}`)
			.auth(token, { type: 'bearer' })
			.send({ body: 'Wrong permission cannot update this' })
			.expect(403)
		const permissions = await source
			.getRepository(Permission)
			.save(
				['read', 'update', 'delete'].map((action) => ({
					slug: `admin.reflection.${action}`,
					description: action,
					active: true
				}))
			)
		await source
			.createQueryBuilder()
			.relation(Role, 'permissions')
			.of(role.id)
			.add(permissions.map((permission) => permission.id))
		const listed = await api()
			.get('/admin/reflections?keyword=superposition')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		expect(listed.body.payload.content[0].userId).toBe(ownerId)
		await api()
			.put(`/admin/reflections/${reflectionId}`)
			.auth(token, { type: 'bearer' })
			.send({ userId: otherId })
			.expect(409)
		await api()
			.put(`/admin/reflections/${reflectionId}`)
			.auth(token, { type: 'bearer' })
			.send({ sessionId: savedId })
			.expect(409)
		const updated = await api()
			.put(`/admin/reflections/${reflectionId}`)
			.auth(token, { type: 'bearer' })
			.send({
				body: 'Administrative correction preserves attribution',
				focusRating: 1
			})
			.expect(200)
		expect(updated.body.payload).toMatchObject({
			sessionId,
			userId: ownerId,
			focusRating: 1
		})
		await api()
			.delete(`/admin/reflections/${reflectionId}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		await read(reflectionId).expect(404)
		expect(
			(await source.getRepository(Session).findOneByOrFail({ id: sessionId }))
				.focusRating
		).toBe(1)
	})
	it('retains database one-to-one enforcement and cascades deletion with the session', async () => {
		await expect(
			source
				.getRepository(Reflection)
				.save({
					userId: ownerId,
					sessionId: savedId,
					body: 'Duplicate should never be inserted'
				})
		).rejects.toMatchObject({ driverError: { code: '23505' } })
		await source.getRepository(Session).delete(savedId)
		expect(
			await source.getRepository(Reflection).countBy({ sessionId: savedId })
		).toBe(0)
	})
})
