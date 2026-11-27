import { SessionsModule } from '../sessions/sessions.module'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { DumpItem } from './entities/dump.entity'
import { DumpsService } from './dumps.service'
import { DumpsRepository } from './dumps.repository'
import { DumpsController, DumpsAdminController } from './dumps.controller'
import { DumpsUserMapper, DumpsAdminMapper } from './dumps.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([DumpItem]), SessionsModule],
	controllers: [DumpsController, DumpsAdminController],
	providers: [DumpsService, DumpsRepository, DumpsUserMapper, DumpsAdminMapper],
	exports: [DumpsService, DumpsRepository]
})
export class DumpsModule {}
