import {
	Column,
	Entity,
	JoinColumn,
	OneToOne,
	PrimaryColumn,
	UpdateDateColumn
} from 'typeorm'
import { User } from '../users/entities/user.entity'
@Entity('progression_settings')
export class ProgressionSettings {
	@PrimaryColumn({ type: 'int' }) userId: number
	@OneToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User
	@Column({ type: 'boolean' }) escalationEnabled: boolean
	@UpdateDateColumn({
		type: 'timestamp with time zone',
		name: 'updated_at',
		default: () => 'now()'
	})
	updatedAt: Date
}
