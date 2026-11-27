import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsArray,
	ArrayUnique,
	IsInt,
	Min,
	Max,
	IsNotEmpty,
	IsString,
	MaxLength,
	ValidateIf
} from 'class-validator'
export class CreateRoleDto {
	@ApiProperty()
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@IsNotEmpty()
	@MaxLength(100)
	name: string
	@ApiPropertyOptional()
	@ValidateIf((_object, value) => value !== undefined)
	@IsString()
	@MaxLength(1000)
	description?: string
	@ApiPropertyOptional({ type: [Number] })
	@ValidateIf((_object, value) => value !== undefined)
	@Transform(({ value }) =>
		Array.isArray(value)
			? value.map((id) =>
					typeof id === 'string' && /^[1-9]\d*$/.test(id) ? Number(id) : id
				)
			: value
	)
	@IsArray()
	@ArrayUnique()
	@IsInt({ each: true })
	@Min(1, { each: true })
	@Max(2147483647, { each: true })
	permissions?: number[]
}
