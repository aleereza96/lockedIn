import { timestamp, enumType } from '../../../common/database/dialect'
import { Entity, Index } from 'typeorm'
import { Column, ManyToOne, OneToMany, OneToOne, JoinColumn } from 'typeorm'
import { SyncEntity, syncIdentity } from '../../../common/database/sync.entity'
import { FocusRating, SessionStatus } from '../sessions.types'
import { User } from '../../users/entities/user.entity'
import { DumpItem } from '../../dumps/entities/dump.entity'
import { Topic } from '../../topics/entities/topic.entity'
import { SessionPause } from '../../session-pauses/entities/session-pause.entity'
import { Reflection } from '../../reflections/entities/reflection.entity'

@Entity('sessions')
@Index('UQ_sessions_active_owner', ['userId'], {
	unique: true,
	where: `"status" = 'active'`
})
@Index('IDX_sessions_owner_history', ['userId', 'status', 'endedAt'])
export class Session extends SyncEntity {
	@ManyToOne(() => User, (user) => user.sessions, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User

	@Column()
	userId: number

	@ManyToOne(() => Topic, (topic) => topic.sessions, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'topicId' })
	topic: Topic

	@Column()
	topicId: number

	@Column({ name: 'started_at', type: timestamp })
	startedAt: Date

	@Column({
		name: 'ended_at',
		type: timestamp,
		nullable: true
	})
	endedAt: Date | null

	@Column({ name: 'duration_secs', type: 'int', default: 0 })
	durationSecs: number

	@Column({ name: 'net_focus_secs', type: 'int', default: 0 })
	netFocusSecs: number

	@Column({ name: 'target_secs', type: 'int' })
	targetSecs: number

	@Column({ name: 'hit_goal', type: 'boolean', default: false })
	hitGoal: boolean

	@Column({
		type: enumType,
		enum: SessionStatus,
		default: SessionStatus.ACTIVE
	})
	status: SessionStatus

	@Column({
		name: 'auto_closed_at',
		type: timestamp,
		nullable: true
	})
	autoClosedAt: Date | null

	@Column({ type: 'text', nullable: true })
	notes: string | null

	@Column({ ...syncIdentity, name: 'note_sync_id' })
	noteSyncId: string

	@Column({ name: 'note_version', type: 'int', default: 0, select: false })
	noteVersion: number

	@Column({
		name: 'note_deleted_at',
		type: timestamp,
		nullable: true,
		select: false
	})
	noteDeletedAt: Date | null

	@Column({
		name: 'focus_rating',
		type: 'int',
		nullable: true,
		comment: '0 = struggled, 1 = okay, 2 = deep focus'
	})
	focusRating: FocusRating | null

	@OneToMany(() => SessionPause, (pause) => pause.session)
	pauses: SessionPause[]

	@OneToOne(() => Reflection, (reflection) => reflection.session)
	reflection: Reflection

	@OneToMany(() => DumpItem, (dumpItem) => dumpItem.session)
	dumpItems: DumpItem[]
}
