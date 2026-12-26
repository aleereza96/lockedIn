import { applyChangelog } from './sql-changelog'
import { LoggerService } from '../src/app/common/logger/logger.service'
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
import { seedPlans } from '../src/app/common/database/seed-plans'
import { pgliteDataSource } from './pglite-data-source'
import { User } from '../src/app/modules/users/entities/user.entity'
import { Plan } from '../src/app/modules/plans/entities/plan.entity'
import { Permission } from '../src/app/modules/permissions/permission.entity'
import { Role } from '../src/app/modules/roles/role.entity'
import { UsersService } from '../src/app/modules/users/users.service'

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

describe('Accounts and plans API', () => {
	jest.setTimeout(30000)
	let app: INestApplication
	let token: string
	let userId: number
	let growthId: number
	let businessId: number
	const credentials = {
		username: 'Learner',
		email: 'LEARNER@example.com',
		password: 'StudyPass123!',
		confirmPassword: 'StudyPass123!'
	}
	const api = () => request(app.getHttpServer())
	beforeAll(async () => {
		await source.initialize()
		const runner = source.createQueryRunner()
		try {
			await applyChangelog(runner, '001-initial-schema')
			await applyChangelog(runner, '005-account-recovery')
			await applyChangelog(runner, '006-sync-metadata')
		} finally {
			await runner.release()
		}
		await seedPlans(source)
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
		growthId = (
			await source.getRepository(Plan).findOneByOrFail({ name: 'growth' })
		).id
		businessId = (
			await source.getRepository(Plan).findOneByOrFail({ name: 'business' })
		).id
	})
	afterAll(async () => {
		if (app) await app.close()
		if (source.isInitialized) await source.destroy()
		await db.close()
	})
	it('validates registration, normalizes identity and stores only a password hash', async () => {
		await api()
			.post('/auth/register')
			.send({ ...credentials, email: 'invalid' })
			.expect(400)
		await api()
			.post('/auth/register')
			.send({ ...credentials, confirmPassword: 'wrong' })
			.expect(400)
		await api()
			.post('/auth/register')
			.send({ ...credentials, roles: ['admin'] })
			.expect(400)
		const response = await api()
			.post('/auth/register')
			.send(credentials)
			.expect(201)
		token = response.body.payload.token.accessToken
		userId = Number(response.body.payload.user.id)
		expect(response.body.payload.user).toMatchObject({
			username: 'learner',
			email: 'learner@example.com',
			plan: null,
			totalSessions: 0
		})
		expect(JSON.stringify(response.body)).not.toContain(credentials.password)
		const user = await source
			.getRepository(User)
			.createQueryBuilder('user')
			.addSelect('user.password')
			.where('user.id = :id', { id: userId })
			.getOneOrFail()
		expect(user.password).toMatch(/^\$2/)
		expect(user.profileId).not.toBeNull()
	})
	it('rejects duplicate usernames and emails without orphaning profiles', async () => {
		const before = await source.query('SELECT count(*) AS count FROM profile')
		await api()
			.post('/auth/register')
			.send({ ...credentials, email: 'other@example.com' })
			.expect(409)
		await api()
			.post('/auth/register')
			.send({ ...credentials, username: 'other' })
			.expect(409)
		expect(await source.query('SELECT count(*) AS count FROM profile')).toEqual(
			before
		)
	})
	it('supports username/email login and gives the same failure for unknown users and bad passwords', async () => {
		// The separate desktop smoke profile uses this email and a different password.
		await api()
			.post('/auth/login')
			.send({ username: credentials.email, password: 'Testing!123' })
			.expect(401)
		const missing = await api()
			.post('/auth/login')
			.send({ username: 'missing', password: 'wrong' })
			.expect(401)
		const wrong = await api()
			.post('/auth/login')
			.send({ username: 'learner', password: 'wrong' })
			.expect(401)
		expect(missing.body.message).toEqual(wrong.body.message)
		await api()
			.post('/auth/login')
			.send({ username: 'learner', password: credentials.password })
			.expect(201)
		await api()
			.post('/auth/login')
			.send({ username: 'LEARNER@example.com', password: credentials.password })
			.expect(201)
		await api().get('/auth/me').expect(401)
		await api().get('/auth/me').auth(token, { type: 'bearer' }).expect(200)
	})
	it('lists, filters and selects plans while preserving established study history', async () => {
		const listed = await api()
			.get('/plans?keyword=Growth&sortBy=name&limit=1')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		expect(listed.body.payload.content[0]).toMatchObject({
			id: growthId,
			defaultSessionSecs: 600
		})
		expect(listed.body.payload.content[0].users).toBeUndefined()
		await api()
			.get('/plans?sortBy=password')
			.auth(token, { type: 'bearer' })
			.expect(400)
		await api()
			.post('/plans/not-an-id')
			.auth(token, { type: 'bearer' })
			.expect(400)
		await api().post('/plans/99999').auth(token, { type: 'bearer' }).expect(404)
		await api()
			.post(`/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		expect(
			await source.getRepository(User).findOneByOrFail({ id: userId })
		).toMatchObject({ planId: growthId, avgSessionSecs: 600 })
		await api()
			.post(`/plans/${businessId}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		expect(
			await source.getRepository(User).findOneByOrFail({ id: userId })
		).toMatchObject({ avgSessionSecs: 0 })
		await source
			.getRepository(User)
			.update(userId, { avgSessionSecs: 1200, totalSessions: 4 })
		await api()
			.post(`/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		expect(
			await source.getRepository(User).findOneByOrFail({ id: userId })
		).toMatchObject({ avgSessionSecs: 1200, totalSessions: 4 })
	})
	it('denies admin writes without permissions and ignores inactive grants', async () => {
		await api()
			.delete(`/admin/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(403)
		const permission = await source.getRepository(Permission).save({
			slug: 'admin.plans.delete',
			description: 'Delete plans',
			active: false
		})
		const role = await source
			.getRepository(Role)
			.save({ name: 'test-admin', permissions: [permission] })
		await source
			.createQueryBuilder()
			.relation(User, 'roles')
			.of(userId)
			.add(role.id)
		await api()
			.delete(`/admin/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(403)
		await source
			.getRepository(Permission)
			.update(permission.id, { active: true })
		await api()
			.delete(`/admin/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(409)
	})
	it('creates, updates, lists and deletes admin plans with validation and duplicate handling', async () => {
		const role = await source.getRepository(Role).findOneOrFail({
			where: { name: 'test-admin' },
			relations: { permissions: true }
		})
		const permissions = await source.getRepository(Permission).save(
			['create', 'read', 'update'].map((action) => ({
				slug: `admin.plans.${action}`,
				description: action,
				active: true
			}))
		)
		await source
			.createQueryBuilder()
			.relation(Role, 'permissions')
			.of(role.id)
			.add(permissions.map((permission) => permission.id))
		const draft = {
			name: 'custom',
			displayName: 'Custom',
			description: 'A custom plan',
			defaultSessionSecs: null,
			escalationEnabled: false
		}
		await api()
			.post('/admin/plans')
			.auth(token, { type: 'bearer' })
			.send({ ...draft, defaultSessionSecs: -1 })
			.expect(400)
		await api()
			.post('/admin/plans')
			.auth(token, { type: 'bearer' })
			.send({ ...draft, escalationEnabled: true })
			.expect(400)
		const created = await api()
			.post('/admin/plans')
			.auth(token, { type: 'bearer' })
			.send(draft)
			.expect(201)
		const id = created.body.payload.id
		expect(typeof id).toBe('number')
		expect(created.body.payload).toMatchObject({
			name: 'custom',
			defaultSessionSecs: null
		})
		await api()
			.post('/admin/plans')
			.auth(token, { type: 'bearer' })
			.send(draft)
			.expect(409)
		await api()
			.put(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.send({ name: null })
			.expect(400)
		await api()
			.put(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.send({
				defaultSessionSecs: 900,
				escalationEnabled: true,
				escalationMinSessions: 3,
				escalationStepPercent: 25,
				escalationCeilingSecs: 1800
			})
			.expect(200)
		await api()
			.put(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.send({ escalationMinSessions: null })
			.expect(400)
		await api()
			.put(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.send({ defaultSessionSecs: 3600 })
			.expect(400)
		const listed = await api()
			.get('/admin/plans?keyword=custom')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(listed.body.payload.count).toBe(1)
		await api()
			.delete(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.expect(200)
		await api()
			.get(`/admin/plans/${id}`)
			.auth(token, { type: 'bearer' })
			.expect(404)
	})
	it('seeds idempotently without overwriting admin changes', async () => {
		await source
			.getRepository(Plan)
			.update(growthId, { displayName: 'Customized Growth' })
		await seedPlans(source)
		expect(await source.getRepository(Plan).count()).toBe(2)
		expect(
			(await source.getRepository(Plan).findOneByOrFail({ id: growthId }))
				.displayName
		).toBe('Customized Growth')
	})
	it('gates admin user profile and role metadata independently', async () => {
		const role = await source.getRepository(Role).findOneByOrFail({
			name: 'test-admin'
		})
		const permissionRepository = source.getRepository(Permission)
		const permissions = await permissionRepository.save([
			{
				slug: 'admin.users.read',
				description: 'Find users',
				active: true
			},
			{
				slug: 'admin.roles.read',
				description: 'Read roles',
				active: false
			},
			{
				slug: 'admin.profiles.read',
				description: 'Read profiles',
				active: false
			}
		])
		await source
			.createQueryBuilder()
			.relation(Role, 'permissions')
			.of(role.id)
			.add(permissions.map(({ id }) => id))

		const readDetail = async () => {
			const response = await api()
				.get(`/admin/users/${userId}`)
				.auth(token, { type: 'bearer' })
				.expect(200)
			return response.body.payload
		}
		const usersOnly = await readDetail()
		expect(usersOnly.username).toBe('learner')
		expect(usersOnly).not.toHaveProperty('profileId')
		expect(usersOnly).not.toHaveProperty('roles')

		await permissionRepository.update(permissions[1].id, { active: true })
		const withRoles = await readDetail()
		expect(withRoles.roles).toEqual([{ id: String(role.id), name: role.name }])
		expect(withRoles).not.toHaveProperty('profileId')

		await permissionRepository.update(permissions[1].id, { active: false })
		await permissionRepository.update(permissions[2].id, { active: true })
		const withProfile = await readDetail()
		const user = await source
			.getRepository(User)
			.findOneByOrFail({ id: userId })
		expect(withProfile.profileId).toBe(user.profileId)
		expect(withProfile).not.toHaveProperty('roles')

		const me = await api()
			.get('/auth/me')
			.auth(token, { type: 'bearer' })
			.expect(200)
		expect(me.body.payload).not.toHaveProperty('profileId')
		expect(me.body.payload).not.toHaveProperty('roles')
	})
	it('keeps tokens valid across username changes and revokes only the logged-out token', async () => {
		const second = await api()
			.post('/auth/login')
			.send({ username: 'learner', password: credentials.password })
			.expect(201)
		const secondToken = second.body.payload.token.accessToken
		expect(secondToken).not.toBe(token)
		await app.get(UsersService).update(userId, { username: 'renamed' })
		await api().get('/auth/me').auth(token, { type: 'bearer' }).expect(200)
		await api().post('/auth/logout').auth(token, { type: 'bearer' }).expect(201)
		await api().get('/auth/me').auth(token, { type: 'bearer' }).expect(401)
		await api()
			.get('/auth/me')
			.auth(secondToken, { type: 'bearer' })
			.expect(200)
		token = secondToken
	})
	it('deletes the account, its profile and assignments atomically and invalidates its tokens', async () => {
		const user = await source
			.getRepository(User)
			.findOneByOrFail({ id: userId })
		await app.get(UsersService).remove(userId)
		expect(
			await source.query('SELECT id FROM profile WHERE id=$1', [user.profileId])
		).toHaveLength(0)
		await api().get('/auth/me').auth(token, { type: 'bearer' }).expect(401)
	})
})
