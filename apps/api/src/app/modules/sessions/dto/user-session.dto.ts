import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import {
	IsInt,
	Min,
	Max,
	IsString,
	MaxLength,
	ValidateIf
} from 'class-validator'
import { SessionStatus, FocusRating } from '../sessions.types'
import { SessionPauseResponseDto } from '../../session-pauses/dto/session-pause.dto'
export class StartSessionDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) topicId: number
	@ApiPropertyOptional({
		description:
			'Required for custom-duration plans; otherwise defaults to current average or plan duration'
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsInt()
	@Min(1)
	@Max(86400)
	targetSecs?: number
}
export class SessionActionDto {
	@ApiProperty() @IsInt() @Min(1) @Max(2147483647) sessionId: number
}
export class EndSessionDto extends SessionActionDto {
	@ApiPropertyOptional()
	@ValidateIf((_object, value) => value !== undefined)
	@IsString()
	@MaxLength(100000)
	notes?: string
}
export class UpdateSessionNotesDto extends SessionActionDto {
	@ApiProperty() @IsString() @MaxLength(100000) notes: string
}
export class SessionResponseDto {
	@ApiProperty() id: number
	@ApiProperty() topicId: number
	@ApiProperty() startedAt: Date
	@ApiProperty({ type: Date, nullable: true }) endedAt: Date | null
	@ApiProperty() durationSecs: number
	@ApiProperty() netFocusSecs: number
	@ApiProperty() targetSecs: number
	@ApiProperty() hitGoal: boolean
	@ApiProperty({ enum: SessionStatus }) status: SessionStatus
	@ApiProperty() isPaused: boolean
	@ApiProperty({ type: Date, nullable: true }) autoClosedAt: Date | null
	@ApiProperty({ type: String, nullable: true }) notes: string | null
	@ApiProperty({ enum: FocusRating, nullable: true })
	focusRating: FocusRating | null
	@ApiProperty({ type: [SessionPauseResponseDto] })
	pauses: SessionPauseResponseDto[]
	@ApiProperty() createdAt: Date
}
