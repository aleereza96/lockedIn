import {
	Injectable,
	OnApplicationBootstrap,
	OnApplicationShutdown
} from '@nestjs/common'
import { DataSource } from 'typeorm'
import { SessionsService } from './sessions.service'
import { Session } from './entities/session.entity'
import { SessionStatus } from './sessions.types'
import { SessionClock, PAUSE_TIMEOUT_MS } from './session-clock'
import { LoggerService } from '../../common/logger/logger.service'
@Injectable()
export class SessionExpiryService
	implements OnApplicationBootstrap, OnApplicationShutdown
{
	private timer?: ReturnType<typeof setInterval>
	private running?: Promise<number>
	constructor(
		private readonly source: DataSource,
		private readonly sessions: SessionsService,
		private readonly clock: SessionClock,
		private readonly logger: LoggerService
	) {}
	onApplicationBootstrap() {
		// Desktop schedules sweeps on the same queue as API calls.
		if (this.source.options.type === 'better-sqlite3') return
		this.timer = setInterval(() => {
			void this.run().catch(() =>
				this.logger.error(
					'Session expiry sweep failed',
					undefined,
					'SessionExpiry'
				)
			)
		}, 60000)
		this.timer.unref()
	}
	async onApplicationShutdown() {
		if (this.timer) clearInterval(this.timer)
		await this.running?.catch(() => {})
	}
	run(): Promise<number> {
		if (this.running) return this.running
		this.running = this.sweep().finally(() => {
			this.running = undefined
		})
		return this.running
	}
	private async sweep(): Promise<number> {
		const rows = await this.source
			.getRepository(Session)
			.createQueryBuilder('session')
			.innerJoin('session.pauses', 'pause')
			.select('session.userId', 'userId')
			.where('session.status = :status', { status: SessionStatus.ACTIVE })
			.andWhere('pause.resumedAt IS NULL AND pause.durationSecs IS NULL')
			.andWhere('pause.pausedAt <= :cutoff', {
				cutoff: new Date(this.clock.now().getTime() - PAUSE_TIMEOUT_MS)
			})
			.orderBy('pause.pausedAt', 'ASC')
			.addOrderBy('session.userId', 'ASC')
			.limit(100)
			.getRawMany<{ userId: number }>()
		let closed = 0
		for (const row of rows) {
			try {
				if (await this.sessions.closeExpiredForUser(Number(row.userId)))
					closed++
			} catch {
				this.logger.error(
					'Could not close an expired session',
					undefined,
					'SessionExpiry'
				)
			}
		}
		return closed
	}
}
