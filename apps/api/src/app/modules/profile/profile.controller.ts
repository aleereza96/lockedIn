import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Put,
	Request,
	UsePipes,
	ValidationPipe
} from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { ProfileService } from './profile.service'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ProfileResponseDto } from './dto/profile-response.dto'
import { ApiGlobalResponse } from '../../common/decorators/api-global-response.decorators'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { EntityIdPipe } from '../../common/pipes/entity-id.pipe'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { User } from '../users/entities/user.entity'
@ApiTags('Profile')
@Controller('profile')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class ProfileController {
	constructor(private readonly service: ProfileService) {}
	@Get('me')
	@ApiGlobalResponse(ProfileResponseDto)
	me(@Request() req: { user: User }) {
		return this.service.findByUser(req.user)
	}
	@Put('me')
	@ApiGlobalResponse(ProfileResponseDto)
	save(@Request() req: { user: User }, @Body() dto: UpdateProfileDto) {
		return this.service.saveForUser(req.user, dto)
	}

	@Get(':id')
	@ApiGlobalResponse(ProfileResponseDto)
	findOne(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number
	) {
		return this.service.findByUser(req.user, id)
	}
	@Put(':id')
	@ApiGlobalResponse(ProfileResponseDto)
	update(
		@Request() req: { user: User },
		@Param('id', EntityIdPipe) id: number,
		@Body() dto: UpdateProfileDto
	) {
		return this.service.updateByUser(req.user, id, dto)
	}
}
@ApiTags('Admin Profiles')
@AdminController('profile')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
export class ProfileAdminController {
	constructor(private readonly service: ProfileService) {}
	@Get(':id')
	@Permissions('admin.profiles.read')
	@ApiGlobalResponse(ProfileResponseDto)
	findOne(@Param('id', EntityIdPipe) id: number) {
		return this.service.findOne(id)
	}
	@Put(':id')
	@Permissions('admin.profiles.update')
	@ApiGlobalResponse(ProfileResponseDto)
	update(@Param('id', EntityIdPipe) id: number, @Body() dto: UpdateProfileDto) {
		return this.service.update(id, dto)
	}
	@Delete(':id')
	@Permissions('admin.profiles.delete')
	remove(@Param('id', EntityIdPipe) id: number) {
		return this.service.remove(id)
	}
}
