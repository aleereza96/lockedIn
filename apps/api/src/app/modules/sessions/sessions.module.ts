import { SessionPausesModule } from '../session-pauses/session-pauses.module'
import { SessionClock } from './session-clock'
import { SessionExpiryService } from './session-expiry.service'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Session } from './entities/session.entity'
import { SessionsService } from './sessions.service'
import { SessionsRepository } from './sessions.repository'
import {
	SessionsController,
	SessionsAdminController
} from './sessions.controller'

@Module({
	imports: [TypeOrmModule.forFeature([Session]), SessionPausesModule],
	controllers: [SessionsController, SessionsAdminController],
	providers: [
		SessionsService,
		SessionsRepository,
		SessionClock,
		SessionExpiryService
	],
	exports: [SessionsService, SessionsRepository, SessionClock]
})
export class SessionsModule {}
