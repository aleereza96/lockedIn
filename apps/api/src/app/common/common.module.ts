import { Global, Module } from '@nestjs/common'
import { DatabaseModule } from './database/database.module'
import { ConfigModule } from '@nestjs/config'
import config from './config'
import { validateEnvironment } from './config/validate'
import { LoggerService } from './logger/logger.service'
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core'
import { HttpExceptionFilter } from './filters/http-exception.filter'
import { CacheManagerModule } from './cache-manager/cache-manager.module'
import { ResponseInterceptor } from './interceptors/response.interceptor'

@Global()
@Module({
	imports: [
		ConfigModule.forRoot({
			ignoreEnvFile: process.env.LOCKEDIN_DESKTOP === '1',
			isGlobal: true,
			cache: true,
			expandVariables: true,
			load: config,
			validate: validateEnvironment
		}),
		DatabaseModule,
		CacheManagerModule
	],
	providers: [
		LoggerService,
		{
			provide: APP_FILTER,
			useClass: HttpExceptionFilter
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: ResponseInterceptor
		}
	],
	exports: [LoggerService]
})
export class CommonModule {}
