import { refreshSessionStatistics } from '../../common/database/session-statistics'
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import {
	CreateTopicAdminDto,
	TopicResponseAdminDto,
	UpdateTopicAdminDto
} from './dto/admin-topic.dto'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import {
	CreateTopicDto,
	UpdateTopicDto,
	TopicResponseDto
} from './dto/user-topic.dto'
import { User } from '../users/entities/user.entity'
import { TopicsRepository, summarizeTopics } from './topics.repository'
import { TopicAdminMapper, TopicUserMapper } from './topics.mapper'
import { Topic } from './entities/topic.entity'
import { Pagination } from '../../common/helpers/pagination.helper'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class TopicsService {
	constructor(
		private readonly topics: TopicsRepository,
		private readonly userMapper: TopicUserMapper,
		private readonly adminMapper: TopicAdminMapper,
		private readonly source: DataSource
	) {}
	async createByUser(
		user: User,
		dto: CreateTopicDto
	): Promise<TopicResponseDto> {
		return this.userMapper.toDto(await this.createTopic(user.id, dto))
	}
	async findAllByUser(user: User, pagination: PaginationRequest) {
		const [topics, count] = await this.topics.findAllTopicsAndCount(
			pagination,
			user.id
		)
		return Pagination.of(
			pagination,
			count,
			topics.map((topic) => this.userMapper.toDto(topic))
		)
	}
	async findOneByUser(user: User, id: number): Promise<TopicResponseDto> {
		return this.userMapper.toDto(await this.topics.findSummary(id, user.id))
	}
	async updateByUser(
		user: User,
		id: number,
		dto: UpdateTopicDto
	): Promise<TopicResponseDto> {
		return this.userMapper.toDto(await this.updateTopic(id, dto, user.id))
	}
	async removeByUser(user: User, id: number): Promise<void> {
		await this.removeTopic(id, user.id)
	}
	async createByAdmin(
		dto: CreateTopicAdminDto
	): Promise<TopicResponseAdminDto> {
		return this.adminMapper.toDto(await this.createTopic(dto.userId, dto))
	}
	async findAllByAdmin(pagination: PaginationRequest) {
		const [topics, count] = await this.topics.findAllTopicsAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			topics.map((topic) => this.adminMapper.toDto(topic))
		)
	}
	async findOneByAdmin(id: number): Promise<TopicResponseAdminDto> {
		return this.adminMapper.toDto(await this.topics.findSummary(id))
	}
	async updateByAdmin(
		id: number,
		dto: UpdateTopicAdminDto
	): Promise<TopicResponseAdminDto> {
		return this.adminMapper.toDto(await this.updateTopic(id, dto))
	}
	async removeByAdmin(id: number): Promise<void> {
		await this.removeTopic(id)
	}
	private async createTopic(
		userId: number,
		dto: CreateTopicDto
	): Promise<Topic> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, userId)
			await this.validateParent(manager, userId, dto.parentId ?? null)
			return manager.save(
				Topic,
				manager.create(Topic, {
					userId,
					label: dto.label,
					color: dto.color ?? null,
					parentId: dto.parentId ?? null
				})
			)
		})
	}
	private async owner(id: number, userId?: number): Promise<number> {
		if (userId !== undefined) return userId
		const topic = await this.topics.findOneBy({ id })
		if (!topic) throw new NotFoundException('Topic Not Found!')
		return topic.userId
	}
	private async updateTopic(
		id: number,
		dto: UpdateTopicAdminDto,
		userId?: number
	): Promise<Topic> {
		const ownerId = await this.owner(id, userId)
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, ownerId)
			const topic = await this.requireTopic(manager, id, ownerId)
			if (dto.userId !== undefined && dto.userId !== ownerId)
				throw new ConflictException('Topic ownership cannot be changed')
			if (dto.parentId !== undefined)
				await this.validateParent(manager, ownerId, dto.parentId, id)
			this.userMapper.toUpdateEntity(topic, dto)
			const saved = await manager.save(Topic, topic)
			return (await summarizeTopics(manager, [saved]))[0]
		})
	}
	private async removeTopic(id: number, userId?: number): Promise<void> {
		const ownerId = await this.owner(id, userId)
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, ownerId)
			await this.requireTopic(manager, id, ownerId)
			await manager.delete(Topic, { id, userId: ownerId })
			await refreshSessionStatistics(manager, ownerId)
		})
	}
	private async requireTopic(
		manager: EntityManager,
		id: number,
		userId: number
	): Promise<Topic> {
		const topic = await manager.findOneBy(Topic, { id, userId })
		if (!topic) throw new NotFoundException('Topic Not Found!')
		return topic
	}
	private async validateParent(
		manager: EntityManager,
		userId: number,
		parentId: number | null,
		topicId?: number
	): Promise<void> {
		let current = parentId
		const visited = new Set<number>()
		while (current !== null) {
			if (current === topicId || visited.has(current))
				throw new BadRequestException('Topic hierarchy cannot contain a cycle')
			visited.add(current)
			const parent = await this.requireTopic(manager, current, userId)
			current = parent.parentId
		}
	}
}
