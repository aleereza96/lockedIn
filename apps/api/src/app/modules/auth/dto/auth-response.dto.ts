import { ApiProperty } from '@nestjs/swagger'
import { UserResponseDto } from '../../users/dto/user-response.dto'
import { TokenDto } from './token.dto'
export class AuthResponseDto {
	@ApiProperty({ type: UserResponseDto }) user: UserResponseDto
	@ApiProperty({ type: [String] }) permissions: string[]
	@ApiProperty({ type: TokenDto }) token: TokenDto
}
