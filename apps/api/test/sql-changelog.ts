import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { QueryRunner } from 'typeorm'

// Exercise the canonical SQL files; Liquibase tracking is verified by the container smoke test.
export async function applyChangelog(
	runner: Pick<QueryRunner, 'query'>,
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
