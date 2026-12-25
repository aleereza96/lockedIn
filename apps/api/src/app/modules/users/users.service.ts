import { acceptInvitation } from '../auth/beta'
import { writeLock, uniqueViolation } from '../../common/database/dialect'
import {
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, QueryFailedError } from 'typeorm'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UsersRepository } from './users.repository'
import { UserResponseDto } from './dto/user-response.dto'
import { AdminUserDetailDto } from './dto/admin-user-detail.dto'
import { UserMapper } from './users.mapper'
import { HashHelper } from '../../common/helpers/hash.helper'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { Pagination } from '../../common/helpers/pagination.helper'
import { User } from './entities/user.entity'
import { Profile } from '../profile/profile.entity'
import { hasPermissions } from '../permissions/has-permissions'
@Injectable()
export class UsersService {
	constructor(
		private readonly userRepository: UsersRepository,
		private readonly dataSource: DataSource,
		private readonly mapper: UserMapper
	) {}
	async create(
		dto: CreateUserDto,
		signup?: { invitation?: string }
	): Promise<UserResponseDto> {
		const entity = this.mapper.toCreateEntity(dto)
		entity.password = await HashHelper.encrypt(entity.password)
		try {
			return await this.dataSource.transaction(async (manager) => {
				if (signup)
					await acceptInvitation(manager, entity.email, signup.invitation)
				const profile = await manager.save(
					Profile,
					manager.create(Profile, {
						firstName: '',
						lastName: '',
						avatar: '',
						email: entity.email
					})
				)
				const user = await manager.save(
					User,
					manager.create(User, {
						...entity,
						profileId: profile.id,
						planId: null,
						avgSessionSecs: 0,
						totalSessions: 0
					})
				)
				return this.mapper.toDto(user)
			})
		} catch (error) {
			this.rethrowConflict(error)
		}
	}
	async findAll(pagination: PaginationRequest) {
		const [users, count] =
			await this.userRepository.findAllUsersAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			users.map((user) => this.mapper.toDto(user))
		)
	}
	async findOne(id: number, reader?: User): Promise<AdminUserDetailDto> {
		const user = await this.findEntityById(id)
		if (!user) throw new NotFoundException('User Not Found!')
		const detail: AdminUserDetailDto = this.mapper.toDto(user)
		if (hasPermissions(reader, ['admin.profiles.read'])) {
			detail.profileId = user.profileId
		}
		if (hasPermissions(reader, ['admin.roles.read'])) {
			detail.roles = user.roles.map(({ id, name }) => ({
				id: String(id),
				name
			}))
		}
		return detail
	}
	findEntityById(id: number): Promise<User | null> {
		return this.userRepository.findOne({
			where: { id },
			relations: { roles: { permissions: true }, profile: true }
		})
	}
	findUserByUsername(identifier: string): Promise<User | null> {
		const normalized = identifier.trim().toLowerCase()
		return this.userRepository
			.createQueryBuilder('user')
			.addSelect('user.password')
			.leftJoinAndSelect('user.roles', 'role')
			.leftJoinAndSelect('role.permissions', 'permission')
			.leftJoinAndSelect('user.plan', 'plan')
			.where('user.username = :identifier OR user.email = :identifier', {
				identifier: normalized
			})
			.getOne()
	}
	async update(id: number, dto: UpdateUserDto): Promise<UserResponseDto> {
		const user = await this.findEntityById(id)
		if (!user) throw new NotFoundException('User Not Found!')
		try {
			return this.mapper.toDto(
				await this.userRepository.save(this.mapper.toUpdateEntity(user, dto))
			)
		} catch (error) {
			this.rethrowConflict(error)
		}
	}
	async remove(id: number): Promise<void> {
		await this.dataSource.transaction(async (manager) => {
			const user = await manager.findOne(User, {
				where: { id },
				loadEagerRelations: false,
				lock: writeLock
			})
			if (!user) throw new NotFoundException('User Not Found!')
			await manager.delete(User, id)
			if (user.profileId !== null) await manager.delete(Profile, user.profileId)
		})
	}
	matchPassword(password: string, hash: string) {
		return HashHelper.compare(password, hash)
	}
	private rethrowConflict(error: unknown): never {
		if (
			error instanceof QueryFailedError &&
			uniqueViolation((error.driverError as { code?: string }).code)
		)
			throw new ConflictException('Username or email is already registered')
		throw error
	}
}
