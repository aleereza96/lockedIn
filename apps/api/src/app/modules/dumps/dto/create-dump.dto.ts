import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsNotEmpty,
	IsString,
	IsEnum,
	IsInt,
	Min,
	Max,
	MaxLength
} from 'class-validator'
import { DumpType } from '../dumps.types'
export class CreateDumpItemDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) sessionId: number
	@ApiProperty()
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@IsNotEmpty()
	@MaxLength(10000)
	body: string
	@ApiProperty({ enum: DumpType }) @IsEnum(DumpType) type: DumpType
}
export class CreateDumpItemAdminDto extends CreateDumpItemDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) userId: number
}
export class UpdateDumpItemAdminDto {
	@ApiProperty()
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@IsNotEmpty()
	@MaxLength(10000)
	body: string
}
