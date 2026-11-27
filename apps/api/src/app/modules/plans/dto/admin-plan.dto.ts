import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import {
	IsNotEmpty,
	IsString,
	IsInt,
	IsBoolean,
	IsOptional,
	ValidateIf,
	Min,
	Max,
	MaxLength
} from 'class-validator'

export class CreatePlanAdminDto {
	@ApiProperty({
		type: String,
		required: true,
		description: 'Name of the plan'
	})
	@IsString()
	@MaxLength(500)
	@IsNotEmpty()
	name: string

	@ApiProperty({
		type: String,
		required: true,
		description: 'Display name of the plan'
	})
	@IsString()
	@MaxLength(500)
	@IsNotEmpty()
	displayName: string

	@ApiProperty({
		type: String,
		required: true,
		description: 'Description of the plan'
	})
	@IsString()
	@MaxLength(500)
	@IsNotEmpty()
	description: string

	@ApiPropertyOptional({
		type: Number,
		description:
			'Starting session length in seconds. null means user sets their own.'
	})
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(2147483647)
	defaultSessionSecs: number | null

	@ApiPropertyOptional({
		type: Boolean,
		description: ''
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsBoolean()
	escalationEnabled: boolean

	@ApiPropertyOptional({
		type: Number,
		description: 'Minimum sessions logged before suggestions start showing.'
	})
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(2147483647)
	escalationMinSessions: number | null

	@ApiPropertyOptional({
		type: Number,
		description:
			'How much longer to suggest each time, as a percentage of current average.'
	})
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(2147483647)
	escalationStepPercent: number | null

	@ApiPropertyOptional({
		type: Number,
		description: 'Stop suggesting beyond this duration. null means no ceiling.'
	})
	@IsOptional()
	@IsInt()
	@Min(1)
	@Max(2147483647)
	escalationCeilingSecs: number | null
}

export class UpdatePlanAdminDto extends PartialType(CreatePlanAdminDto, {
	skipNullProperties: false
}) {}

export class PlanResponseAdminDto {
	@ApiProperty({ type: Number, description: 'ID of the plan' })
	id: number

	@ApiProperty({ type: String, description: 'Name of the plan' })
	name: string

	@ApiProperty({ type: String, description: 'Display name of the plan' })
	displayName: string

	@ApiProperty({ type: String, description: 'Description of the plan' })
	description: string

	@ApiPropertyOptional({
		type: Number,
		description:
			'Starting session length in seconds. null means user sets their own.'
	})
	defaultSessionSecs: number | null

	@ApiProperty({
		type: Boolean,
		description: ''
	})
	escalationEnabled: boolean

	@ApiProperty({
		type: Number,
		description: 'Minimum sessions logged before suggestions start showing.'
	})
	escalationMinSessions: number | null

	@ApiProperty({
		type: Number,
		description:
			'How much longer to suggest each time, as a percentage of current average.'
	})
	escalationStepPercent: number | null

	@ApiProperty({
		type: Number,
		description: 'Stop suggesting beyond this duration. null means no ceiling.'
	})
	escalationCeilingSecs: number | null

	@ApiProperty({ type: String, description: 'Creation timestamp' })
	createdAt: Date

	@ApiProperty({ type: String, description: 'Update timestamp' })
	updatedAt: Date
}
