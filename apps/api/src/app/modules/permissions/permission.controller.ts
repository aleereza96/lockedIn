import {
	Body,
	Delete,
	Get,
	Param,
	Post,
	Put,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { PermissionService } from './permission.service'
import { PermissionResponseDto } from './dto/permission-response.dto'
import { CreatePermissionDto, UpdatePermissionDto } from './dto/permission.dto'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import type { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import { Permissions } from './decorators/permissions.decorator'
@ApiTags('Admin Permissions')
@AdminController('permission')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class PermissionController {
	constructor(private readonly service: PermissionService) {}
	@Get()
	@Permissions('admin.permissions.read')
	@ApiPaginatedResponse(PermissionResponseDto)
	findAll(@PaginationParams() pagination: PaginationRequest) {
		return this.service.findAll(pagination)
	}
	@Get(':id')
	@Permissions('admin.permissions.read')
	@ApiGlobalResponse(PermissionResponseDto)
	findOne(@Param('id', EntityIdPipe) id: number) {
		return this.service.findOne(id)
	}
	@Post()
	@Permissions('admin.permissions.create')
	@ApiGlobalResponse(PermissionResponseDto)
	create(@Body() dto: CreatePermissionDto) {
		return this.service.create(dto)
	}
	@Put(':id')
	@Permissions('admin.permissions.update')
	@ApiGlobalResponse(PermissionResponseDto)
	update(
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdatePermissionDto
	) {
		return this.service.update(id, dto)
	}
	@Delete(':id')
	@Permissions('admin.permissions.delete')
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.service.remove(id)
	}
}
