import { writeLock, uniqueViolation } from '../../common/database/dialect'
import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, QueryFailedError } from 'typeorm'
import { PermissionRepository } from './permission.repository'
import { PermissionMapper } from './permission.mapper'
import { Permission } from './permission.entity'
import { Role } from '../roles/role.entity'
import { CreatePermissionDto, UpdatePermissionDto } from './dto/permission.dto'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { Pagination } from '../../common/helpers/pagination.helper'
@Injectable()
export class PermissionService {
	constructor(
		private readonly repository: PermissionRepository,
		private readonly mapper: PermissionMapper,
		private readonly source: DataSource
	) {}
	async findAll(pagination: PaginationRequest) {
		const [items, count] =
			await this.repository.findAllPermissionsAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			items.map((item) => this.mapper.toDto(item))
		)
	}
	async findOne(id: number) {
		const item = await this.repository.findOneBy({ id })
		if (!item) throw new NotFoundException('Permission Not Found!')
		return this.mapper.toDto(item)
	}
	async create(dto: CreatePermissionDto) {
		try {
			return this.mapper.toDto(
				await this.repository.save(
					this.repository.create({ ...dto, active: dto.active ?? true })
				)
			)
		} catch (error) {
			this.conflict(error)
		}
	}
	async update(id: number, dto: UpdatePermissionDto) {
		try {
			return await this.source.transaction(async (manager) => {
				const item = await manager.findOne(Permission, {
					where: { id },
					lock: writeLock
				})
				if (!item) throw new NotFoundException('Permission Not Found!')
				if (dto.slug !== undefined) item.slug = dto.slug
				if (dto.description !== undefined) item.description = dto.description
				if (dto.active !== undefined) item.active = dto.active
				return this.mapper.toDto(await manager.save(Permission, item))
			})
		} catch (error) {
			this.conflict(error)
		}
	}
	async remove(id: number): Promise<void> {
		await this.source.transaction(async (manager) => {
			const item = await manager.findOne(Permission, {
				where: { id },
				lock: writeLock
			})
			if (!item) throw new NotFoundException('Permission Not Found!')
			const assigned = await manager
				.getRepository(Role)
				.createQueryBuilder('role')
				.innerJoin('role.permissions', 'permission')
				.where('permission.id=:id', { id })
				.getCount()
			if (assigned)
				throw new ConflictException('Permission is assigned to roles')
			await manager.delete(Permission, id)
		})
	}
	private conflict(error: unknown): never {
		if (
			error instanceof QueryFailedError &&
			uniqueViolation((error.driverError as { code?: string }).code)
		)
			throw new ConflictException('Permission slug already exists')
		throw error
	}
}
