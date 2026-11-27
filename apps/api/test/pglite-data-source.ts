import { EventEmitter } from 'node:events'
import { PGlite } from '@electric-sql/pglite'
import { DataSource } from 'typeorm'
import { databaseOptions } from '../src/app/common/database/options'

// Run the actual PostgreSQL repositories against embedded PostgreSQL, without sockets.
export function pgliteDataSource(db: PGlite): DataSource {
	class Pool extends EventEmitter {
		private tail: Promise<void> = Promise.resolve()
		connect(
			callback: (
				error: unknown,
				connection: unknown,
				release: () => void
			) => void
		) {
			const previous = this.tail
			let release!: () => void
			this.tail = new Promise<void>((resolve) => {
				release = resolve
			})
			void previous.then(() => {
				const client = new EventEmitter() as EventEmitter & {
					query: (sql: string, params?: unknown[]) => Promise<unknown>
				}
				client.query = async (sql, params) => {
					const results = params?.length
						? [await db.query(sql, params)]
						: await db.exec(sql)
					const result = results[results.length - 1]
					return {
						rows: result?.rows ?? [],
						rowCount: result?.affectedRows ?? result?.rows.length ?? 0,
						command: sql.trim().split(/\s+/)[0].toUpperCase()
					}
				}
				callback(null, client, release)
			})
		}
		end(callback: (error?: unknown) => void) {
			callback()
		}
	}
	return new DataSource({
		...databaseOptions(process.env),
		driver: { Pool },
		migrations: [],
		logging: false
	})
}
