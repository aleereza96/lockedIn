import { PGlite } from '@electric-sql/pglite'
import { applyChangelog } from './sql-changelog'
import verify from '../../../database/sync-contract.cjs'

it.each([false, true])(
	'PostgreSQL sync upgrade, populated=%s',
	async (populated) => {
		const db = new PGlite()
		const runner = { query: (sql: string) => db.exec(sql) }
		const upgrade = () => applyChangelog(runner, '006-sync-metadata')
		try {
			for (const file of [
				'001-initial-schema',
				'002-edge-constraints',
				'003-session-lifecycle',
				'004-progression-settings',
				'005-account-recovery'
			])
				await applyChangelog(runner, file)
			await verify({
				populated,
				exec: (sql: string) => db.exec(sql),
				rows: async (sql: string) => (await db.query(sql)).rows,
				upgrade
			})
			await applyChangelog(runner, '006-sync-metadata', true)
			await upgrade()
		} finally {
			await db.close()
		}
	},
	30000
)
