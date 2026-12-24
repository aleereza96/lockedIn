import { writeLock } from '../../common/database/dialect'
import { DataSource } from 'typeorm'
import { User } from '../users/entities/user.entity'
import { Profile } from './profile.entity'
import { lockGraph } from '../../common/database/graph-write'
import { Injectable, NotFoundException } from '@nestjs/common'
import { CreateProfileDto } from './dto/create-profile.dto'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ProfileRepository } from './profile.repository'
import { ProfileMapper } from './profile.mapper'
import { ProfileResponseDto } from './dto/profile-response.dto'

@Injectable()
export class ProfileService {
	constructor(
		private readonly profileRepository: ProfileRepository,
		private readonly mapper: ProfileMapper,
		private readonly source: DataSource
	) {}

	public async create(
		createProfileDto: CreateProfileDto
	): Promise<ProfileResponseDto> {
		let profile = this.mapper.toCreateEntity(createProfileDto)

		profile = await this.profileRepository.save(profile)
		return this.mapper.toDto(profile)
	}

	public async findOne(id: number): Promise<ProfileResponseDto> {
		const profileEntity = await this.profileRepository.findOne({
			where: { id }
		})
		if (!profileEntity) {
			throw new NotFoundException('Profile Not Found!')
		}

		return this.mapper.toDto(profileEntity)
	}

	async update(id: number, dto: UpdateProfileDto): Promise<ProfileResponseDto> {
		return this.mutate(id, async (manager, profile) =>
			this.mapper.toDto(
				await manager.save(Profile, this.mapper.toUpdateEntity(profile, dto))
			)
		)
	}
	async remove(id: number): Promise<void> {
		await this.mutate(id, async (manager, profile) => {
			await manager.delete(Profile, profile.id)
		})
	}
	private async mutate<T>(
		id: number,
		operation: (
			manager: import('typeorm').EntityManager,
			profile: Profile
		) => Promise<T>
	): Promise<T> {
		const owner = await this.source
			.getRepository(User)
			.findOneBy({ profileId: id })
		return this.source.transaction(async (manager) => {
			if (owner) await lockGraph(manager, owner.id)
			const profile = await manager.findOne(Profile, {
				where: { id },
				lock: writeLock
			})
			if (!profile) throw new NotFoundException('Profile Not Found!')
			return operation(manager, profile)
		})
	}

	async saveForUser(
		user: User,
		dto: UpdateProfileDto
	): Promise<ProfileResponseDto> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const owner = await manager.findOneByOrFail(User, { id: user.id })
			let profile =
				owner.profileId === null
					? null
					: await manager.findOneBy(Profile, { id: owner.profileId })
			if (!profile)
				profile = manager.create(Profile, {
					firstName: '',
					lastName: '',
					avatar: '',
					email: owner.email
				})
			profile = await manager.save(
				Profile,
				this.mapper.toUpdateEntity(profile, dto)
			)
			if (owner.profileId !== profile.id)
				await manager.update(User, owner.id, { profileId: profile.id })
			return this.mapper.toDto(profile)
		})
	}

	async findByUser(user: User, id?: number): Promise<ProfileResponseDto> {
		const owner = await this.source
			.getRepository(User)
			.findOneBy({ id: user.id })
		if (!owner?.profileId || (id !== undefined && id !== owner.profileId))
			throw new NotFoundException('Profile Not Found!')
		return this.findOne(owner.profileId)
	}
	async updateByUser(
		user: User,
		id: number,
		dto: UpdateProfileDto
	): Promise<ProfileResponseDto> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const owner = await manager.findOneByOrFail(User, { id: user.id })
			if (owner.profileId !== id)
				throw new NotFoundException('Profile Not Found!')
			const profile = await manager.findOneBy(Profile, { id })
			if (!profile) throw new NotFoundException('Profile Not Found!')
			return this.mapper.toDto(
				await manager.save(Profile, this.mapper.toUpdateEntity(profile, dto))
			)
		})
	}
}
