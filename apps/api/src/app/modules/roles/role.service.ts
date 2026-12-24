import { desktop, writeLock } from '../../common/database/dialect'
import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { CreateRoleDto } from './dto/create-role.dto'
import { UpdateRoleDto } from './dto/update-role.dto'
import { RoleRepository } from './role.repository'
import { RoleMapper } from './role.mapper'
import { RoleResponseDto } from './dto/role-response.dto'
import { Role } from './role.entity'
import { Permission } from '../permissions/permission.entity'
import { User } from '../users/entities/user.entity'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { Pagination } from '../../common/helpers/pagination.helper'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class RoleService {
	constructor(
		private readonly repository: RoleRepository,
		private readonly mapper: RoleMapper,
		private readonly source: DataSource
	) {}
	async create(dto: CreateRoleDto): Promise<RoleResponseDto> {
		return this.source.transaction(async (manager) => {
			const permissions = await this.permissions(manager, dto.permissions ?? [])
			const role = await manager.save(
				Role,
				manager.create(Role, {
					name: dto.name,
					description: dto.description ?? null,
					permissions
				})
			)
			return this.mapper.toDtoWithRelations(role)
		})
	}
	async findAll(pagination: PaginationRequest) {
		const [roles, count] =
			await this.repository.findAllRolesAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			roles.map((role) => this.mapper.toDtoWithRelations(role))
		)
	}
	async findOne(id: number): Promise<RoleResponseDto> {
		const role = await this.repository.findOneRole(id)
		if (!role) throw new NotFoundException('Role Not Found!')
		return this.mapper.toDtoWithRelations(role)
	}
	async update(id: number, dto: UpdateRoleDto): Promise<RoleResponseDto> {
		return this.source.transaction(async (manager) => {
			const role = await this.requireRole(manager, id)
			role.permissions =
				dto.permissions !== undefined
					? await this.permissions(manager, dto.permissions)
					: await manager
							.createQueryBuilder()
							.relation(Role, 'permissions')
							.of(id)
							.loadMany<Permission>()
			if (dto.name !== undefined) role.name = dto.name
			if (dto.description !== undefined) role.description = dto.description
			return this.mapper.toDtoWithRelations(await manager.save(Role, role))
		})
	}
	async remove(id: number): Promise<void> {
		await this.source.transaction(async (manager) => {
			await this.requireRole(manager, id)
			const assigned = await manager
				.getRepository(User)
				.createQueryBuilder('user')
				.innerJoin('user.roles', 'role')
				.where('role.id=:id', { id })
				.getCount()
			if (assigned) throw new ConflictException('Role is assigned to users')
			await manager.delete(Role, id)
		})
	}
	async assignUser(id: number, userId: number): Promise<void> {
		await this.membership(id, userId, true)
	}
	async revokeUser(id: number, userId: number): Promise<void> {
		await this.membership(id, userId, false)
	}
	private async membership(
		id: number,
		userId: number,
		assign: boolean
	): Promise<void> {
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, userId)
			await this.requireRole(manager, id)
			const query = manager
				.createQueryBuilder()
				.relation(User, 'roles')
				.of(userId)
			const roles = await query.loadMany<Role>()
			if (assign && !roles.some((role) => role.id === id)) await query.add(id)
			if (!assign && roles.some((role) => role.id === id))
				await query.remove(id)
		})
	}
	private async requireRole(manager: EntityManager, id: number) {
		const role = await manager.findOne(Role, {
			where: { id },
			lock: writeLock
		})
		if (!role) throw new NotFoundException('Role Not Found!')
		return role
	}
	private async permissions(
		manager: EntityManager,
		ids: number[]
	): Promise<Permission[]> {
		if (!ids.length) return []
		const query = manager
			.getRepository(Permission)
			.createQueryBuilder('permission')
			.where('permission.id IN (:...ids)', { ids })
		if (!desktop) query.setLock('pessimistic_read')
		const permissions = await query.getMany()
		if (permissions.length !== ids.length)
			throw new NotFoundException('Permission Not Found!')
		return permissions
	}
}
