import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	Request,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { ReflectionsService } from './reflections.service'
import {
	CreateReflectionDto,
	UpdateReflectionDto,
	ReflectionResponseDto
} from './dto/user-reflection.dto'
import {
	ReflectionAdminResponseDto,
	UpdateReflectionAdminDto
} from './dto/admin-reflection.dto'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import type { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { User } from '../users/entities/user.entity'
@ApiTags('Reflections')
@ApiBearerAuth()
@Controller('reflections')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class UserReflectionsController {
	constructor(private readonly reflections: ReflectionsService) {}
	@Post()
	@ApiGlobalResponse(ReflectionResponseDto)
	create(@Request() req: { user: User }, @Body() dto: CreateReflectionDto) {
		return this.reflections.createByUser(req.user, dto)
	}
	@Get()
	@ApiPaginatedResponse(ReflectionResponseDto)
	findAll(
		@Request() req: { user: User },
		@PaginationParams() pagination: PaginationRequest
	) {
		return this.reflections.findAllByUser(req.user, pagination)
	}
	@Get('session/:sessionId')
	@ApiGlobalResponse(ReflectionResponseDto)
	findBySession(
		@Request() req: { user: User },
		@Param('sessionId', EntityIdPipe) sessionId: number
	) {
		return this.reflections.findBySession(req.user, sessionId)
	}
	@Get(':id')
	@ApiGlobalResponse(ReflectionResponseDto)
	findOne(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.reflections.findOneByUser(req.user, id)
	}
	@Put(':id')
	@ApiGlobalResponse(ReflectionResponseDto)
	update(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdateReflectionDto
	) {
		return this.reflections.updateByUser(req.user, id, dto)
	}
}
@ApiTags('Admin Reflections')
@ApiBearerAuth()
@AdminController('reflections')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class ReflectionsController {
	constructor(private readonly reflections: ReflectionsService) {}
	@Get()
	@Permissions('admin.reflection.read')
	@ApiPaginatedResponse(ReflectionAdminResponseDto)
	findAll(@PaginationParams() pagination: PaginationRequest) {
		return this.reflections.findAll(pagination)
	}
	@Get(':id')
	@Permissions('admin.reflection.read')
	@ApiGlobalResponse(ReflectionAdminResponseDto)
	findOne(@Param('id', EntityIdPipe) id: number) {
		return this.reflections.findOne(id)
	}
	@Put(':id')
	@Permissions('admin.reflection.update')
	@ApiGlobalResponse(ReflectionAdminResponseDto)
	update(
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdateReflectionAdminDto
	) {
		return this.reflections.update(id, dto)
	}
	@Delete(':id')
	@Permissions('admin.reflection.delete')
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.reflections.remove(id)
	}
}
