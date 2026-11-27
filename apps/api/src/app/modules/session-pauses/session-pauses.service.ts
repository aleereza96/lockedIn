import { Injectable } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { Session } from '../sessions/entities/session.entity'
import { SessionPause } from './entities/session-pause.entity'
// Lifecycle primitives only: no standalone endpoint can rewrite pause timestamps.
@Injectable()
export class SessionPausesService {
	open(session: Session): SessionPause | undefined {
		return session.pauses.find(
			(pause) => pause.resumedAt === null && pause.durationSecs === null
		)
	}
	async pause(
		manager: EntityManager,
		session: Session,
		at: Date
	): Promise<void> {
		if (this.open(session)) return
		const pause = await manager.save(
			SessionPause,
			manager.create(SessionPause, {
				sessionId: session.id,
				pausedAt: at,
				resumedAt: null,
				durationSecs: null
			})
		)
		session.pauses.push(pause)
	}
	async close(
		manager: EntityManager,
		session: Session,
		at: Date,
		resumed: boolean
	): Promise<void> {
		const pause = this.open(session)
		if (!pause) return
		pause.durationSecs = Math.max(
			0,
			Math.floor((at.getTime() - pause.pausedAt.getTime()) / 1000)
		)
		pause.resumedAt = resumed ? at : null
		await manager.save(SessionPause, pause)
	}
}
