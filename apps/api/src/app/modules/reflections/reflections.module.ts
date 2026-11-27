import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Reflection } from './entities/reflection.entity'
import { ReflectionsService } from './reflections.service'
import { ReflectionsRepository } from './reflections.repository'
import { ReflectionsController } from './reflections.controller'
import { ReflectionAdminMapper } from './reflections.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([Reflection])],
	controllers: [ReflectionsController],
	providers: [ReflectionsService, ReflectionsRepository, ReflectionAdminMapper],
	exports: [ReflectionsService, ReflectionsRepository]
})
export class ReflectionsModule {}
