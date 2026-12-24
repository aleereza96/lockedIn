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
import { Plan } from '../src/app/modules/plans/entities/plan.entity'
import { ProgressionSettings } from '../src/app/modules/progression/progression-settings.entity'
import { pgliteDataSource } from './pglite-data-source'
import { applyChangelog } from './sql-changelog'
import { seedPlans } from '../src/app/common/database/seed-plans'
const db = new PGlite(),
	source = pgliteDataSource(db)
@Global()
@Module({
	providers: [{ provide: DataSource, useValue: source }],
	exports: [DataSource]
})
class TestDatabaseModule {}
@Module({ imports: [CacheModule.register({ isGlobal: true })] })
class TestCacheModule {}
describe('Progression suggestions', () => {
	jest.setTimeout(30000)
	let app: INestApplication,
		token: string,
		otherToken: string,
		ownerId: number,
		otherId: number,
		topicId: number,
		growthId: number,
		businessId: number
	const api = () => request(app.getHttpServer())
	const suggestion = () =>
		api().get('/progression/suggestion').auth(token, { type: 'bearer' })
	const settings = (value: unknown, bearer = token) =>
		api()
			.put('/progression/settings')
			.auth(bearer, { type: 'bearer' })
			.send({ escalationEnabled: value })
	beforeAll(async () => {
		await source.initialize()
		const runner = source.createQueryRunner()
		try {
			for (const name of [
				'001-initial-schema',
				'002-edge-constraints',
				'003-session-lifecycle',
				'004-progression-settings',
				'005-account-recovery',
				'006-sync-metadata'
			])
				await applyChangelog(runner, name)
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
		for (const name of ['progress_owner', 'progress_other']) {
			const r = await api()
				.post('/auth/register')
				.send({
					username: name,
					email: `${name}@example.com`,
					password: 'StudyPass123!',
					confirmPassword: 'StudyPass123!'
				})
				.expect(201)
			if (name === 'progress_owner') {
				token = r.body.payload.token.accessToken
				ownerId = Number(r.body.payload.user.id)
			} else {
				otherToken = r.body.payload.token.accessToken
				otherId = Number(r.body.payload.user.id)
			}
		}
		topicId = (
			await api()
				.post('/topics')
				.auth(token, { type: 'bearer' })
				.send({ label: 'Study' })
				.expect(201)
		).body.payload.id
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
	it('requires authentication and a selected plan, and validates override input', async () => {
		await api().get('/progression/suggestion').expect(401)
		expect((await suggestion().expect(200)).body.payload.reason).toBe('no_plan')
		await settings(true).expect(409)
		await api()
			.post(`/plans/${growthId}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		await settings('true').expect(400)
		await api()
			.put('/progression/settings')
			.auth(token, { type: 'bearer' })
			.send({})
			.expect(400)
		await api()
			.put('/progression/settings')
			.auth(token, { type: 'bearer' })
			.send({ escalationEnabled: true, userId: otherId })
			.expect(400)
	})
	it('waits for enough logged sessions before suggesting a 25 percent increase', async () => {
		expect((await suggestion().expect(200)).body.payload.reason).toBe(
			'insufficient_history'
		)
		for (let i = 0; i < 3; i++)
			await source
				.getRepository(Session)
				.save({
					userId: ownerId,
					topicId,
					startedAt: new Date(Date.now() - 600000),
					endedAt: new Date(Date.now() + i),
					status: SessionStatus.COMPLETED,
					targetSecs: 600,
					netFocusSecs: 600,
					durationSecs: 600
				})
		expect((await suggestion().expect(200)).body.payload).toMatchObject({
			eligible: true,
			suggestedTargetSecs: 750,
			currentAverageSecs: 600,
			currentTargetSecs: 600
		})
		expect(
			(await suggestion().expect(200)).body.payload.suggestedTargetSecs
		).toBe(750)
	})
	it('stays quiet after short sessions and respects configured ceilings', async () => {
		await source
			.getRepository(Session)
			.save({
				userId: ownerId,
				topicId,
				startedAt: new Date(Date.now() - 100000),
				endedAt: new Date(Date.now() + 100),
				status: SessionStatus.SAVED,
				targetSecs: 600,
				netFocusSecs: 100,
				durationSecs: 100
			})
		expect((await suggestion().expect(200)).body.payload).toMatchObject({
			eligible: false,
			reason: 'recent_sessions_short',
			suggestedTargetSecs: null
		})
		await source
			.getRepository(Session)
			.delete({ userId: ownerId, status: SessionStatus.SAVED })
		await source
			.getRepository(Plan)
			.update(growthId, { escalationCeilingSecs: 650 })
		expect(
			(await suggestion().expect(200)).body.payload.suggestedTargetSecs
		).toBe(650)
		await source
			.getRepository(Plan)
			.update(growthId, { escalationCeilingSecs: 600 })
		expect((await suggestion().expect(200)).body.payload.reason).toBe(
			'ceiling_reached'
		)
		await source
			.getRepository(Plan)
			.update(growthId, { escalationCeilingSecs: null })
	})
	it('persists overrides per user and lets business users opt in', async () => {
		expect((await settings(false).expect(200)).body.payload).toEqual({
			enabled: false,
			override: false
		})
		expect((await suggestion().expect(200)).body.payload.reason).toBe(
			'disabled'
		)
		await settings(null).expect(200)
		expect((await suggestion().expect(200)).body.payload.eligible).toBe(true)
		await api()
			.post(`/plans/${businessId}`)
			.auth(token, { type: 'bearer' })
			.expect(201)
		expect((await suggestion().expect(200)).body.payload.reason).toBe(
			'disabled'
		)
		await settings(true).expect(200)
		expect(
			(await suggestion().expect(200)).body.payload.suggestedTargetSecs
		).toBe(750)
		await api()
			.post(`/plans/${growthId}`)
			.auth(otherToken, { type: 'bearer' })
			.expect(201)
		const other = await api()
			.get('/progression/settings')
			.auth(otherToken, { type: 'bearer' })
			.expect(200)
		expect(other.body.payload).toEqual({ enabled: true, override: null })
		expect(await source.getRepository(ProgressionSettings).count()).toBe(1)
	})
	it('does not suggest during an active session and cleans up settings on account deletion', async () => {
		await api()
			.post('/sessions/start')
			.auth(token, { type: 'bearer' })
			.send({ topicId, targetSecs: 600 })
			.expect(201)
		expect((await suggestion().expect(200)).body.payload.reason).toBe(
			'active_session'
		)
		await source.getRepository(User).delete(ownerId)
		expect(await source.getRepository(ProgressionSettings).count()).toBe(0)
		await suggestion().expect(401)
	})
	it('reverts and reapplies the preference table changeset', async () => {
		const runner = source.createQueryRunner()
		try {
			await applyChangelog(runner, '004-progression-settings', true)
			await applyChangelog(runner, '004-progression-settings')
		} finally {
			await runner.release()
		}
	})
})
