import { Session } from './entities/session.entity'
import { SessionStatus } from './sessions.types'
import { SessionResponseDto } from './dto/user-session.dto'
export function sessionTiming(session: Session, at: Date) {
	const start = session.startedAt.getTime(),
		end = Math.max(start, (session.endedAt ?? at).getTime())
	const pausedMs = session.pauses.reduce(
		(total, pause) =>
			total +
			Math.max(
				0,
				Math.min(end, (pause.resumedAt ?? session.endedAt ?? at).getTime()) -
					Math.max(start, pause.pausedAt.getTime())
			),
		0
	)
	return {
		durationSecs: Math.floor((end - start) / 1000),
		netFocusSecs: Math.floor(Math.max(0, end - start - pausedMs) / 1000)
	}
}
export function sessionSnapshot(
	session: Session,
	at: Date
): SessionResponseDto {
	const time =
		session.status === SessionStatus.ACTIVE
			? sessionTiming(session, at)
			: {
					durationSecs: session.durationSecs,
					netFocusSecs: session.netFocusSecs
				}
	return {
		id: session.id,
		topicId: session.topicId,
		startedAt: session.startedAt,
		endedAt: session.endedAt,
		...time,
		targetSecs: session.targetSecs,
		hitGoal: time.netFocusSecs >= session.targetSecs,
		status: session.status,
		isPaused:
			session.status === SessionStatus.ACTIVE &&
			session.pauses.some(
				(p) => p.resumedAt === null && p.durationSecs === null
			),
		autoClosedAt: session.autoClosedAt,
		notes: session.notes,
		focusRating: session.focusRating,
		pauses: session.pauses
			.slice()
			.sort((a, b) => a.id - b.id)
			.map((p) => ({
				id: p.id,
				sessionId: p.sessionId,
				pausedAt: p.pausedAt,
				resumedAt: p.resumedAt,
				durationSecs: p.durationSecs,
				createdAt: p.createdAt,
				updatedAt: p.updatedAt
			})),
		createdAt: session.createdAt
	}
}
