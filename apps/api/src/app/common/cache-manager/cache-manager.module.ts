import { Module } from '@nestjs/common'
import { CacheModule } from '@nestjs/cache-manager'
import { createKeyv } from '@keyv/redis'
import { ConfigService } from '@nestjs/config'
@Module({
	imports: [
		CacheModule.registerAsync({
			isGlobal: true,
			inject: [ConfigService],
			useFactory: (config: ConfigService) => ({
				stores:
					process.env.LOCKEDIN_DESKTOP === '1'
						? undefined
						: [
								createKeyv(config.getOrThrow<string>('cache.redisUrl'), {
									throwOnConnectError: true,
									throwOnErrors: true
								})
							],
				ttl: config.getOrThrow<number>('cache.ttl')
			})
		})
	],
	exports: [CacheModule]
})
export class CacheManagerModule {}
