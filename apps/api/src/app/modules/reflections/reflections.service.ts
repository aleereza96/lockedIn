import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { ReflectionsRepository } from './reflections.repository'
import {
	ReflectionAdminMapper,
	ReflectionUserMapper
} from './reflections.mapper'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { Pagination } from '../../common/helpers/pagination.helper'
import {
	CreateReflectionDto,
	UpdateReflectionDto,
	ReflectionResponseDto
} from './dto/user-reflection.dto'
import { UpdateReflectionAdminDto } from './dto/admin-reflection.dto'
import { Reflection } from './entities/reflection.entity'
import { Session } from '../sessions/entities/session.entity'
import { SessionStatus } from '../sessions/sessions.types'
import { User } from '../users/entities/user.entity'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class ReflectionsService {
	constructor(
		private readonly reflections: ReflectionsRepository,
		private readonly userMapper: ReflectionUserMapper,
		private readonly adminMapper: ReflectionAdminMapper,
		private readonly source: DataSource
	) {}
	async createByUser(
		user: User,
		dto: CreateReflectionDto
	): Promise<ReflectionResponseDto> {
		const reflection = await this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const session = await this.requireSession(manager, dto.sessionId, user.id)
			if (session.status === SessionStatus.ACTIVE)
				throw new ConflictException('End the session before reflecting')
			const existing = await manager.findOne(Reflection, {
				where: { sessionId: session.id },
				relations: { session: true }
			})
			if (existing) {
				if (
					existing.userId !== user.id ||
					existing.body !== dto.body ||
					(dto.focusRating !== undefined &&
						dto.focusRating !== session.focusRating)
				)
					throw new ConflictException(
						'This session already has a reflection; update it instead'
					)
				return existing
			}
			if (dto.focusRating !== undefined) {
				session.focusRating = dto.focusRating
				await manager.update(Session, session.id, {
					focusRating: dto.focusRating
				})
			}
			const saved = await manager.save(
				Reflection,
				manager.create(Reflection, {
					userId: user.id,
					sessionId: session.id,
					body: dto.body
				})
			)
			saved.session = session
			return saved
		})
		return this.userMapper.toDto(reflection)
	}
	async findAllByUser(user: User, pagination: PaginationRequest) {
		const [items, count] = await this.reflections.findAllReflectionsAndCount(
			pagination,
			user.id
		)
		return Pagination.of(
			pagination,
			count,
			items.map((item) => this.userMapper.toDto(item))
		)
	}
	async findOneByUser(user: User, id: number) {
		return this.userMapper.toDto(
			await this.requireReflection(this.reflections.manager, id, user.id)
		)
	}
	async findBySession(user: User, sessionId: number) {
		await this.requireSession(this.reflections.manager, sessionId, user.id)
		const item = await this.reflections.findOne({
			where: { sessionId, userId: user.id },
			relations: { session: true }
		})
		if (!item) throw new NotFoundException('Reflection Not Found!')
		return this.userMapper.toDto(item)
	}
	async updateByUser(user: User, id: number, dto: UpdateReflectionDto) {
		return this.userMapper.toDto(await this.updateReflection(id, dto, user.id))
	}
	async findAll(pagination: PaginationRequest) {
		const [items, count] =
			await this.reflections.findAllReflectionsAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			items.map((item) => this.adminMapper.toDto(item))
		)
	}
	async findOne(id: number) {
		return this.adminMapper.toDto(
			await this.requireReflection(this.reflections.manager, id)
		)
	}
	async update(id: number, dto: UpdateReflectionAdminDto) {
		return this.adminMapper.toDto(await this.updateReflection(id, dto))
	}
	async remove(id: number): Promise<void> {
		const existing = await this.requireReflection(this.reflections.manager, id)
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, existing.userId)
			await this.requireReflection(manager, id, existing.userId)
			await manager.delete(Reflection, { id, userId: existing.userId })
		})
	}
	private async updateReflection(
		id: number,
		dto: UpdateReflectionAdminDto,
		userId?: number
	): Promise<Reflection> {
		const ownerId =
			userId ??
			(await this.requireReflection(this.reflections.manager, id)).userId
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, ownerId)
			const reflection = await this.requireReflection(manager, id, ownerId)
			if (
				(dto.userId !== undefined && dto.userId !== ownerId) ||
				(dto.sessionId !== undefined && dto.sessionId !== reflection.sessionId)
			)
				throw new ConflictException(
					'Reflection owner and session cannot be changed'
				)
			const session = await this.requireSession(
				manager,
				reflection.sessionId,
				ownerId
			)
			if (session.status === SessionStatus.ACTIVE)
				throw new ConflictException('End the session before reflecting')
			if (dto.body !== undefined) reflection.body = dto.body
			if (dto.focusRating !== undefined) {
				session.focusRating = dto.focusRating
				await manager.update(Session, session.id, {
					focusRating: dto.focusRating
				})
			}
			// Scalar update avoids cascades or reassignment through hydrated relations.
			if (dto.body !== undefined)
				await manager.update(Reflection, id, { body: reflection.body })
			const saved = await this.requireReflection(manager, id, ownerId)
			saved.session = session
			return saved
		})
	}
	private async requireSession(
		manager: EntityManager,
		id: number,
		userId: number
	): Promise<Session> {
		const session = await manager.findOneBy(Session, { id, userId })
		if (!session) throw new NotFoundException('Session Not Found!')
		return session
	}
	private async requireReflection(
		manager: EntityManager,
		id: number,
		userId?: number
	): Promise<Reflection> {
		const item = await manager.findOne(Reflection, {
			where: { id, ...(userId === undefined ? {} : { userId }) },
			relations: { session: true }
		})
		if (!item || item.session.userId !== item.userId)
			throw new NotFoundException('Reflection Not Found!')
		return item
	}
}
