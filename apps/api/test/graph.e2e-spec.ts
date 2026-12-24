import { applyChangelog } from './sql-changelog'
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
import { pgliteDataSource } from './pglite-data-source'
import { User } from '../src/app/modules/users/entities/user.entity'
import { Topic } from '../src/app/modules/topics/entities/topic.entity'
import { Edge } from '../src/app/modules/edges/entities/edge.entity'
import { Session } from '../src/app/modules/sessions/entities/session.entity'
import { SessionStatus } from '../src/app/modules/sessions/sessions.types'
import { Permission } from '../src/app/modules/permissions/permission.entity'
import { Role } from '../src/app/modules/roles/role.entity'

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

describe('Topics and edges API', () => {
	jest.setTimeout(30000)
	let app: INestApplication
	let token: string, otherToken: string
	let ownerId: number, otherId: number
	let root: number, child: number, leaf: number, otherTopic: number
	let connection: number
	const api = () => request(app.getHttpServer())
	const auth = () => ({ type: 'bearer' as const })
	beforeAll(async () => {
		await source.initialize()
		const runner = source.createQueryRunner()
		try {
			await applyChangelog(runner, '001-initial-schema')
			await applyChangelog(runner, '005-account-recovery')
			await applyChangelog(runner, '006-sync-metadata')
			await applyChangelog(runner, '002-edge-constraints')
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
		for (const name of ['owner', 'other']) {
			const response = await api()
				.post('/auth/register')
				.send({
					username: name,
					email: `${name}@example.com`,
					password: 'StudyPass123!',
					confirmPassword: 'StudyPass123!'
				})
				.expect(201)
			if (name === 'owner') {
				token = response.body.payload.token.accessToken
				ownerId = Number(response.body.payload.user.id)
			} else {
				otherToken = response.body.payload.token.accessToken
				otherId = Number(response.body.payload.user.id)
			}
		}
	})
	afterAll(async () => {
		if (app) await app.close()
		if (source.isInitialized) await source.destroy()
		await db.close()
	})
	it('requires authentication and validates labels, colors, ownership fields and parent IDs', async () => {
		await api().get('/topics').expect(401)
		await api().get('/edges').expect(401)
		for (const dto of [
			{ label: '   ' },
			{ label: null },
			{ label: 'A', color: 'purple' },
			{ label: 'A', parentId: 1.5 },
			{ label: 'A', parentId: -1 },
			{ label: 'A', userId: otherId }
		]) {
			await api().post('/topics').auth(token, auth()).send(dto).expect(400)
		}
		for (const id of ['not-a-number', '0', '-1', '2147483648']) {
			await api().get(`/topics/${id}`).auth(token, auth()).expect(400)
			await api().get(`/edges/${id}`).auth(token, auth()).expect(400)
		}
	})
	it('creates and edits hierarchical topics with numeric IDs, trimmed labels and explicit null clearing', async () => {
		const response = await api()
			.post('/topics')
			.auth(token, auth())
			.send({ label: '  Physics  ', color: '#7C6FE8' })
			.expect(201)
		root = response.body.payload.id
		expect(typeof root).toBe('number')
		expect(response.body.payload).toMatchObject({
			label: 'Physics',
			parentId: null,
			sessionCount: 0,
			totalFocusSecs: 0
		})
		expect(response.body.payload.userId).toBeUndefined()
		expect(response.body.payload.createdAt).toBeDefined()
		child = (
			await api()
				.post('/topics')
				.auth(token, auth())
				.send({ label: 'Waves', parentId: root })
				.expect(201)
		).body.payload.id
		leaf = (
			await api()
				.post('/topics')
				.auth(token, auth())
				.send({ label: 'Interference', parentId: child })
				.expect(201)
		).body.payload.id
		otherTopic = (
			await api()
				.post('/topics')
				.auth(otherToken, auth())
				.send({ label: 'Physics private' })
				.expect(201)
		).body.payload.id
		await api()
			.put(`/topics/${root}`)
			.auth(token, auth())
			.send({ label: null })
			.expect(400)
		const updated = await api()
			.put(`/topics/${root}`)
			.auth(token, auth())
			.send({ color: null, label: 'Classical Physics' })
			.expect(200)
		expect(updated.body.payload.color).toBeNull()
		await api()
			.put(`/topics/${leaf}`)
			.auth(token, auth())
			.send({ parentId: null })
			.expect(200)
		await api()
			.put(`/topics/${leaf}`)
			.auth(token, auth())
			.send({ parentId: child })
			.expect(200)
	})
	it('isolates reads, keyword searches and all topic writes by owner', async () => {
		const list = await api()
			.get('/topics?keyword=Physics&sortBy=label&limit=1')
			.auth(token, auth())
			.expect(200)
		expect(list.body.payload.count).toBe(1)
		expect(list.body.payload.content[0].id).toBe(root)
		await api().get('/topics?sortBy=password').auth(token, auth()).expect(400)
		await api().get('/topics?limit=101').auth(token, auth()).expect(400)
		for (const id of [otherTopic, 999999]) {
			await api().get(`/topics/${id}`).auth(token, auth()).expect(404)
			await api()
				.put(`/topics/${id}`)
				.auth(token, auth())
				.send({ label: 'Hijacked' })
				.expect(404)
			await api().delete(`/topics/${id}`).auth(token, auth()).expect(404)
			await api()
				.post('/topics')
				.auth(token, auth())
				.send({ label: 'Invalid parent', parentId: id })
				.expect(404)
			await api()
				.put(`/topics/${child}`)
				.auth(token, auth())
				.send({ parentId: id })
				.expect(404)
		}
		expect(
			(await source.getRepository(Topic).findOneByOrFail({ id: child }))
				.parentId
		).toBe(root)
	})
	it('rejects self-parenting and ancestor cycles without changing the hierarchy', async () => {
		await api()
			.put(`/topics/${root}`)
			.auth(token, auth())
			.send({ parentId: root })
			.expect(400)
		await api()
			.put(`/topics/${root}`)
			.auth(token, auth())
			.send({ parentId: leaf })
			.expect(400)
		expect(
			(await source.getRepository(Topic).findOneByOrFail({ id: root })).parentId
		).toBeNull()
	})
	it('counts only logged sessions and sums net focus time in detail and list responses', async () => {
		const repository = source.getRepository(Session)
		for (const [status, seconds] of [
			[SessionStatus.COMPLETED, 600],
			[SessionStatus.SAVED, 300],
			[SessionStatus.ACTIVE, 200]
		] as const) {
			await repository.save({
				topicId: root,
				userId: ownerId,
				startedAt: new Date(),
				targetSecs: 600,
				status,
				netFocusSecs: seconds
			})
		}
		const detail = await api()
			.get(`/topics/${root}`)
			.auth(token, auth())
			.expect(200)
		expect(detail.body.payload).toMatchObject({
			sessionCount: 2,
			totalFocusSecs: 900
		})
		const list = await api()
			.get('/topics?keyword=Classical')
			.auth(token, auth())
			.expect(200)
		expect(list.body.payload.content[0]).toMatchObject({
			sessionCount: 2,
			totalFocusSecs: 900
		})
		const edited = await api()
			.put(`/topics/${root}`)
			.auth(token, auth())
			.send({ color: '#123456' })
			.expect(200)
		expect(edited.body.payload).toMatchObject({
			sessionCount: 2,
			totalFocusSecs: 900
		})
	})
	it('creates directed edges and rejects cross-owner endpoints, self-edges and duplicates', async () => {
		for (const dto of [
			{ fromTopicId: root, toTopicId: root },
			{ fromTopicId: root, toTopicId: null },
			{ fromTopicId: root, toTopicId: child, userId: otherId }
		]) {
			await api().post('/edges').auth(token, auth()).send(dto).expect(400)
		}
		for (const id of [otherTopic, 999999])
			await api()
				.post('/edges')
				.auth(token, auth())
				.send({ fromTopicId: root, toTopicId: id })
				.expect(404)
		const response = await api()
			.post('/edges')
			.auth(token, auth())
			.send({ fromTopicId: root, toTopicId: child })
			.expect(201)
		connection = response.body.payload.id
		expect(response.body.payload).toMatchObject({
			fromTopicId: root,
			toTopicId: child
		})
		expect(typeof connection).toBe('number')
		expect(response.body.payload.userId).toBeUndefined()
		await api()
			.post('/edges')
			.auth(token, auth())
			.send({ fromTopicId: root, toTopicId: child })
			.expect(409)
		await api()
			.post('/edges')
			.auth(token, auth())
			.send({ fromTopicId: child, toTopicId: root })
			.expect(201)
		await expect(
			source
				.getRepository(Edge)
				.save({ userId: ownerId, fromTopicId: root, toTopicId: child })
		).rejects.toMatchObject({ driverError: { code: '23505' } })
		await expect(
			source
				.getRepository(Edge)
				.save({ userId: ownerId, fromTopicId: leaf, toTopicId: leaf })
		).rejects.toMatchObject({ driverError: { code: '23514' } })
	})
	it('isolates edge listing and CRUD, and validates partial endpoint updates', async () => {
		const listed = await api()
			.get('/edges')
			.auth(otherToken, auth())
			.expect(200)
		expect(listed.body.payload.count).toBe(0)
		await api().get(`/edges/${connection}`).auth(otherToken, auth()).expect(404)
		await api()
			.put(`/edges/${connection}`)
			.auth(otherToken, auth())
			.send({ toTopicId: otherTopic })
			.expect(404)
		await api()
			.delete(`/edges/${connection}`)
			.auth(otherToken, auth())
			.expect(404)
		await api()
			.put(`/edges/${connection}`)
			.auth(token, auth())
			.send({ toTopicId: otherTopic })
			.expect(404)
		await api()
			.put(`/edges/${connection}`)
			.auth(token, auth())
			.send({ toTopicId: root })
			.expect(400)
		await api()
			.put(`/edges/${connection}`)
			.auth(token, auth())
			.send({ fromTopicId: child, toTopicId: root })
			.expect(409)
		await api()
			.put(`/edges/${connection}`)
			.auth(token, auth())
			.send({ toTopicId: leaf })
			.expect(200)
		const detail = await api()
			.get(`/edges/${connection}`)
			.auth(token, auth())
			.expect(200)
		expect(detail.body.payload).toMatchObject({
			fromTopicId: root,
			toTopicId: leaf
		})
		await api().delete(`/edges/${connection}`).auth(token, auth()).expect(200)
		await api().get(`/edges/${connection}`).auth(token, auth()).expect(404)
	})
	it('enforces topic admin permissions and keeps ownership fixed', async () => {
		await api().get('/admin/topics').auth(token, auth()).expect(403)
		const permissions = await source.getRepository(Permission).save(
			['create', 'read', 'update', 'delete'].map((action) => ({
				slug: `admin.topics.${action}`,
				description: action,
				active: true
			}))
		)
		const role = await source
			.getRepository(Role)
			.save({ name: 'graph-admin', permissions })
		await source
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(ownerId)
			.add(role.id)
		await api()
			.post('/admin/topics')
			.auth(token, auth())
			.send({ label: 'Invalid owner', userId: 999999 })
			.expect(404)
		const created = await api()
			.post('/admin/topics')
			.auth(token, auth())
			.send({ label: 'Admin-created', userId: otherId, parentId: otherTopic })
			.expect(201)
		const id = created.body.payload.id
		expect(created.body.payload).toMatchObject({
			userId: otherId,
			parentId: otherTopic
		})
		await api()
			.put(`/admin/topics/${id}`)
			.auth(token, auth())
			.send({ label: 'Updated' })
			.expect(200)
		await api()
			.put(`/admin/topics/${id}`)
			.auth(token, auth())
			.send({ userId: ownerId })
			.expect(409)
		await api()
			.put(`/admin/topics/${id}`)
			.auth(token, auth())
			.send({ parentId: root })
			.expect(404)
		const listed = await api()
			.get('/admin/topics?keyword=Updated')
			.auth(token, auth())
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		expect(listed.body.payload.content[0].userId).toBe(otherId)
		await api().get(`/admin/topics/${id}`).auth(token, auth()).expect(200)
		await api().delete(`/admin/topics/${id}`).auth(token, auth()).expect(200)
		await api().get(`/admin/topics/${id}`).auth(token, auth()).expect(404)
	})
	it('handles concurrent graph edits without creating hierarchy cycles or duplicate edges', async () => {
		const a = (
			await api()
				.post('/topics')
				.auth(token, auth())
				.send({ label: 'A' })
				.expect(201)
		).body.payload.id
		const b = (
			await api()
				.post('/topics')
				.auth(token, auth())
				.send({ label: 'B' })
				.expect(201)
		).body.payload.id
		const reparent = await Promise.all([
			api().put(`/topics/${a}`).auth(token, auth()).send({ parentId: b }),
			api().put(`/topics/${b}`).auth(token, auth()).send({ parentId: a })
		])
		expect(reparent.map((result) => result.status).sort()).toEqual([200, 400])
		const edges = await Promise.all([
			api()
				.post('/edges')
				.auth(token, auth())
				.send({ fromTopicId: a, toTopicId: b }),
			api()
				.post('/edges')
				.auth(token, auth())
				.send({ fromTopicId: a, toTopicId: b })
		])
		expect(edges.map((result) => result.status).sort()).toEqual([201, 409])
	})
	it('detaches children and cascades edges and session records when a topic is deleted', async () => {
		const sessions = await source
			.getRepository(Session)
			.findBy({ topicId: root })
		const sessionId = sessions[0].id
		await source.query(
			'INSERT INTO reflections ("sessionId", "userId", body) VALUES ($1, $2, $3)',
			[sessionId, ownerId, 'Learned waves']
		)
		await source.query(
			'INSERT INTO dump_items ("sessionId", "userId", body, type) VALUES ($1, $2, $3, $4)',
			[sessionId, ownerId, 'Later', 'save']
		)
		await source.query(
			'INSERT INTO session_pauses ("sessionId", paused_at) VALUES ($1, now())',
			[sessionId]
		)
		await api().delete(`/topics/${root}`).auth(token, auth()).expect(200)
		expect(
			(await source.getRepository(Topic).findOneByOrFail({ id: child }))
				.parentId
		).toBeNull()
		expect(await source.getRepository(Session).countBy({ topicId: root })).toBe(
			0
		)
		expect(
			await source.query(
				'SELECT id FROM edges WHERE from_topic_id=$1 OR to_topic_id=$1',
				[root]
			)
		).toHaveLength(0)
		for (const table of ['reflections', 'dump_items', 'session_pauses'])
			expect(
				await source.query(`SELECT id FROM ${table} WHERE "sessionId"=$1`, [
					sessionId
				])
			).toHaveLength(0)
		await api()
			.get(`/topics/${otherTopic}`)
			.auth(otherToken, auth())
			.expect(200)
	})
	it('reverts and reapplies edge constraints without deleting graph data', async () => {
		const runner = source.createQueryRunner()
		try {
			const before = await source.getRepository(Edge).count()
			const migration = {
				up: () => applyChangelog(runner, '002-edge-constraints'),
				down: () => applyChangelog(runner, '002-edge-constraints', true)
			}
			await migration.down()
			await migration.up()
			const rows = await runner.query(
				'SELECT count(*)::int AS count FROM edges'
			)
			expect(rows[0].count).toBe(before)
		} finally {
			await runner.release()
		}
	})
})
