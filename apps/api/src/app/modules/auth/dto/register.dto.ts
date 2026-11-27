import { ApiProperty } from '@nestjs/swagger'
import { IsString } from 'class-validator'
import { CreateUserDto } from '../../users/dto/create-user.dto'
import { EqualsProperty } from '../../../common/helpers/utils'
export class RegisterDto extends CreateUserDto {
	@ApiProperty()
	@IsString()
	@EqualsProperty('password')
	confirmPassword: string
}
