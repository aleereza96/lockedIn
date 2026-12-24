import { desktop, searchOperator } from '../../common/database/dialect'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { SessionStatus } from './sessions.types'
import { Session } from './entities/session.entity'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
@Injectable()
export class SessionsRepository extends AbstractRepository<Session> {
	constructor(private dataSource: DataSource) {
		super(Session, dataSource)
	}
	async dailyFocus(
		userId: number,
		timeZone: string,
		from: string,
		through: string
	) {
		// Convert each instant before grouping so DST transitions follow local dates.
		const date = desktop
			? 'local_day(:timeZone, session.startedAt)'
			: 'CAST(timezone(:timeZone, session.startedAt) AS date)'
		return this.createQueryBuilder('session')
			.innerJoin('session.topic', 'topic')
			.select(
				desktop
					? `julianday(${date}) - julianday(:from)`
					: date + ' - CAST(:from AS date)',
				'offset'
			)
			.addSelect('SUM(session.netFocusSecs)', 'seconds')
			.where('session.userId = :userId AND topic.userId = :userId', { userId })
			.andWhere('session.status IN (:...statuses)', {
				statuses: [SessionStatus.COMPLETED, SessionStatus.SAVED]
			})
			.andWhere(date + ' BETWEEN :from AND :through', {
				timeZone,
				from,
				through
			})
			.groupBy('1')
			.getRawMany<{ offset: number; seconds: string }>()
	}

	async findAllSessionsAndCount(
		input: PaginationRequest,
		userId?: number
	): Promise<[Session[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'startedAt',
			'endedAt',
			'durationSecs',
			'netFocusSecs',
			'createdAt'
		])
		const query = this.createQueryBuilder('session')
			.leftJoinAndSelect('session.pauses', 'pause')
			.innerJoin('session.topic', 'topic')
			.orderBy(`session.${sortBy}`, sortOrder)
		if (sortBy !== 'id') query.addOrderBy('session.id', sortOrder)
		if (userId !== undefined)
			query.where('session.userId = :userId', { userId })
		if (keyword)
			query.andWhere(
				`(topic.label ${searchOperator} :keyword OR session.notes ${searchOperator} :keyword)`,
				{ keyword: `%${keyword}%` }
			)
		return query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
	}
}
