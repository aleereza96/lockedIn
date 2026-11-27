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
	imports: [TypeOrmModule.forFeature([Session])],
	controllers: [SessionsController, SessionsAdminController],
	providers: [SessionsService, SessionsRepository],
	exports: [SessionsService, SessionsRepository]
})
export class SessionsModule {}
