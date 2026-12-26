import 'reflect-metadata'
import { Global, Module } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { DataSource } from 'typeorm'
import { PGlite } from '@electric-sql/pglite'
import { CacheModule } from '@nestjs/cache-manager'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import request from 'supertest'
import { AppModule } from '../src/app/app.module'
import { DatabaseModule } from '../src/app/common/database/database.module'
import { CacheManagerModule } from '../src/app/common/cache-manager/cache-manager.module'
import { LoggerService } from '../src/app/common/logger/logger.service'
import { SessionClock } from '../src/app/modules/sessions/session-clock'
import { pgliteDataSource } from './pglite-data-source'
import { applyChangelog } from './sql-changelog'
export async function backendTest(clock?: { now(): Date }, prefix = '') {
	const db = new PGlite(),
		source = pgliteDataSource(db)
	await source.initialize()
	const runner = source.createQueryRunner()
	try {
		const xml = readFileSync(
			join(__dirname, '../../../database/changelog/db.changelog-master.xml'),
			'utf8'
		)
		for (const match of xml.matchAll(/<include file="([^"]+)\.sql"/g))
			await applyChangelog(runner, match[1])
	} finally {
		await runner.release()
	}
	@Global()
	@Module({
		providers: [{ provide: DataSource, useValue: source }],
		exports: [DataSource]
	})
	class TestDatabaseModule {}
	@Module({ imports: [CacheModule.register({ isGlobal: true })] })
	class TestCacheModule {}
	const builder = Test.createTestingModule({ imports: [AppModule] })
		.overrideModule(DatabaseModule)
		.useModule(TestDatabaseModule)
		.overrideModule(CacheManagerModule)
		.useModule(TestCacheModule)
		.overrideProvider(LoggerService)
		.useValue({ warn: jest.fn(), error: jest.fn() })
	if (clock) builder.overrideProvider(SessionClock).useValue(clock)
	const fixture = await builder.compile(),
		app = fixture.createNestApplication()
	app.useLogger(false)
	if (prefix) app.setGlobalPrefix(prefix)
	await app.init()
	const api = () => request(app.getHttpServer())
	const register = async (name: string) => {
		const response = await api()
			.post(prefix + '/auth/register')
			.send({
				username: name,
				email: `${name}@example.com`,
				password: 'StudyPass123!',
				confirmPassword: 'StudyPass123!'
			})
			.expect(201)
		return {
			id: Number(response.body.payload.user.id),
			token: response.body.payload.token.accessToken as string
		}
	}
	return {
		db,
		source,
		app,
		api,
		register,
		close: async () => {
			await app.close()
			if (source.isInitialized) await source.destroy()
			await db.close()
		}
	}
}
