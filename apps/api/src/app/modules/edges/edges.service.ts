import { uniqueViolation } from '../../common/database/dialect'
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, EntityManager, QueryFailedError } from 'typeorm'
import { EdgesRepository } from './edges.repository'
import { EdgeMapper } from './edges.mapper'
import { CreateEdgeDto, EdgeResponseDto, UpdateEdgeDto } from './dto/edge.dto'
import { Edge } from './entities/edge.entity'
import { Topic } from '../topics/entities/topic.entity'
import { User } from '../users/entities/user.entity'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
import { Pagination } from '../../common/helpers/pagination.helper'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class EdgesService {
	constructor(
		private readonly edges: EdgesRepository,
		private readonly mapper: EdgeMapper,
		private readonly source: DataSource
	) {}
	async create(user: User, dto: CreateEdgeDto): Promise<EdgeResponseDto> {
		return this.write(user.id, async (manager) => {
			await this.validateEndpoints(
				manager,
				user.id,
				dto.fromTopicId,
				dto.toTopicId
			)
			return manager.save(
				Edge,
				this.mapper.toCreateEntity({ ...dto, userId: user.id })
			)
		})
	}
	async findAll(user: User, pagination: PaginationRequest) {
		const { page, limit, sortBy, sortOrder } = queryPagination(pagination, [
			'id',
			'createdAt',
			'updatedAt',
			'fromTopicId',
			'toTopicId'
		])
		const [edges, count] = await this.edges.findAndCount({
			where: { userId: user.id },
			order: { [sortBy]: sortOrder, id: sortOrder },
			skip: (page - 1) * limit,
			take: limit
		})
		return Pagination.of(
			pagination,
			count,
			edges.map((edge) => this.mapper.toDto(edge))
		)
	}
	async findOne(user: User, id: number): Promise<EdgeResponseDto> {
		return this.mapper.toDto(
			await this.requireEdge(this.edges.manager, user.id, id)
		)
	}
	async update(
		user: User,
		id: number,
		dto: UpdateEdgeDto
	): Promise<EdgeResponseDto> {
		return this.write(user.id, async (manager) => {
			const edge = await this.requireEdge(manager, user.id, id)
			this.mapper.toUpdateEntity(edge, dto)
			await this.validateEndpoints(
				manager,
				user.id,
				edge.fromTopicId,
				edge.toTopicId,
				id
			)
			return manager.save(Edge, edge)
		})
	}
	async remove(user: User, id: number): Promise<void> {
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			await this.requireEdge(manager, user.id, id)
			await manager.delete(Edge, { id, userId: user.id })
		})
	}
	private async write(
		userId: number,
		operation: (manager: EntityManager) => Promise<Edge>
	): Promise<EdgeResponseDto> {
		try {
			const edge = await this.source.transaction(async (manager) => {
				await lockGraph(manager, userId)
				return operation(manager)
			})
			return this.mapper.toDto(edge)
		} catch (error) {
			if (
				error instanceof QueryFailedError &&
				uniqueViolation((error.driverError as { code?: string }).code)
			)
				throw new ConflictException('This connection already exists')
			throw error
		}
	}
	private async requireEdge(
		manager: EntityManager,
		userId: number,
		id: number
	): Promise<Edge> {
		const edge = await manager.findOneBy(Edge, { id, userId })
		if (!edge) throw new NotFoundException('Edge Not Found!')
		return edge
	}
	private async validateEndpoints(
		manager: EntityManager,
		userId: number,
		fromTopicId: number,
		toTopicId: number,
		id?: number
	) {
		if (fromTopicId === toTopicId)
			throw new BadRequestException('A topic cannot connect to itself')
		for (const topicId of [fromTopicId, toTopicId]) {
			if (!(await manager.existsBy(Topic, { id: topicId, userId })))
				throw new NotFoundException('Topic Not Found!')
		}
		const existing = await manager.findOneBy(Edge, {
			userId,
			fromTopicId,
			toTopicId
		})
		if (existing && existing.id !== id)
			throw new ConflictException('This connection already exists')
	}
}
