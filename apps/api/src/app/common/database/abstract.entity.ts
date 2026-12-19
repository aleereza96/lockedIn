import { desktop, timestamp } from './dialect'
import {
	CreateDateColumn,
	UpdateDateColumn,
	PrimaryGeneratedColumn
} from 'typeorm'
import { AbstractEntityInterface } from '../interfaces/abstract-entity.interface'

export abstract class AbstractEntity implements AbstractEntityInterface {
	@PrimaryGeneratedColumn()
	id: number

	@CreateDateColumn({
		name: 'created_at',
		type: timestamp,
		default: () => (desktop ? 'CURRENT_TIMESTAMP' : 'now()'),
		update: false,
		nullable: false
	})
	createdAt: Date

	@UpdateDateColumn({
		name: 'updated_at',
		type: timestamp,
		default: () => (desktop ? 'CURRENT_TIMESTAMP' : 'now()'),
		onUpdate: 'now()',
		nullable: false
	})
	updatedAt: Date
}
