import { ConflictException, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { User } from '../users/entities/user.entity'
import { Session } from '../sessions/entities/session.entity'
import { SessionStatus } from '../sessions/sessions.types'
import { SessionsService } from '../sessions/sessions.service'
import { ProgressionSettings } from './progression-settings.entity'
import {
	ProgressionSettingsDto,
	ProgressionSuggestionDto,
	UpdateProgressionSettingsDto
} from './progression.dto'
import { lockGraph } from '../../common/database/graph-write'
@Injectable()
export class ProgressionService {
	constructor(
		private readonly source: DataSource,
		private readonly sessions: SessionsService
	) {}
	async settings(user: User): Promise<ProgressionSettingsDto> {
		const current = await this.source
			.getRepository(User)
			.findOneByOrFail({ id: user.id })
		const preference = await this.source
			.getRepository(ProgressionSettings)
			.findOneBy({ userId: user.id })
		return {
			enabled:
				preference?.escalationEnabled ??
				current.plan?.escalationEnabled ??
				false,
			override: preference?.escalationEnabled ?? null
		}
	}
	async updateSettings(
		user: User,
		dto: UpdateProgressionSettingsDto
	): Promise<ProgressionSettingsDto> {
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const current = await manager.findOneByOrFail(User, { id: user.id })
			if (!current.plan)
				throw new ConflictException(
					'Choose a plan before changing progression settings'
				)
			if (dto.escalationEnabled === null)
				await manager.delete(ProgressionSettings, { userId: user.id })
			else
				await manager.upsert(
					ProgressionSettings,
					{ userId: user.id, escalationEnabled: dto.escalationEnabled },
					['userId']
				)
			return {
				enabled: dto.escalationEnabled ?? current.plan.escalationEnabled,
				override: dto.escalationEnabled
			}
		})
	}
	async suggestion(user: User): Promise<ProgressionSuggestionDto> {
		// Recover any expired pause before reading the pre-session recommendation.
		await this.sessions.getActiveSession(user)
		return this.source.transaction(async (manager) => {
			await lockGraph(manager, user.id)
			const current = await manager.findOneByOrFail(User, { id: user.id })
			const preference = await manager.findOneBy(ProgressionSettings, {
				userId: user.id
			})
			const recent = await manager
				.getRepository(Session)
				.createQueryBuilder('session')
				.where('session.userId = :userId', { userId: user.id })
				.andWhere('session.status IN (:...states)', {
					states: [SessionStatus.COMPLETED, SessionStatus.SAVED]
				})
				.orderBy('session.endedAt', 'DESC')
				.addOrderBy('session.id', 'DESC')
				.take(5)
				.getMany()
			const average = recent.length
				? Math.round(
						recent.reduce((sum, session) => sum + session.netFocusSecs, 0) /
							recent.length
					)
				: current.avgSessionSecs
			const currentTarget =
				recent[0]?.targetSecs ?? current.plan?.defaultSessionSecs ?? null
			const quiet = (reason: string): ProgressionSuggestionDto => ({
				eligible: false,
				suggestedTargetSecs: null,
				currentAverageSecs: average,
				currentTargetSecs: currentTarget,
				reason
			})
			if (!current.plan) return quiet('no_plan')
			if (!(preference?.escalationEnabled ?? current.plan.escalationEnabled))
				return quiet('disabled')
			if (
				await manager.existsBy(Session, {
					userId: user.id,
					status: SessionStatus.ACTIVE
				})
			)
				return quiet('active_session')
			const minimum = current.plan.escalationMinSessions ?? 3
			const count = await manager
				.getRepository(Session)
				.createQueryBuilder('session')
				.where('session.userId = :userId', { userId: user.id })
				.andWhere('session.status IN (:...states)', {
					states: [SessionStatus.COMPLETED, SessionStatus.SAVED]
				})
				.getCount()
			if (count < minimum) return quiet('insufficient_history')
			// Do not turn early endings into a shorter target, or repeatedly push an unmet target.
			const recentTarget = Math.max(
				currentTarget ?? 0,
				...recent.map((session) => session.targetSecs)
			)
			if (average <= 0 || average < recentTarget)
				return quiet('recent_sessions_short')
			const percent = current.plan.escalationStepPercent ?? 25
			const ceiling = Math.min(
				current.plan.escalationCeilingSecs ?? 86400,
				86400
			)
			const suggested = Math.min(
				Math.ceil(average * (1 + percent / 100)),
				ceiling
			)
			if (suggested <= Math.max(average, recentTarget))
				return quiet('ceiling_reached')
			return {
				eligible: true,
				suggestedTargetSecs: suggested,
				currentAverageSecs: average,
				currentTargetSecs: currentTarget,
				reason: 'ready'
			}
		})
	}
}
