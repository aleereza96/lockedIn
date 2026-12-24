import {
	Controller,
	Get,
	Put,
	Body,
	Param,
	Request,
	UsePipes,
	ValidationPipe,
	Header
} from '@nestjs/common'
import {
	ArrayMaxSize,
	IsArray,
	IsIn,
	IsString,
	MaxLength
} from 'class-validator'
import { DataSource } from 'typeorm'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { Reflection } from '../reflections/entities/reflection.entity'
import { FeaturesService } from './features.service'
import { modes, type Mode } from './registry'

class UpdateFlag {
	@IsIn(modes) mode: Mode
	@IsArray()
	@ArrayMaxSize(100)
	@IsString({ each: true })
	@MaxLength(20, { each: true })
	testers: string[]
}

@AdminController('features')
export class AdminFeaturesController {
	constructor(private readonly flags: FeaturesService) {}
	@Get()
	@Header('Cache-Control', 'no-store')
	@Permissions('admin.features.read')
	list() {
		return this.flags.list()
	}

	@Put(':key')
	@Permissions('admin.features.read', 'admin.features.update')
	@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
	update(@Param('key') key: string, @Body() input: UpdateFlag) {
		return this.flags.update(key, input.mode, input.testers)
	}
}

@Controller('features')
export class FeaturesController {
	constructor(
		private readonly flags: FeaturesService,
		private readonly source: DataSource
	) {}
	@Get()
	@Header('Cache-Control', 'no-store')
	current(@Request() req: { user: { id: number } }) {
		return this.flags.forUser(req.user.id)
	}

	@Get('reflection-count')
	@Header('Cache-Control', 'no-store')
	async reflectionCount(@Request() req: { user: { id: number } }) {
		await this.flags.requireEnabled(req.user.id, 'progress.reflection-count')
		return {
			count: await this.source
				.getRepository(Reflection)
				.countBy({ userId: req.user.id })
		}
	}
}
