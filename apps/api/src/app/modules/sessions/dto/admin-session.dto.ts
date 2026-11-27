import { ApiProperty } from '@nestjs/swagger'
import { SessionResponseDto } from './user-session.dto'
export class SessionAdminResponseDto extends SessionResponseDto {
	@ApiProperty() userId: number
}
