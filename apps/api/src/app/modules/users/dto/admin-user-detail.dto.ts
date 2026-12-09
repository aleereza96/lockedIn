import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { UserResponseDto } from './user-response.dto'

class AssignedRoleDto {
	@ApiProperty() id: string
	@ApiProperty() name: string
}

export class AdminUserDetailDto extends UserResponseDto {
	@ApiPropertyOptional({ type: Number, nullable: true })
	profileId?: number | null

	@ApiPropertyOptional({ type: [AssignedRoleDto] })
	roles?: AssignedRoleDto[]
}
