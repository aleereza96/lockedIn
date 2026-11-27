import {
	Controller,
	Post,
	Body,
	UsePipes,
	ValidationPipe,
	Get,
	Request
} from '@nestjs/common'
import { AuthService } from './services/auth.service'

import { RegisterDto } from './dto/register.dto'
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger'
import { LoginDto } from './dto/login.dto'
import { AuthResponseDto } from './dto/auth-response.dto'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { UsersService } from '../users/users.service'
import { User } from '../users/entities/user.entity'
import { UserResponseDto } from '../users/dto/user-response.dto'
import { Public } from '../../common/decorators/public.decorator'

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly users: UsersService
	) {}
	@Get('me')
	@ApiGlobalResponse(UserResponseDto)
	me(@Request() req: { user: User }): Promise<UserResponseDto> {
		return this.users.findOne(req.user.id)
	}

	@Post('login')
	@ApiOperation({ summary: 'Log in an existing user' })
	@ApiBody({ type: LoginDto })
	@ApiGlobalResponse(AuthResponseDto)
	@Public()
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	public async login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
		return this.authService.authenticate(dto.username, dto.password)
	}

	@Post('register')
	@ApiOperation({ summary: 'Signing up new user' })
	@ApiBody({ type: RegisterDto })
	@ApiGlobalResponse(AuthResponseDto)
	@Public()
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	public async register(@Body() data: RegisterDto): Promise<AuthResponseDto> {
		return this.authService.register(data)
	}

	@Post('logout')
	@ApiOperation({ summary: 'Logging out user' })
	public async logout(
		@Request() req: { user: User; accessToken: string }
	): Promise<boolean> {
		await this.authService.logout(req.user, req.accessToken)
		return true
	}
}
