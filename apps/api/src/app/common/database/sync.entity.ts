import { Column } from 'typeorm'
import { AbstractEntity } from './abstract.entity'
import { desktop, timestamp } from './dialect'

// Managed by the database. Explicitly select these fields for sync work only.
// A server acknowledgement, not TypeORM's save(), advances the version.
export const syncIdentity = {
	type: desktop ? ('text' as const) : ('uuid' as const),
	unique: true,
	select: false,
	insert: false,
	update: false
}

export abstract class SyncEntity extends AbstractEntity {
	@Column({ ...syncIdentity, name: 'sync_id' })
	syncId: string

	@Column({ type: 'int', default: 0, select: false })
	version: number

	@Column({
		name: 'deleted_at',
		type: timestamp,
		nullable: true,
		select: false
	})
	deletedAt: Date | null
}
