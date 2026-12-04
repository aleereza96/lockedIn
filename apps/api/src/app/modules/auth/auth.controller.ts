import {
	Controller,
	Post,
	Body,
	UsePipes,
	ValidationPipe,
	Get,
	Request,
	UseGuards
} from '@nestjs/common'
import { AccountRecoveryService } from './services/account-recovery.service'
import { AuthThrottleGuard } from './guards/auth-throttle.guard'
import {
	RecoveryEmailDto,
	ResetPasswordDto,
	ActionTokenDto
} from './dto/recovery.dto'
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
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly users: UsersService,
		private readonly recovery: AccountRecoveryService
	) {}
	@Get('me')
	@ApiGlobalResponse(UserResponseDto)
	me(@Request() req: { user: User }): Promise<UserResponseDto> {
		return this.users.findOne(req.user.id)
	}

	@UseGuards(AuthThrottleGuard)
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

	@UseGuards(AuthThrottleGuard)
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

	@Public()
	@UseGuards(AuthThrottleGuard)
	@Post('forgot-password')
	forgotPassword(@Body() dto: RecoveryEmailDto) {
		return this.recovery.request(dto.email, 'reset')
	}

	@Public()
	@UseGuards(AuthThrottleGuard)
	@Post('reset-password')
	resetPassword(@Body() dto: ResetPasswordDto) {
		return this.recovery.consume(dto.token, 'reset', dto.password)
	}

	@Public()
	@UseGuards(AuthThrottleGuard)
	@Post('request-verification')
	requestVerification(@Body() dto: RecoveryEmailDto) {
		return this.recovery.request(dto.email, 'verify')
	}

	@Public()
	@UseGuards(AuthThrottleGuard)
	@Post('verify-email')
	verifyEmail(@Body() dto: ActionTokenDto) {
		return this.recovery.consume(dto.token, 'verify')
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
