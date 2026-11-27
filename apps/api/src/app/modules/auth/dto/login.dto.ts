import { ApiProperty } from '@nestjs/swagger'
import { IsByteLength, IsNotEmpty, IsString, MaxLength } from 'class-validator'
export class LoginDto {
	@ApiProperty({ description: 'Username or email' })
	@IsString()
	@IsNotEmpty()
	@MaxLength(254)
	username: string
	@ApiProperty()
	@IsString()
	@IsNotEmpty()
	@MaxLength(72)
	@IsByteLength(1, 72)
	password: string
}
