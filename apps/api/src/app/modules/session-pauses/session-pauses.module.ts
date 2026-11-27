import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { SessionPause } from './entities/session-pause.entity'
import { SessionPausesService } from './session-pauses.service'
import { SessionPausesRepository } from './session-pauses.repository'
import { SessionPauseMapper } from './session-pauses.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([SessionPause])],
	controllers: [],
	providers: [
		SessionPausesService,
		SessionPausesRepository,
		SessionPauseMapper
	],
	exports: [SessionPausesService, SessionPausesRepository]
})
export class SessionPausesModule {}
