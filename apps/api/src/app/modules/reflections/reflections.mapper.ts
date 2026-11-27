import { Injectable } from '@nestjs/common'
import { Reflection } from './entities/reflection.entity'
import { ReflectionResponseDto } from './dto/user-reflection.dto'
import { ReflectionAdminResponseDto } from './dto/admin-reflection.dto'
@Injectable()
export class ReflectionUserMapper {
	toDto(entity: Reflection): ReflectionResponseDto {
		return {
			id: entity.id,
			sessionId: entity.sessionId,
			body: entity.body,
			focusRating: entity.session?.focusRating ?? null,
			createdAt: entity.createdAt,
			updatedAt: entity.updatedAt
		}
	}
}
@Injectable()
export class ReflectionAdminMapper {
	constructor(private readonly userMapper: ReflectionUserMapper) {}
	toDto(entity: Reflection): ReflectionAdminResponseDto {
		return { ...this.userMapper.toDto(entity), userId: entity.userId }
	}
}
