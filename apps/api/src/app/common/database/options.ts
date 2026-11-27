import { DataSourceOptions } from 'typeorm'
import { entities } from './entities'
export function databaseOptions(env: NodeJS.ProcessEnv): DataSourceOptions {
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
