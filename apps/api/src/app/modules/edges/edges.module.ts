import { EdgesController } from './edges.controller'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Edge } from './entities/edge.entity'
import { EdgesService } from './edges.service'
import { EdgesRepository } from './edges.repository'
import { EdgeMapper } from './edges.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([Edge])],
	controllers: [EdgesController],
	providers: [EdgesService, EdgesRepository, EdgeMapper],
	exports: [EdgesService, EdgesRepository]
})
export class EdgesModule {}
