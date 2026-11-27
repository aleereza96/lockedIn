import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource } from 'typeorm'
import { DumpsRepository } from './dumps.repository'
import { DumpsAdminMapper, DumpsUserMapper } from './dumps.mapper'
import {
	CreateDumpItemAdminDto,
	CreateDumpItemDto,
	UpdateDumpItemAdminDto
} from './dto/create-dump.dto'
import { User } from '../users/entities/user.entity'
import { Session } from '../sessions/entities/session.entity'
import { SessionStatus } from '../sessions/sessions.types'
import { SessionsService } from '../sessions/sessions.service'
import { SessionClock } from '../sessions/session-clock'
import { DumpItem } from './entities/dump.entity'
import { DumpType, DumpsPaginationRequest } from './dumps.types'
import { Pagination } from '../../common/helpers/pagination.helper'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class DumpsService {
	constructor(
		private readonly dumps: DumpsRepository,
		private readonly userMapper: DumpsUserMapper,
		private readonly adminMapper: DumpsAdminMapper,
		private readonly source: DataSource,
		private readonly sessions: SessionsService,
		private readonly clock: SessionClock
	) {}
	async createSessionDump(user: User, dto: CreateDumpItemDto) {
		const response = await this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const session = await manager.findOne(Session, {
				where: { id: dto.sessionId, userId: user.id },
				relations: { pauses: true }
			})
			if (!session) throw new NotFoundException('Session Not Found!')
			await this.sessions.expireWithinTransaction(
				manager,
				session,
				this.clock.now()
			)
			if (session.status !== SessionStatus.ACTIVE) return null
			await manager.save(
				DumpItem,
				manager.create(DumpItem, {
					sessionId: session.id,
					userId: user.id,
					body: dto.body,
					type: dto.type
				})
			)
			const saved = await manager.find(DumpItem, {
				where: { sessionId: session.id, userId: user.id, type: DumpType.SAVE },
				order: { createdAt: 'ASC', id: 'ASC' }
			})
			return this.userMapper.toSessionDto(session.id, saved)
		})
		if (!response) throw new ConflictException('This session has ended')
		return response
	}
	async findAllUserDumps(user: User, input: DumpsPaginationRequest) {
		const [groups, count] = await this.dumps.findUserGroups(input, user.id)
		return Pagination.of(
			input,
			count,
			[...groups].map(([id, items]) => this.userMapper.toSessionDto(id, items))
		)
	}
	async findBySessionId(user: User, id: number) {
		if (
			!(await this.source
				.getRepository(Session)
				.existsBy({ id, userId: user.id }))
		)
			throw new NotFoundException('Session Not Found!')
		const saved = await this.dumps.find({
			where: { sessionId: id, userId: user.id, type: DumpType.SAVE },
			order: { createdAt: 'ASC', id: 'ASC' }
		})
		return this.userMapper.toSessionDto(id, saved)
	}
	// Trash is already hidden. Acknowledging "empty trash" deliberately retains analytical signals.
	emptyTrash(_user: User): Promise<void> {
		return Promise.resolve()
	}
	async removeSavedItem(user: User, id: number): Promise<void> {
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const item = await manager.findOneBy(DumpItem, {
				id,
				userId: user.id,
				type: DumpType.SAVE
			})
			if (!item) throw new NotFoundException('Dump Item Not Found!')
			await manager.delete(DumpItem, item.id)
		})
	}
	async create(dto: CreateDumpItemAdminDto) {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, dto.userId)
			const session = await manager.findOneBy(Session, {
				id: dto.sessionId,
				userId: dto.userId
			})
			if (!session) throw new NotFoundException('Session Not Found!')
			const item = await manager.save(
				DumpItem,
				manager.create(DumpItem, {
					userId: session.userId,
					sessionId: session.id,
					body: dto.body,
					type: dto.type
				})
			)
			return this.adminMapper.toDto(item)
		})
	}
	async findAll(input: DumpsPaginationRequest) {
		const [items, count] = await this.dumps.findAllDumpItemsAndCount(input)
		return Pagination.of(
			input,
			count,
			items.map((item) => this.adminMapper.toDto(item))
		)
	}
	async findOne(id: number) {
		return this.adminMapper.toDto(await this.requireItem(id))
	}
	async update(id: number, dto: UpdateDumpItemAdminDto) {
		const item = await this.requireItem(id)
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, item.userId)
			const current = await manager.findOneBy(DumpItem, {
				id,
				userId: item.userId
			})
			if (!current) throw new NotFoundException('Dump Item Not Found!')
			current.body = dto.body
			return this.adminMapper.toDto(await manager.save(DumpItem, current))
		})
	}
	async remove(id: number): Promise<void> {
		const item = await this.requireItem(id)
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, item.userId)
			const current = await manager.findOneBy(DumpItem, {
				id,
				userId: item.userId
			})
			if (!current) throw new NotFoundException('Dump Item Not Found!')
			await manager.delete(DumpItem, current.id)
		})
	}
	private async requireItem(id: number): Promise<DumpItem> {
		const item = await this.dumps.findOneBy({ id })
		if (!item) throw new NotFoundException('Dump Item Not Found!')
		return item
	}
}
