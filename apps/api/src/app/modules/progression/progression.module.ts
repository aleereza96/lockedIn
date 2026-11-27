import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ProgressionSettings } from './progression-settings.entity'
import { ProgressionService } from './progression.service'
import { ProgressionController } from './progression.controller'
import { SessionsModule } from '../sessions/sessions.module'
@Module({
	imports: [TypeOrmModule.forFeature([ProgressionSettings]), SessionsModule],
	controllers: [ProgressionController],
	providers: [ProgressionService],
	exports: [ProgressionService]
})
export class ProgressionModule {}
