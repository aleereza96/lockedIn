import { Controller, Get, Inject } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { CACHE_MANAGER } from '@nestjs/cache-manager'
import type { Cache } from 'cache-manager'
import { Public } from './common/decorators/public.decorator'
@Controller('health')
export class HealthController {
	constructor(
		private readonly database: DataSource,
		@Inject(CACHE_MANAGER) private readonly cache: Cache
	) {}
	@Get()
	@Public()
	async check() {
		await this.database.query('SELECT 1')
		await this.cache.stores[0].get('__lockedin_health__')
		return { status: 'ok' }
	}
}
