import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsString,
	IsNotEmpty,
	MaxLength,
	Matches,
	IsBoolean,
	ValidateIf
} from 'class-validator'
export class CreatePermissionDto {
	@ApiProperty()
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@Matches(/^[a-z][a-z0-9_.-]*$/)
	@MaxLength(200)
	slug: string
	@ApiProperty() @IsString() @IsNotEmpty() @MaxLength(1000) description: string
	@ApiPropertyOptional({ default: true })
	@ValidateIf((_object, value) => value !== undefined)
	@IsBoolean()
	active?: boolean
}
export class UpdatePermissionDto extends PartialType(CreatePermissionDto, {
	skipNullProperties: false
}) {}
