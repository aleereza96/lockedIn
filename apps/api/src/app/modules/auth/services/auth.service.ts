import { Injectable, UnauthorizedException } from '@nestjs/common'
import { UsersService } from '../../users/users.service'
import { TokenService } from './token.service'
import { RegisterDto } from '../dto/register.dto'
import { AuthResponseDto } from '../dto/auth-response.dto'
import { AuthMapper } from '../auth.mapper'
import { JwtPayload } from '../dto/jwt-payload.dto'
import { User } from '../../users/entities/user.entity'
import { UserMapper } from '../../users/users.mapper'

@Injectable()
export class AuthService {
	constructor(
		private readonly userService: UsersService,
		private readonly tokenService: TokenService,
		private readonly userMapper: UserMapper
	) {}

	async validateUser(
		identifier: string,
		password: string
	): Promise<User | null> {
		const user = await this.userService.findUserByUsername(identifier)
		if (
			!user ||
			!(await this.userService.matchPassword(password, user.password))
		)
			return null
		delete (user as Partial<User>).password
		return user
	}
	async authenticate(
		identifier: string,
		password: string
	): Promise<AuthResponseDto> {
		const user = await this.validateUser(identifier, password)
		if (!user) throw new UnauthorizedException('Invalid credentials')
		return this.login(user)
	}

	public async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
		const createUserDto = AuthMapper.toCreateUserDto(registerDto)
		const user = await this.userService.create(createUserDto, {
			invitation: registerDto.invitation
		})
		const payload: JwtPayload = {
			id: `${user.id}`,
			username: user.username,
			authVersion: 0
		}

		const token = await this.tokenService.generateAuthToken(payload)
		const permissions = []

		return {
			user,
			permissions,
			token
		}
	}

	public async login(user: User): Promise<AuthResponseDto> {
		const payload: JwtPayload = {
			id: `${user.id}`,
			username: user.username,
			authVersion: user.authVersion
		}
		const token = await this.tokenService.generateAuthToken(payload)
		const permissions = [
			...new Set(
				(user.roles ?? []).flatMap((role) =>
					role.permissions
						.filter((permission) => permission.active)
						.map((permission) => permission.slug)
				)
			)
		]
		const authorizedUser = this.userMapper.toDto(user)

		return {
			user: authorizedUser,
			permissions,
			token
		}
	}

	public async logout(user: User, token: string) {
		return await this.tokenService.saveTokenOnBlacklist(token, user.username)
	}
}
