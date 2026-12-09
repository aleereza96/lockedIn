import {
	Get,
	Post,
	Body,
	Param,
	Request,
	Delete,
	Put,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { CreateUserDto } from './dto/create-user.dto'
import { UpdateUserDto } from './dto/update-user.dto'
import { UserResponseDto } from './dto/user-response.dto'
import { AdminUserDetailDto } from './dto/admin-user-detail.dto'
import { User } from './entities/user.entity'
import {
	ApiBody,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags
} from '@nestjs/swagger'
import { UsersService } from './users.service'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import type { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { AdminController } from '../../common/decorators/admin-controller.decorator'

@ApiTags('Users')
@AdminController('users')
export class UsersController {
	constructor(private readonly userService: UsersService) {}

	@Post()
	@Permissions('admin.users.create')
	@ApiOperation({ summary: 'Create a new user' })
	@ApiBody({ type: CreateUserDto })
	@ApiGlobalResponse(UserResponseDto)
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
		return this.userService.create(createUserDto)
	}

	@Get()
	@Permissions('admin.users.read')
	@ApiOperation({ summary: 'Retrieve paginated users list' })
	@ApiPaginatedResponse(UserResponseDto)
	@ApiQuery({
		name: 'keyword',
		type: 'string',
		required: false,
		example: 'admin'
	})
	findAll(
		@PaginationParams() pagination: PaginationRequest
	): Promise<PaginationResponseDto<UserResponseDto>> {
		return this.userService.findAll(pagination)
	}

	@Get(':id')
	@Permissions('admin.users.read')
	@ApiOperation({ description: 'Get user by id' })
	@ApiGlobalResponse(AdminUserDetailDto)
	@ApiParam({ name: 'id', type: 'number', description: 'User ID' })
	findOne(
		@Param('id') id: string,
		@Request() req: { user: User }
	): Promise<AdminUserDetailDto> {
		return this.userService.findOne(+id, req.user)
	}

	@Put(':id')
	@Permissions('admin.users.update')
	@ApiOperation({ description: 'Update user by id' })
	@ApiGlobalResponse(UserResponseDto)
	@ApiBody({ type: UpdateUserDto, description: 'New User Data' })
	@ApiParam({ name: 'id', type: 'number', description: 'User ID' })
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	update(
		@Param('id') id: string,
		@Body() updateUserDto: UpdateUserDto
	): Promise<UserResponseDto> {
		return this.userService.update(+id, updateUserDto)
	}

	@Delete(':id')
	@Permissions('admin.users.delete')
	@ApiOperation({ summary: 'Delete User by ID' })
	@ApiParam({ name: 'id', type: 'number', description: 'User ID' })
	remove(@Param('id') id: string) {
		return this.userService.remove(+id)
	}
}
