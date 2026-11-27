import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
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
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger'
import { EdgesService } from './edges.service'
import { CreateEdgeDto, UpdateEdgeDto, EdgeResponseDto } from './dto/edge.dto'
import { User } from '../users/entities/user.entity'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator'
import { PaginationParams } from '../../common/decorators/pagination-param.decorator'
import type { PaginationRequest } from '../../common/interfaces/pagination.interface'
@ApiTags('Edges')
@ApiBearerAuth()
@Controller('edges')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class EdgesController {
	constructor(private readonly edges: EdgesService) {}
	@Post()
	@ApiGlobalResponse(EdgeResponseDto)
	create(@Request() req: { user: User }, @Body() dto: CreateEdgeDto) {
		return this.edges.create(req.user, dto)
	}
	@Get()
	@ApiPaginatedResponse(EdgeResponseDto)
	findAll(
		@Request() req: { user: User },
		@PaginationParams() pagination: PaginationRequest
	) {
		return this.edges.findAll(req.user, pagination)
	}
	@Get(':id')
	@ApiGlobalResponse(EdgeResponseDto)
	findOne(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.edges.findOne(req.user, id)
	}
	@Put(':id')
	@ApiGlobalResponse(EdgeResponseDto)
	update(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdateEdgeDto
	) {
		return this.edges.update(req.user, id, dto)
	}
	@Delete(':id')
	remove(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.edges.remove(req.user, id)
	}
}
