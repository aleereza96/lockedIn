import { ApiProperty } from '@nestjs/swagger'
import { PlanResponseUserDto } from '../../plans/dto/user-plan.dto'
export class UserResponseDto {
	@ApiProperty() id: string
	@ApiProperty() username: string
	@ApiProperty() email: string
	@ApiProperty({ nullable: true, type: String }) emailVerifiedAt: string | null
	@ApiProperty({ type: PlanResponseUserDto, nullable: true })
	plan: PlanResponseUserDto | null
	@ApiProperty() avgSessionSecs: number
	@ApiProperty() totalSessions: number
}
