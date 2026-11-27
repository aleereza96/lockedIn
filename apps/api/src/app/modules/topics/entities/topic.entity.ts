import { Entity } from 'typeorm'
import { Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm'
import { AbstractEntity } from '../../../common/database/abstract.entity'
import { User } from '../../users/entities/user.entity'
import { Session } from '../../sessions/entities/session.entity'
import { Edge } from '../../edges/entities/edge.entity'

@Entity('topics')
export class Topic extends AbstractEntity {
	// Computed by topic queries, never persisted as columns.
	sessionCount = 0
	totalFocusSecs = 0
	lastStudiedAt: Date | null = null
	latestReflectionSnippet: string | null = null
	@Column()
	label: string

	@Column({ type: 'varchar', nullable: true })
	color: string | null

	@Column({ name: 'parent_id', type: 'int', nullable: true })
	parentId: number | null

	@ManyToOne(() => Topic, { nullable: true, onDelete: 'SET NULL' })
	@JoinColumn({ name: 'parent_id' })
	parent: Topic

	@OneToMany(() => Topic, (topic) => topic.parent)
	children: Topic[]

	@ManyToOne(() => User, (user) => user.topics, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User

	@Column()
	userId: number

	@OneToMany(() => Session, (session) => session.topic)
	sessions: Session[]

	@OneToMany(() => Edge, (edge) => edge.fromTopic)
	edgesFrom: Edge[]

	@OneToMany(() => Edge, (edge) => edge.toTopic)
	edgesTo: Edge[]
}
