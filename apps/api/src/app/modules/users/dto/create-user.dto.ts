import { ApiProperty } from '@nestjs/swagger'
import {
	IsByteLength,
	IsEmail,
	IsString,
	IsStrongPassword,
	Matches,
	MaxLength
} from 'class-validator'
import { Transform } from 'class-transformer'
export class CreateUserDto {
	@ApiProperty()
	@Transform(({ value }) =>
		typeof value === 'string' ? value.trim().toLowerCase() : value
	)
	@IsString()
	@Matches(/^[a-z0-9_]{3,20}$/, {
		message: 'username must be 3–20 lowercase letters, numbers or underscores'
	})
	username: string
	@ApiProperty()
	@Transform(({ value }) =>
		typeof value === 'string' ? value.trim().toLowerCase() : value
	)
	@IsEmail()
	@MaxLength(254)
	email: string
	@ApiProperty({ minLength: 8, maxLength: 72 })
	@IsString()
	@IsStrongPassword()
	@IsByteLength(8, 72)
	@MaxLength(72)
	password: string
}
