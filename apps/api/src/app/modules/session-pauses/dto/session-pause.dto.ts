import { ApiProperty } from '@nestjs/swagger'
export class CreateSessionPauseDto {
	sessionId: number
	pausedAt: Date
	resumedAt: Date | null
	durationSecs: number | null
}
export class UpdateSessionPauseDto {
	resumedAt?: Date | null
	durationSecs?: number | null
}
export class SessionPauseResponseDto {
	@ApiProperty() id: number
	@ApiProperty() sessionId: number
	@ApiProperty() pausedAt: Date
	@ApiProperty({ type: Date, nullable: true }) resumedAt: Date | null
	@ApiProperty({ type: Number, nullable: true }) durationSecs: number | null
	@ApiProperty() createdAt: Date
	@ApiProperty() updatedAt: Date
}
