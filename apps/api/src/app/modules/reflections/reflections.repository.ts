import { searchOperator } from '../../common/database/dialect'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
import { Reflection } from './entities/reflection.entity'
@Injectable()
export class ReflectionsRepository extends AbstractRepository<Reflection> {
	constructor(private dataSource: DataSource) {
		super(Reflection, dataSource)
	}
	async findAllReflectionsAndCount(
		input: PaginationRequest,
		userId?: number
	): Promise<[Reflection[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'sessionId',
			'createdAt',
			'updatedAt'
		])
		const query = this.createQueryBuilder('reflection')
			.innerJoinAndSelect('reflection.session', 'session')
			.orderBy(`reflection.${sortBy}`, sortOrder)
		if (sortBy !== 'id') query.addOrderBy('reflection.id', sortOrder)
		query.where('session.userId = reflection.userId')
		if (userId !== undefined)
			query.andWhere('reflection.userId = :userId', { userId })
		if (keyword)
			query.andWhere(`reflection.body ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		return query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
	}
}
