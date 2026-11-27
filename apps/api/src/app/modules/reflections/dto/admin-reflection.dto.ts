import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsInt, Min, Max, ValidateIf } from 'class-validator'
import {
	UpdateReflectionDto,
	ReflectionResponseDto
} from './user-reflection.dto'
export class UpdateReflectionAdminDto extends UpdateReflectionDto {
	@ApiPropertyOptional({
		description: 'Immutable; if supplied must match the existing owner'
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(1)
	@Max(2147483647)
	userId?: number
	@ApiPropertyOptional({
		description: 'Immutable; if supplied must match the existing session'
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(1)
	@Max(2147483647)
	sessionId?: number
}
export class ReflectionAdminResponseDto extends ReflectionResponseDto {
	@ApiProperty() userId: number
}
