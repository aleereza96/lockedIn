import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Query,
	Post,
	Put,
	Request,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { ActivityDto, ActivityQueryDto } from './dto/activity.dto'
import { SessionsService } from './sessions.service'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import type { PaginationRequest } from '../../common/interfaces/pagination.interface'
import {
	EndSessionDto,
	SessionResponseDto,
	StartSessionDto,
	SessionActionDto,
	UpdateSessionNotesDto
} from './dto/user-session.dto'
import { SessionAdminResponseDto } from './dto/admin-session.dto'
import { User } from '../users/entities/user.entity'
@ApiTags('Sessions')
@ApiBearerAuth()
@Controller('sessions')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class SessionsController {
	constructor(private readonly sessions: SessionsService) {}
	@Post('start')
	@ApiGlobalResponse(SessionResponseDto)
	start(@Request() req: { user: User }, @Body() dto: StartSessionDto) {
		return this.sessions.start(req.user, dto)
	}
	@Post('stop')
	@ApiGlobalResponse(SessionResponseDto)
	stop(@Request() req: { user: User }, @Body() dto: EndSessionDto) {
		return this.sessions.stop(req.user, dto)
	}
	@Post('pause')
	@ApiGlobalResponse(SessionResponseDto)
	pause(@Request() req: { user: User }, @Body() dto: SessionActionDto) {
		return this.sessions.pause(req.user, dto.sessionId)
	}
	@Post('resume')
	@ApiGlobalResponse(SessionResponseDto)
	resume(@Request() req: { user: User }, @Body() dto: SessionActionDto) {
		return this.sessions.resume(req.user, dto.sessionId)
	}
	@Put('notes')
	@ApiGlobalResponse(SessionResponseDto)
	notes(@Request() req: { user: User }, @Body() dto: UpdateSessionNotesDto) {
		return this.sessions.updateNotes(req.user, dto)
	}
	@Get('active-session')
	@ApiGlobalResponse(SessionResponseDto)
	active(@Request() req: { user: User }) {
		return this.sessions.getActiveSession(req.user)
	}
	@Get()
	@ApiPaginatedResponse(SessionResponseDto)
	findAll(
		@Request() req: { user: User },
		@PaginationParams() pagination: PaginationRequest
	) {
		return this.sessions.findAllByUser(req.user, pagination)
	}
	@Get('activity')
	@ApiGlobalResponse(ActivityDto)
	activity(@Request() req: { user: User }, @Query() query: ActivityQueryDto) {
		return this.sessions.activity(req.user, query.timeZone)
	}
	@Get(':id')
	@ApiGlobalResponse(SessionResponseDto)
	findOne(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.sessions.findOneByUser(req.user, id)
	}
}
@ApiTags('Admin Sessions')
@ApiBearerAuth()
@AdminController('sessions')
export class SessionsAdminController {
	constructor(private readonly sessions: SessionsService) {}
	@Get()
	@Permissions('admin.session.read')
	@ApiPaginatedResponse(SessionAdminResponseDto)
	findAll(@PaginationParams() pagination: PaginationRequest) {
		return this.sessions.findAll(pagination)
	}
	@Get(':id')
	@Permissions('admin.session.read')
	@ApiGlobalResponse(SessionAdminResponseDto)
	findOne(@Param('id', EntityIdPipe) id: number) {
		return this.sessions.findOne(id)
	}
	@Put(':id')
	@Permissions('admin.session.update')
	@ApiGlobalResponse(SessionAdminResponseDto)
	pause(@Param('id', EntityIdPipe) id: number) {
		return this.sessions.pauseById(id)
	}
	@Delete(':id')
	@Permissions('admin.session.delete')
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.sessions.remove(id)
	}
}
