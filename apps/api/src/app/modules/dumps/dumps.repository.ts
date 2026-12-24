import { searchOperator } from '../../common/database/dialect'
import { BadRequestException, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { queryPagination } from '../../common/helpers/query-pagination'
import { DumpItem } from './entities/dump.entity'
import { DumpType, DumpsPaginationRequest } from './dumps.types'
export function dumpType(input: DumpsPaginationRequest): DumpType | undefined {
	const type = input.params?.type ?? input.type
	if (type !== undefined && !Object.values(DumpType).includes(type as DumpType))
		throw new BadRequestException('Invalid dump type')
	return type as DumpType | undefined
}
@Injectable()
export class DumpsRepository extends AbstractRepository<DumpItem> {
	constructor(private dataSource: DataSource) {
		super(DumpItem, dataSource)
	}
	async findAllDumpItemsAndCount(
		input: DumpsPaginationRequest,
		userId?: number
	): Promise<[DumpItem[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'sessionId',
			'type',
			'createdAt',
			'updatedAt'
		])
		const query = this.createQueryBuilder('dump')
			.orderBy(`dump.${sortBy}`, sortOrder)
			.addOrderBy('dump.id', sortOrder)
		if (userId !== undefined) query.where('dump.userId = :userId', { userId })
		const type = dumpType(input)
		if (type !== undefined) query.andWhere('dump.type = :type', { type })
		if (keyword)
			query.andWhere(`dump.body ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		return query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
	}
	async findUserGroups(
		input: DumpsPaginationRequest,
		userId: number
	): Promise<[Map<number, DumpItem[]>, number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'sessionId',
			'createdAt'
		])
		if (dumpType(input) === DumpType.TRASH) return [new Map(), 0]
		const base = this.createQueryBuilder('dump')
			.where('dump.userId = :userId', { userId })
			.andWhere('dump.type = :type', { type: DumpType.SAVE })
		if (keyword)
			base.andWhere(`dump.body ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		const count = await base
			.clone()
			.select('COUNT(DISTINCT dump.sessionId)', 'count')
			.getRawOne<{ count: string }>()
		const sort =
			sortBy === 'sessionId'
				? 'dump.sessionId'
				: sortBy === 'createdAt'
					? 'MAX(dump.createdAt)'
					: 'MAX(dump.id)'
		const rows = await base
			.clone()
			.select('dump.sessionId', 'sessionId')
			.groupBy('dump.sessionId')
			.orderBy(sort, sortOrder)
			.addOrderBy('dump.sessionId', sortOrder)
			.offset((page - 1) * limit)
			.limit(limit)
			.getRawMany<{ sessionId: number }>()
		const groups = new Map<number, DumpItem[]>(
			rows.map((row) => [Number(row.sessionId), []])
		)
		if (!groups.size) return [groups, Number(count?.count ?? 0)]
		const items = await base
			.andWhere('dump.sessionId IN (:...ids)', { ids: [...groups.keys()] })
			.orderBy('dump.createdAt', 'ASC')
			.addOrderBy('dump.id', 'ASC')
			.getMany()
		for (const item of items) groups.get(item.sessionId)!.push(item)
		return [groups, Number(count?.count ?? 0)]
	}
}
