import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsEmail, IsString, MaxLength, ValidateIf } from 'class-validator'
export class CreateProfileDto {
	@ApiPropertyOptional()
	@ValidateIf((_object, value) => value !== undefined)
	@IsString()
	@MaxLength(100)
	firstName?: string
	@ApiPropertyOptional()
	@ValidateIf((_object, value) => value !== undefined)
	@IsString()
	@MaxLength(100)
	lastName?: string
	@ApiPropertyOptional({
		description: 'Profile contact email; does not change account login email'
	})
	@ValidateIf((_object, value) => value !== undefined)
	@IsEmail()
	@MaxLength(254)
	email?: string
	@ApiPropertyOptional()
	@ValidateIf((_object, value) => value !== undefined)
	@IsString()
	@MaxLength(2048)
	avatar?: string
}
