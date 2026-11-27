import {
	Body,
	Controller,
	Get,
	Put,
	Request,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { User } from '../users/entities/user.entity'
import { ProgressionService } from './progression.service'
import {
	UpdateProgressionSettingsDto,
	ProgressionSettingsDto,
	ProgressionSuggestionDto
} from './progression.dto'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
@ApiTags('Progression')
@ApiBearerAuth()
@Controller('progression')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class ProgressionController {
	constructor(private readonly progression: ProgressionService) {}
	@Get('settings')
	@ApiGlobalResponse(ProgressionSettingsDto)
	settings(@Request() req: { user: User }) {
		return this.progression.settings(req.user)
	}
	@Put('settings')
	@ApiGlobalResponse(ProgressionSettingsDto)
	update(
		@Request() req: { user: User },
		@Body() dto: UpdateProgressionSettingsDto
	) {
		return this.progression.updateSettings(req.user, dto)
	}
	@Get('suggestion')
	@ApiGlobalResponse(ProgressionSuggestionDto)
	suggestion(@Request() req: { user: User }) {
		return this.progression.suggestion(req.user)
	}
}
