import { Column, Entity, JoinTable, ManyToMany } from 'typeorm'
import { Permission } from '../permissions/permission.entity'
import { AbstractEntity } from '../../common/database/abstract.entity'
import { User } from '../users/entities/user.entity'

@Entity('role')
export class Role extends AbstractEntity {
	@Column()
	name: string

	@Column({ type: 'varchar', nullable: true })
	description: string | null

	@ManyToMany(() => User, (user) => user.roles)
	users: User[]

	@ManyToMany(() => Permission, (permission) => permission.roles)
	@JoinTable({ name: 'REL_SYSTEM_ROLE_PERMISSION' })
	permissions: Permission[]
}
