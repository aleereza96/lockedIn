import { DataSourceOptions } from 'typeorm'
import { entities } from './entities'
export function databaseOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
	if (env.LOCKEDIN_DESKTOP === '1') {
		if (!env.DB_NAME) throw new Error('Desktop database path required')
		return {
			type: 'better-sqlite3',
			database: env.DB_NAME,
			entities,
			synchronize: false,
			prepareDatabase(db) {
				db.function('library_lower', (text: string) => text.toLowerCase())
				const formats = new Map<string, Intl.DateTimeFormat>()
				db.function('local_day', (zone: string, value: string) => {
					if (!formats.has(zone))
						formats.set(
							zone,
							new Intl.DateTimeFormat('sv-SE', { timeZone: zone })
						)
					return formats
						.get(zone)!
						.format(new Date(value.replace(' ', 'T') + 'Z'))
				})
			}
		}
	}
	return {
		type: 'postgres',
		host: env.DB_HOST,
		port: Number(env.DB_PORT ?? 5432),
		username: env.DB_USER,
		password: env.DB_PASSWORD,
		database: env.DB_NAME,
		entities,
		synchronize: false,
		migrationsRun: false,
		migrations: []
	}
}
