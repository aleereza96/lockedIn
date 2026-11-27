import { LoggerService } from './app/common/logger/logger.service'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app/app.module'
import { ConfigService } from '@nestjs/config'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

async function bootstrap() {
	const app = await NestFactory.create(AppModule, { bufferLogs: true })
	app.useLogger(app.get(LoggerService))
	app.enableShutdownHooks()
	const configService = app.get(ConfigService)

	const globalPrefix = configService.get('app.apiPrefix') as string

	app.setGlobalPrefix(globalPrefix)

	const allowedOrigins = configService.get<string[]>('app.allowedOrigins') ?? []
	app.enableCors({ origin: allowedOrigins })

	const options = new DocumentBuilder()
		.setTitle('lockedIn Backend API')
		.setVersion(configService.get('app.version') as string)
		.addBearerAuth()
		.build()
	const document = SwaggerModule.createDocument(app, options)

	SwaggerModule.setup('docs', app, document)

	const port = configService.get('app.port') as string
	await app.listen(port)
	app
		.get(LoggerService)
		.log(
			`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`
		)
}

bootstrap().catch((err: string) => {
	throw new Error(err)
})
