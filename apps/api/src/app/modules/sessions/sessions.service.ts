import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { User } from '../users/entities/user.entity'
import { Topic } from '../topics/entities/topic.entity'
import { Session } from './entities/session.entity'
import { SessionStatus } from './sessions.types'
import { SessionsRepository } from './sessions.repository'
import {
	EndSessionDto,
	SessionResponseDto,
	StartSessionDto,
	UpdateSessionNotesDto
} from './dto/user-session.dto'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { SessionAdminResponseDto } from './dto/admin-session.dto'
import { Pagination } from '../../common/helpers/pagination.helper'
import { lockGraph } from '../../common/database/graph-write'
import { refreshSessionStatistics } from '../../common/database/session-statistics'
import { SessionPausesService } from '../session-pauses/session-pauses.service'
import { SessionClock, PAUSE_TIMEOUT_MS } from './session-clock'
import { sessionSnapshot, sessionTiming } from './session-snapshot'
@Injectable()
export class SessionsService {
	constructor(
		private readonly sessions: SessionsRepository,
		private readonly source: DataSource,
		private readonly pauses: SessionPausesService,
		private readonly clock: SessionClock
	) {}
	async start(user: User, dto: StartSessionDto): Promise<SessionResponseDto> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const at = this.clock.now()
			const active = await manager.findOne(Session, {
				where: { userId: user.id, status: SessionStatus.ACTIVE },
				relations: { pauses: true }
			})
			if (active) {
				await this.expireWithinTransaction(manager, active, at)
				if (active.status === SessionStatus.ACTIVE)
					throw new ConflictException('A session is already active')
			}
			if (
				!(await manager.existsBy(Topic, { id: dto.topicId, userId: user.id }))
			)
				throw new NotFoundException('Topic Not Found!')
			const current = await manager.findOneByOrFail(User, { id: user.id })
			if (!current.plan)
				throw new ConflictException('Choose a plan before starting a session')
			const targetSecs =
				dto.targetSecs ??
				(current.plan.defaultSessionSecs === null
					? null
					: current.avgSessionSecs || current.plan.defaultSessionSecs)
			if (
				targetSecs === null ||
				!Number.isInteger(targetSecs) ||
				targetSecs < 1 ||
				targetSecs > 86400
			)
				throw new BadRequestException(
					'Provide a targetSecs value between 1 and 86400'
				)
			const session = await manager.save(
				Session,
				manager.create(Session, {
					userId: user.id,
					topicId: dto.topicId,
					startedAt: at,
					endedAt: null,
					durationSecs: 0,
					netFocusSecs: 0,
					targetSecs,
					hitGoal: false,
					status: SessionStatus.ACTIVE,
					notes: null,
					focusRating: null,
					autoClosedAt: null
				})
			)
			session.pauses = []
			return sessionSnapshot(session, at)
		})
	}
	async stop(user: User, dto: EndSessionDto): Promise<SessionResponseDto> {
		return this.action(user.id, dto.sessionId, async (manager, session, at) => {
			if (session.status !== SessionStatus.ACTIVE) return
			if (dto.notes !== undefined) session.notes = dto.notes
			await this.finish(manager, session, at, SessionStatus.COMPLETED)
		})
	}
	async pause(user: User, sessionId: number): Promise<SessionResponseDto> {
		const result = await this.action(
			user.id,
			sessionId,
			async (manager, session, at) => {
				if (session.status !== SessionStatus.ACTIVE) return
				await this.pauses.pause(manager, session, at)
			}
		)
		if (result.status !== SessionStatus.ACTIVE)
			throw new ConflictException('This session has ended')
		return result
	}
	async resume(user: User, sessionId: number): Promise<SessionResponseDto> {
		const result = await this.action(
			user.id,
			sessionId,
			async (manager, session, at) => {
				if (session.status !== SessionStatus.ACTIVE) return
				await this.pauses.close(manager, session, at, true)
			}
		)
		if (result.status !== SessionStatus.ACTIVE)
			throw new ConflictException('This session has ended')
		return result
	}
	async updateNotes(
		user: User,
		dto: UpdateSessionNotesDto
	): Promise<SessionResponseDto> {
		const result = await this.action(
			user.id,
			dto.sessionId,
			async (manager, session) => {
				if (session.status !== SessionStatus.ACTIVE) return
				session.notes = dto.notes
				await manager.update(Session, session.id, { notes: dto.notes })
			}
		)
		if (result.status !== SessionStatus.ACTIVE)
			throw new ConflictException('This session has ended')
		return result
	}
	async getActiveSession(user: User): Promise<SessionResponseDto | null> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const session = await manager.findOne(Session, {
				where: { userId: user.id, status: SessionStatus.ACTIVE },
				relations: { pauses: true }
			})
			if (!session) return null
			const at = this.clock.now()
			await this.expireWithinTransaction(manager, session, at)
			return session.status === SessionStatus.ACTIVE
				? sessionSnapshot(session, at)
				: null
		})
	}
	async activity(user: User, timeZone: string) {
		await this.closeExpiredForUser(user.id)
		const through = new Intl.DateTimeFormat('sv-SE', { timeZone }).format(
			this.clock.now()
		)
		// Perform calendar arithmetic on date-only values, independent of server timezone.
		const first = new Date(through + 'T00:00:00Z')
		const distance = 11 * 7 + ((first.getUTCDay() + 6) % 7)
		first.setUTCDate(first.getUTCDate() - distance)
		const from = first.toISOString().slice(0, 10)
		const rows = await this.sessions.dailyFocus(
			user.id,
			timeZone,
			from,
			through
		)
		const seconds = Array<number>(distance + 1).fill(0)
		const unfinished = Array<number>(distance + 1).fill(0)
		for (const row of rows) {
			seconds[row.offset] = Number(row.seconds)
			unfinished[row.offset] = Number(row.unfinished)
		}
		return { from, through, timeZone, seconds, unfinished }
	}

	async findAllByUser(user: User, pagination: PaginationRequest) {
		await this.getActiveSession(user)
		const [sessions, count] = await this.sessions.findAllSessionsAndCount(
			pagination,
			user.id
		)
		return Pagination.of(
			pagination,
			count,
			sessions.map((session) => sessionSnapshot(session, this.clock.now()))
		)
	}
	async findOneByUser(user: User, id: number) {
		return this.action(user.id, id, async () => {})
	}
	async findAll(pagination: PaginationRequest) {
		const [sessions, count] =
			await this.sessions.findAllSessionsAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			sessions.map((session) => ({
				...sessionSnapshot(session, this.clock.now()),
				userId: session.userId
			}))
		)
	}
	async findOne(id: number): Promise<SessionAdminResponseDto> {
		const session = await this.requireAdminSession(id)
		return {
			...(await this.action(session.userId, id, async () => {})),
			userId: session.userId
		}
	}
	async pauseById(id: number): Promise<SessionAdminResponseDto> {
		const session = await this.requireAdminSession(id)
		return {
			...(await this.pause({ id: session.userId } as User, id)),
			userId: session.userId
		}
	}
	async remove(id: number): Promise<void> {
		const session = await this.requireAdminSession(id)
		await this.source.transaction(async (manager) => {
			await lockGraph(manager, session.userId)
			const current = await manager.findOneBy(Session, {
				id,
				userId: session.userId
			})
			if (!current) throw new NotFoundException('Session Not Found!')
			await manager.delete(Session, id)
			await refreshSessionStatistics(manager, session.userId)
		})
	}
	async closeExpiredForUser(userId: number): Promise<boolean> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, userId)
			const session = await manager.findOne(Session, {
				where: { userId, status: SessionStatus.ACTIVE },
				relations: { pauses: true }
			})
			return session
				? this.expireWithinTransaction(manager, session, this.clock.now())
				: false
		})
	}
	private async action(
		userId: number,
		id: number,
		operation: (
			manager: EntityManager,
			session: Session,
			at: Date
		) => Promise<void>
	): Promise<SessionResponseDto> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, userId)
			const session = await manager.findOne(Session, {
				where: { id, userId },
				relations: { pauses: true }
			})
			if (!session) throw new NotFoundException('Session Not Found!')
			const at = this.clock.now()
			await this.expireWithinTransaction(manager, session, at)
			await operation(manager, session, at)
			return sessionSnapshot(session, at)
		})
	}
	private async requireAdminSession(id: number): Promise<Session> {
		const session = await this.sessions.findOneBy({ id })
		if (!session) throw new NotFoundException('Session Not Found!')
		return session
	}
	async expireWithinTransaction(
		manager: EntityManager,
		session: Session,
		at: Date
	): Promise<boolean> {
		if (session.status !== SessionStatus.ACTIVE) return false
		const pause = this.pauses.open(session)
		if (!pause || at.getTime() - pause.pausedAt.getTime() < PAUSE_TIMEOUT_MS)
			return false
		await this.finish(
			manager,
			session,
			new Date(pause.pausedAt.getTime() + PAUSE_TIMEOUT_MS),
			SessionStatus.SAVED,
			at
		)
		return true
	}
	private async finish(
		manager: EntityManager,
		session: Session,
		endedAt: Date,
		status: SessionStatus,
		closedAt?: Date
	) {
		await this.pauses.close(manager, session, endedAt, false)
		session.endedAt = endedAt
		Object.assign(session, sessionTiming(session, endedAt))
		session.status = status
		session.hitGoal = session.netFocusSecs >= session.targetSecs
		session.autoClosedAt = closedAt ?? null
		// Update scalar columns only; pause rows are saved explicitly in this transaction.
		await manager.update(Session, session.id, {
			endedAt: session.endedAt,
			durationSecs: session.durationSecs,
			netFocusSecs: session.netFocusSecs,
			status,
			hitGoal: session.hitGoal,
			autoClosedAt: session.autoClosedAt,
			notes: session.notes
		})
		await refreshSessionStatistics(manager, session.userId)
	}
}
