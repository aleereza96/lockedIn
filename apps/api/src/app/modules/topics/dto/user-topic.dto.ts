import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
	IsNotEmpty,
	IsString,
	IsOptional,
	IsHexColor,
	IsInt,
	Min,
	Max,
	MaxLength
} from 'class-validator'
export class CreateTopicDto {
	@ApiProperty()
	@Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
	@IsString()
	@IsNotEmpty()
	@MaxLength(200)
	label: string
	@ApiPropertyOptional({ nullable: true }) @IsOptional() @IsHexColor() color?:
		string | null
	@ApiPropertyOptional({ type: Number, nullable: true })
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(2147483647)
	parentId?: number | null
}
export class UpdateTopicDto extends PartialType(CreateTopicDto, {
	skipNullProperties: false
}) {}
export class TopicResponseDto {
	@ApiProperty() id: number
	@ApiProperty() label: string
	@ApiProperty({ type: String, nullable: true }) color: string | null
	@ApiProperty({ type: Number, nullable: true }) parentId: number | null
	@ApiProperty({ description: 'Completed and saved sessions only' })
	sessionCount: number
	@ApiProperty() totalFocusSecs: number
	@ApiProperty({ type: Date, nullable: true }) lastStudiedAt: Date | null
	@ApiProperty({ type: String, nullable: true }) latestReflectionSnippet:
		string | null
	@ApiProperty() createdAt: Date
}
