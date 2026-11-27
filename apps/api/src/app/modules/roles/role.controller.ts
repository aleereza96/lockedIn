import {
	Get,
	Post,
	Body,
	Param,
	Delete,
	Put,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import { RoleService } from './role.service'
import { CreateRoleDto } from './dto/create-role.dto'
import { UpdateRoleDto } from './dto/update-role.dto'
import { RoleResponseDto } from './dto/role-response.dto'
import {
	ApiBody,
	ApiOperation,
	ApiParam,
	ApiQuery,
	ApiTags
} from '@nestjs/swagger'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import { type PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'
import { AdminController } from '../../common/decorators/admin-controller.decorator'

@ApiTags('Roles')
@AdminController('role')
export class RoleController {
	constructor(private readonly roleService: RoleService) {}

	@Post()
	@Permissions('admin.roles.create')
	@ApiOperation({ summary: 'Create a new role' })
	@ApiBody({ type: CreateRoleDto })
	@ApiGlobalResponse(RoleResponseDto)
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	create(@Body() createRoleDto: CreateRoleDto): Promise<RoleResponseDto> {
		return this.roleService.create(createRoleDto)
	}

	@Get()
	@Permissions('admin.roles.read')
	@ApiOperation({ summary: 'Retrieve paginated roles list' })
	@ApiPaginatedResponse(RoleResponseDto)
	@ApiQuery({
		name: 'keyword',
		type: 'string',
		required: false,
		example: 'admin'
	})
	findAll(
		@PaginationParams() pagination: PaginationRequest
	): Promise<PaginationResponseDto<RoleResponseDto>> {
		return this.roleService.findAll(pagination)
	}

	@Get(':id')
	@Permissions('admin.roles.read')
	@ApiOperation({ description: 'Get role by id' })
	@ApiGlobalResponse(RoleResponseDto)
	@ApiParam({ name: 'id', type: 'number', description: 'Role ID' })
	findOne(@Param('id', EntityIdPipe) id: number): Promise<RoleResponseDto> {
		return this.roleService.findOne(+id)
	}

	@Put(':id')
	@Permissions('admin.roles.update')
	@ApiOperation({ description: 'Update role by id' })
	@ApiGlobalResponse(RoleResponseDto)
	@ApiBody({ type: UpdateRoleDto, description: 'New Role Data' })
	@ApiParam({ name: 'id', type: 'number', description: 'Role ID' })
	@UsePipes(
		new ValidationPipe({
			transform: true,
			whitelist: true,
			forbidNonWhitelisted: true
		})
	)
	update(
		@Param('id', EntityIdPipe) id: number,
		@Body() updateRoleDto: UpdateRoleDto
	): Promise<RoleResponseDto> {
		return this.roleService.update(+id, updateRoleDto)
	}

	@Delete(':id')
	@Permissions('admin.roles.delete')
	@ApiOperation({ summary: 'Delete Role by ID' })
	@ApiParam({ name: 'id', type: 'number', description: 'Role ID' })
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.roleService.remove(+id)
	}
	@Put(':id/users/:userId')
	@Permissions('admin.roles.assign')
	assign(
		@Param('id', EntityIdPipe) id: number,
		@Param('userId', EntityIdPipe) userId: number
	) {
		return this.roleService.assignUser(id, userId)
	}
	@Delete(':id/users/:userId')
	@Permissions('admin.roles.assign')
	revoke(
		@Param('id', EntityIdPipe) id: number,
		@Param('userId', EntityIdPipe) userId: number
	) {
		return this.roleService.revokeUser(id, userId)
	}
}
