import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Topic } from './entities/topic.entity'
import { TopicsService } from './topics.service'
import { TopicsRepository } from './topics.repository'
import { TopicsController, TopicsAdminController } from './topics.controller'
import { TopicUserMapper, TopicAdminMapper } from './topics.mapper'

@Module({
	imports: [TypeOrmModule.forFeature([Topic])],
	controllers: [TopicsController, TopicsAdminController],
	providers: [
		TopicsService,
		TopicsRepository,
		TopicUserMapper,
		TopicAdminMapper
	],
	exports: [TopicsService, TopicsRepository]
})
export class TopicsModule {}
