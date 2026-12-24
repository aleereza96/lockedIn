import { writeLock } from './dialect'
import { NotFoundException } from '@nestjs/common'
import { EntityManager } from 'typeorm'
import { User } from '../../modules/users/entities/user.entity'
// Serialize graph mutations per owner so concurrent reparenting cannot form a cycle.
// Topics and edges acquire this same lock before reading graph relationships.
export async function lockGraph(
	manager: EntityManager,
	userId: number
): Promise<void> {
	const user = await manager.findOne(User, {
		where: { id: userId },
		loadEagerRelations: false,
		lock: writeLock
	})
	if (!user) throw new NotFoundException('User Not Found!')
}
