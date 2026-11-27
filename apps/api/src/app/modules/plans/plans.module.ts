import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Plan } from './entities/plan.entity'
import { PlansService } from './plans.service'
import { PlansRepository } from './plans.repository'
import { PlanController, PlanAdminController } from './plans.controller'
import { PlanUserMapper, PlanAdminMapper } from './plans.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([Plan])],
	controllers: [PlanController, PlanAdminController],
	providers: [PlansService, PlansRepository, PlanUserMapper, PlanAdminMapper],
	exports: [PlansService, PlansRepository]
})
export class PlansModule {}
