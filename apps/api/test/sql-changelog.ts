import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Exercise the canonical SQL files; Liquibase tracking is verified by the container smoke test.
export async function applyChangelog(
	runner: { query(sql: string): Promise<unknown> },
	name: string,
	rollback = false
): Promise<void> {
	const text = readFileSync(
		join(__dirname, '../../../database/changelog', `${name}.sql`),
		'utf8'
	)
	const lines = text.split('\n')
	const sql = rollback
		? lines
				.filter((line) => line.startsWith('--rollback '))
				.map((line) => line.slice('--rollback '.length))
				.join('\n')
		: lines.filter((line) => !line.startsWith('--')).join('\n')
	await runner.query(sql)
}
