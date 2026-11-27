import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Reflection } from './entities/reflection.entity'
import { ReflectionsService } from './reflections.service'
import { ReflectionsRepository } from './reflections.repository'
import {
	ReflectionsController,
	UserReflectionsController
} from './reflections.controller'
import {
	ReflectionAdminMapper,
	ReflectionUserMapper
} from './reflections.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([Reflection])],
	controllers: [ReflectionsController, UserReflectionsController],
	providers: [
		ReflectionsService,
		ReflectionsRepository,
		ReflectionAdminMapper,
		ReflectionUserMapper
	],
	exports: [ReflectionsService, ReflectionsRepository]
})
export class ReflectionsModule {}
