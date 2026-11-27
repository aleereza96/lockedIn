import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsInt,
	Min,
	Max,
	IsString,
	MinLength,
	MaxLength,
	ValidateIf
} from 'class-validator'
import { FocusRating } from '../../sessions/sessions.types'
export class UpdateReflectionDto {
	@ApiPropertyOptional({ minLength: 11, maxLength: 100000 })
	@ValidateIf((_object, value) => value !== undefined)
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@MinLength(11)
	@MaxLength(100000)
	body?: string
	@ApiPropertyOptional({ enum: FocusRating })
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(0)
	@Max(2)
	focusRating?: FocusRating
}
export class CreateReflectionDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) sessionId: number
	@ApiProperty({ minLength: 11, maxLength: 100000 })
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@MinLength(11)
	@MaxLength(100000)
	body: string
	@ApiPropertyOptional({ enum: FocusRating })
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(0)
	@Max(2)
	focusRating?: FocusRating
}
export class ReflectionResponseDto {
	@ApiProperty() id: number
	@ApiProperty() sessionId: number
	@ApiProperty() body: string
	@ApiProperty({ enum: FocusRating, nullable: true })
	focusRating: FocusRating | null
	@ApiProperty() createdAt: Date
	@ApiProperty() updatedAt: Date
}
