import { timestamp } from '../../../common/database/dialect'
import { Entity, Index } from 'typeorm'
import { Column, ManyToOne, JoinColumn } from 'typeorm'
import { AbstractEntity } from '../../../common/database/abstract.entity'
import { Session } from '../../sessions/entities/session.entity'

@Entity('session_pauses')
@Index('UQ_session_pauses_open', ['sessionId'], {
	unique: true,
	where: '"resumed_at" IS NULL AND "duration_secs" IS NULL'
})
@Index('IDX_session_pauses_expiry', ['pausedAt', 'sessionId'], {
	where: '"resumed_at" IS NULL AND "duration_secs" IS NULL'
})
export class SessionPause extends AbstractEntity {
	@ManyToOne(() => Session, (session) => session.pauses, {
		onDelete: 'CASCADE'
	})
	@JoinColumn({ name: 'sessionId' })
	session: Session

	@Column()
	sessionId: number

	@Column({ name: 'paused_at', type: timestamp })
	pausedAt: Date

	@Column({
		name: 'resumed_at',
		type: timestamp,
		nullable: true
	})
	resumedAt: Date | null

	@Column({
		name: 'duration_secs',
		type: 'int',
		nullable: true,
		comment: 'Computed on resume or session close'
	})
	durationSecs: number | null
}
