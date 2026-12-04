import { Transform } from 'class-transformer'
import {
	IsByteLength,
	IsEmail,
	IsString,
	IsStrongPassword,
	Matches,
	MaxLength
} from 'class-validator'
import { EqualsProperty } from '../../../common/helpers/utils'
export class RecoveryEmailDto {
	@Transform(({ value }: { value: unknown }) =>
		typeof value === 'string' ? value.trim().toLowerCase() : value
	)
	@IsEmail()
	@MaxLength(254)
	email: string
}
export class ActionTokenDto {
	@IsString() @Matches(/^[a-f0-9]{64}$/) token: string
}
export class ResetPasswordDto extends ActionTokenDto {
	@IsString()
	@IsStrongPassword()
	@IsByteLength(8, 72)
	@MaxLength(72)
	password: string
	@IsString() @EqualsProperty('password') confirmPassword: string
}
