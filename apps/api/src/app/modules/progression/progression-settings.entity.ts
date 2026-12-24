import { desktop, timestamp } from '../../common/database/dialect'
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
		type: timestamp,
		name: 'updated_at',
		default: () => (desktop ? 'CURRENT_TIMESTAMP' : 'now()')
	})
	updatedAt: Date
}
