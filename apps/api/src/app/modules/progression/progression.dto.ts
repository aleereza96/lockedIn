import { ApiProperty } from '@nestjs/swagger'
import { IsBoolean, ValidateIf } from 'class-validator'
export class UpdateProgressionSettingsDto {
	@ApiProperty({
		type: Boolean,
		nullable: true,
		description: 'null restores plan defaults'
	})
	@ValidateIf((_object, value) => value !== null)
	@IsBoolean()
	escalationEnabled: boolean | null
}
export class ProgressionSettingsDto {
	@ApiProperty() enabled: boolean
	@ApiProperty({ type: Boolean, nullable: true }) override: boolean | null
}
export class ProgressionSuggestionDto {
	@ApiProperty() eligible: boolean
	@ApiProperty({ type: Number, nullable: true }) suggestedTargetSecs:
		number | null
	@ApiProperty() currentAverageSecs: number
	@ApiProperty({ type: Number, nullable: true }) currentTargetSecs:
		number | null
	@ApiProperty() reason: string
}
