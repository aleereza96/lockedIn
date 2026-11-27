import { applyChangelog } from './sql-changelog'
import 'reflect-metadata'
import { Global, Module } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { DataSource, QueryRunner } from 'typeorm'
import { CacheModule } from '@nestjs/cache-manager'
import { PGlite } from '@electric-sql/pglite'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { AppModule } from '../src/app/app.module'
import { DatabaseModule } from '../src/app/common/database/database.module'
import { CacheManagerModule } from '../src/app/common/cache-manager/cache-manager.module'
import { databaseOptions } from '../src/app/common/database/options'

const dataSource = new DataSource(databaseOptions(process.env))
@Global()
@Module({
	providers: [{ provide: DataSource, useValue: dataSource }],
	exports: [DataSource]
})
class TestDatabaseModule {}
@Module({ imports: [CacheModule.register({ isGlobal: true })] })
class TestCacheModule {}

describe('Backend foundation', () => {
	jest.setTimeout(30000)
	it('resolves every module, repository, mapper and global guard and builds API docs', async () => {
		await (
			dataSource as unknown as { buildMetadatas(): Promise<void> }
		).buildMetadatas()
		const fixture = await Test.createTestingModule({ imports: [AppModule] })
			.overrideModule(DatabaseModule)
			.useModule(TestDatabaseModule)
			.overrideModule(CacheManagerModule)
			.useModule(TestCacheModule)
			.compile()
		const app = fixture.createNestApplication()
		app.useLogger(false)
		try {
			await app.init()
			const docs = SwaggerModule.createDocument(
				app,
				new DocumentBuilder().build()
			)
			expect(docs.paths['/plans']).toBeDefined()
			expect(docs.paths['/sessions/start']).toBeDefined()
			expect(dataSource.entityMetadatas).toHaveLength(13)
		} finally {
			await app.close()
		}
	})
	it('applies, enforces relations, reverts and reapplies the initial PostgreSQL schema', async () => {
		const db = new PGlite()
		const runner = {
			query: (sql: string) => db.exec(sql)
		} as unknown as QueryRunner
		const migration = {
			up: (runner: QueryRunner) => applyChangelog(runner, '001-initial-schema'),
			down: (runner: QueryRunner) =>
				applyChangelog(runner, '001-initial-schema', true)
		}
		try {
			await migration.up(runner)
			const tables = await db.query<{ count: number }>(
				"SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema='public'"
			)
			expect(tables.rows[0].count).toBe(13)
			const defaults = await db.query<{ column_default: string }>(
				"SELECT column_default FROM information_schema.columns WHERE table_name='users' AND column_name='created_at'"
			)
			expect(defaults.rows[0].column_default).toBe('now()')
			const foreignKeys = await db.query<{ count: number }>(
				"SELECT count(*)::int AS count FROM information_schema.table_constraints WHERE constraint_type='FOREIGN KEY' AND table_schema='public'"
			)
			expect(foreignKeys.rows[0].count).toBe(18)
			await expect(
				db.exec(`INSERT INTO topics (label, "userId") VALUES ('Physics', 999)`)
			).rejects.toThrow(/foreign key/)
			await db.exec(
				`INSERT INTO users (username, email, password) VALUES ('learner', 'learner@example.com', 'hash')`
			)
			await db.exec(
				`INSERT INTO topics (label, "userId") VALUES ('Physics', 1)`
			)
			await db.exec(`DELETE FROM users WHERE id=1`)
			const topics = await db.query('SELECT * FROM topics')
			expect(topics.rows).toHaveLength(0)
			await migration.down(runner)
			await migration.up(runner)
		} finally {
			await db.close()
		}
	})
})
