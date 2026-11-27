import { EntityManager } from 'typeorm'
import { Session } from '../../modules/sessions/entities/session.entity'
import { SessionStatus } from '../../modules/sessions/sessions.types'
import { User } from '../../modules/users/entities/user.entity'
// Call while holding the owner's row lock. Recompute rather than increment, including after deletion.
export async function refreshSessionStatistics(
	manager: EntityManager,
	userId: number
): Promise<void> {
	const query = manager
		.getRepository(Session)
		.createQueryBuilder('session')
		.where('session.userId = :userId', { userId })
		.andWhere('session.status IN (:...statuses)', {
			statuses: [SessionStatus.COMPLETED, SessionStatus.SAVED]
		})
	const totalSessions = await query.getCount()
	const recent = await query
		.orderBy('session.endedAt', 'DESC')
		.addOrderBy('session.id', 'DESC')
		.take(5)
		.getMany()
	const user = await manager.findOneByOrFail(User, { id: userId })
	const avgSessionSecs = recent.length
		? Math.round(
				recent.reduce((total, session) => total + session.netFocusSecs, 0) /
					recent.length
			)
		: (user.plan?.defaultSessionSecs ?? 0)
	await manager.update(User, userId, { totalSessions, avgSessionSecs })
}
