import { searchOperator } from '../../common/database/dialect'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
import { Plan } from './entities/plan.entity'
@Injectable()
export class PlansRepository extends AbstractRepository<Plan> {
	constructor(private dataSource: DataSource) {
		super(Plan, dataSource)
	}
	async findAllPlansAndCount(
		input: PaginationRequest
	): Promise<[Plan[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'name',
			'displayName',
			'createdAt',
			'updatedAt'
		])
		const query = this.createQueryBuilder('plan')
			.orderBy(`plan.${sortBy}`, sortOrder)
			.skip((page - 1) * limit)
			.take(limit)
		if (keyword)
			query.where(
				`(plan.name ${searchOperator} :keyword OR plan.displayName ${searchOperator} :keyword)`,
				{ keyword: `%${keyword}%` }
			)
		return query.getManyAndCount()
	}
}
