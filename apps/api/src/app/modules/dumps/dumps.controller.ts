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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { DumpsService } from './dumps.service'
import {
	CreateDumpItemDto,
	CreateDumpItemAdminDto,
	UpdateDumpItemAdminDto
} from './dto/create-dump.dto'
import {
	DumpItemResponseDto,
	SessionDumpResponseDto
} from './dto/dump-response.dto'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { User } from '../users/entities/user.entity'
import type { DumpsPaginationRequest } from './dumps.types'
@ApiTags('Dumps')
@ApiBearerAuth()
@Controller('dumps')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class DumpsController {
	constructor(private readonly dumps: DumpsService) {}
	@Post()
	@ApiGlobalResponse(SessionDumpResponseDto)
	create(@Request() req: { user: User }, @Body() dto: CreateDumpItemDto) {
		return this.dumps.createSessionDump(req.user, dto)
	}
	@Get()
	@ApiPaginatedResponse(SessionDumpResponseDto)
	findAll(
		@Request() req: { user: User },
		@PaginationParams() pagination: DumpsPaginationRequest
	) {
		return this.dumps.findAllUserDumps(req.user, pagination)
	}
	@Get(':sessionId')
	@ApiGlobalResponse(SessionDumpResponseDto)
	findOne(
		@Request() req: { user: User },
		@Param('sessionId', EntityIdPipe) id: number
	) {
		return this.dumps.findBySessionId(req.user, id)
	}
	@Delete('empty-trash')
	@ApiOperation({
		summary:
			'Acknowledge hidden trash; retained for analytics, never returned to users'
	})
	emptyTrash(@Request() req: { user: User }) {
		return this.dumps.emptyTrash(req.user)
	}
	@Delete('items/:id')
	removeSaved(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.dumps.removeSavedItem(req.user, id)
	}
}
@ApiTags('Admin Dumps')
@ApiBearerAuth()
@AdminController('dumps')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class DumpsAdminController {
	constructor(private readonly dumps: DumpsService) {}
	@Post()
	@Permissions('admin.dumps.create')
	@ApiGlobalResponse(DumpItemResponseDto)
	create(@Body() dto: CreateDumpItemAdminDto) {
		return this.dumps.create(dto)
	}
	@Get()
	@Permissions('admin.dumps.read')
	@ApiPaginatedResponse(DumpItemResponseDto)
	findAll(@PaginationParams() pagination: DumpsPaginationRequest) {
		return this.dumps.findAll(pagination)
	}
	@Get(':id')
	@Permissions('admin.dumps.read')
	@ApiGlobalResponse(DumpItemResponseDto)
	findOne(@Param('id', EntityIdPipe) id: number) {
		return this.dumps.findOne(id)
	}
	@Put(':id')
	@Permissions('admin.dumps.update')
	@ApiGlobalResponse(DumpItemResponseDto)
	update(
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdateDumpItemAdminDto
	) {
		return this.dumps.update(id, dto)
	}
	@Delete(':id')
	@Permissions('admin.dumps.delete')
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.dumps.remove(id)
	}
}
