import {
	Body,
	Controller,
	Get,
	Post,
	UseGuards,
	UsePipes,
	ValidationPipe,
	Header,
	Param,
	ParseIntPipe,
	NotFoundException,
	Query,
	DefaultValuePipe,
	BadRequestException
} from '@nestjs/common'
import { IsString, Matches, MaxLength } from 'class-validator'
import { randomBytes, randomUUID } from 'node:crypto'
import { DataSource } from 'typeorm'
import { Public } from '../../common/decorators/public.decorator'
import { AdminController } from '../../common/decorators/admin-controller.decorator'
import { Permissions } from '../permissions/decorators/permissions.decorator'
import { AuthThrottleGuard } from './guards/auth-throttle.guard'
import { RecoveryEmailDto } from './dto/recovery.dto'
import { AuthMailService } from './services/auth-mail.service'
import { inviteDigest } from './beta'

class Feedback {
	@IsString() @MaxLength(2000) @Matches(/\S/) message: string
}

@Controller('beta')
@UsePipes(
	new ValidationPipe({
		transform: true,
		whitelist: true,
		forbidNonWhitelisted: true
	})
)
@UseGuards(AuthThrottleGuard)
export class BetaController {
	constructor(private readonly db: DataSource) {}
	@Public()
	@Post('requests')
	async requestBeta(@Body() input: RecoveryEmailDto) {
		await this.db.query(
			'INSERT INTO beta_requests(email) VALUES ($1) ON CONFLICT(email) DO NOTHING',
			[input.email]
		)
		return { received: true }
	}
	@Public()
	@Post('feedback')
	async feedback(@Body() input: Feedback) {
		await this.db.query('INSERT INTO beta_feedback(message) VALUES ($1)', [
			input.message.trim()
		])
		return { received: true }
	}
}

@AdminController('beta')
export class AdminBetaController {
	constructor(
		private readonly db: DataSource,
		private readonly mail: AuthMailService
	) {}
	@Get()
	@Permissions('admin.beta.read')
	@Header('Cache-Control', 'no-store')
	async inbox(
		@Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
		@Query('kind') kind = 'requests'
	) {
		if (page < 1 || page > 1000000 || !['requests', 'feedback'].includes(kind))
			throw new BadRequestException()
		const sql =
			kind === 'feedback'
				? 'SELECT id,message,created_at AS date FROM beta_feedback'
				: `SELECT id,email,requested_at AS date,
 CASE WHEN accepted_at IS NOT NULL THEN 'Joined' WHEN expires_at>now() THEN 'Invited' WHEN expires_at IS NOT NULL THEN 'Expired' ELSE 'Requested' END AS status FROM beta_requests`
		const items = await this.db.query(
			sql + ' ORDER BY id DESC LIMIT 26 OFFSET $1',
			[(page - 1) * 25]
		)
		return { items: items.slice(0, 25), more: items.length > 25 }
	}
	@Post(':id/invite')
	@Header('Cache-Control', 'no-store')
	@Permissions('admin.beta.read', 'admin.beta.invite')
	async invite(@Param('id', ParseIntPipe) id: number) {
		return this.db.transaction(async (manager) => {
			const [row] = await manager.query(
				'SELECT email FROM beta_requests WHERE id=$1 AND accepted_at IS NULL FOR UPDATE',
				[id]
			)
			if (!row) throw new NotFoundException()
			const code = randomBytes(16).toString('hex')
			await manager.query(
				"UPDATE beta_requests SET invite_digest=$1, expires_at=now()+interval '7 days' WHERE id=$2",
				[inviteDigest(code), id]
			)
			await this.mail.send(row.email, 'invite', code, randomUUID())
			return { sent: true }
		})
	}
}
