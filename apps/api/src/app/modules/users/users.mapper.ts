import { Injectable } from '@nestjs/common'
import { plainToInstance } from 'class-transformer'
import { AbstractMapper } from '../../common/interfaces/abstract-mapper.interface'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { User } from './entities/user.entity'

@Injectable()
export class UserMapper extends AbstractMapper<
	User,
	CreateUserDto,
	UpdateUserDto,
	UserResponseDto
> {
	public toDto(entity: User): UserResponseDto {
		return plainToInstance(UserResponseDto, {
			id: String(entity.id),
			username: entity.username,
			email: entity.email,
			emailVerifiedAt: entity.emailVerifiedAt?.toISOString() ?? null,
			plan: entity.plan
				? {
						id: entity.plan.id,
						name: entity.plan.name,
						displayName: entity.plan.displayName,
						description: entity.plan.description,
						defaultSessionSecs: entity.plan.defaultSessionSecs,
						escalationEnabled: entity.plan.escalationEnabled
					}
				: null,
			avgSessionSecs: entity.avgSessionSecs,
			totalSessions: entity.totalSessions
		})
	}

	public toCreateEntity(dto: CreateUserDto): User {
		return plainToInstance(User, {
			username: dto.username.trim().toLowerCase(),
			email: dto.email.trim().toLowerCase(),
			password: dto.password
		})
	}

	public toUpdateEntity(entity: User, dto: UpdateUserDto): User {
		if (dto.username !== undefined)
			entity.username = dto.username.trim().toLowerCase()
		return entity
	}
}
