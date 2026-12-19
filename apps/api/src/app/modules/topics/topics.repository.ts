import { desktop, searchOperator } from '../../common/database/dialect'
import { Reflection } from '../reflections/entities/reflection.entity'
import { Injectable, NotFoundException } from '@nestjs/common'
import { DataSource, EntityManager } from 'typeorm'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
import { Topic } from './entities/topic.entity'
import { Session } from '../sessions/entities/session.entity'
import { SessionStatus } from '../sessions/sessions.types'
export async function summarizeTopics(
	manager: EntityManager,
	topics: Topic[]
): Promise<Topic[]> {
	if (!topics.length) return topics
	const rows = await manager
		.getRepository(Session)
		.createQueryBuilder('session')
		.innerJoin('session.topic', 'topic')
		.select('session.topicId', 'topicId')
		.addSelect('COUNT(*)', 'sessionCount')
		.addSelect('COALESCE(SUM(session.netFocusSecs), 0)', 'totalFocusSecs')
		.addSelect('MAX(session.endedAt)', 'lastStudiedAt')
		.where('session.topicId IN (:...ids)', {
			ids: topics.map((topic) => topic.id)
		})
		.andWhere('session.userId = topic.userId')
		.andWhere('session.status IN (:...statuses)', {
			statuses: [SessionStatus.COMPLETED, SessionStatus.SAVED]
		})
		.groupBy('session.topicId')
		.getRawMany<{
			topicId: number
			sessionCount: string
			totalFocusSecs: string
			lastStudiedAt: string | null
		}>()
	const reflections = await manager
		.getRepository(Reflection)
		.createQueryBuilder('reflection')
		.innerJoin('reflection.session', 'session')
		.innerJoin('session.topic', 'topic')
		.select('session.topicId', 'topicId')
		.addSelect('substr(reflection.body, 1, 280)', 'snippet')
		.distinctOn(['session.topicId'])
		.where('session.topicId IN (:...ids)', {
			ids: topics.map((topic) => topic.id)
		})
		.andWhere(
			'reflection.userId = session.userId AND session.userId = topic.userId'
		)
		.andWhere('session.status IN (:...statuses)', {
			statuses: [SessionStatus.COMPLETED, SessionStatus.SAVED]
		})
		.orderBy('session.topicId', 'ASC')
		.addOrderBy('session.endedAt', 'DESC', 'NULLS LAST')
		.addOrderBy('reflection.id', 'DESC')
		.getRawMany<{ topicId: number; snippet: string }>()
	const snippets = new Map(
		reflections.reverse().map((row) => [Number(row.topicId), row.snippet])
	)
	const stats = new Map(rows.map((row) => [Number(row.topicId), row]))
	return topics.map((topic) =>
		Object.assign(topic, {
			sessionCount: Number(stats.get(topic.id)?.sessionCount ?? 0),
			totalFocusSecs: Number(stats.get(topic.id)?.totalFocusSecs ?? 0),
			lastStudiedAt: stats.get(topic.id)?.lastStudiedAt
				? new Date(stats.get(topic.id)!.lastStudiedAt! + (desktop ? 'Z' : ''))
				: null,
			latestReflectionSnippet: snippets.get(topic.id) ?? null
		})
	)
}
@Injectable()
export class TopicsRepository extends AbstractRepository<Topic> {
	constructor(private dataSource: DataSource) {
		super(Topic, dataSource)
	}
	async findAllTopicsAndCount(
		input: PaginationRequest,
		userId?: number
	): Promise<[Topic[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'label',
			'createdAt',
			'updatedAt'
		])
		const query = this.createQueryBuilder('topic').orderBy(
			`topic.${sortBy}`,
			sortOrder
		)
		if (sortBy !== 'id') query.addOrderBy('topic.id', sortOrder)
		if (userId !== undefined) query.where('topic.userId = :userId', { userId })
		if (keyword)
			query.andWhere(`topic.label ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		const [topics, count] = await query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
		return [await summarizeTopics(this.manager, topics), count]
	}
	async findSummary(id: number, userId?: number): Promise<Topic> {
		const topic = await this.findOneBy({
			id,
			...(userId === undefined ? {} : { userId })
		})
		if (!topic) throw new NotFoundException('Topic Not Found!')
		return (await summarizeTopics(this.manager, [topic]))[0]
	}
}
