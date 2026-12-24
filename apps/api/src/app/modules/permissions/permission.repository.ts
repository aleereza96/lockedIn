import { searchOperator } from '../../common/database/dialect'
import { BadRequestException, Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Permission } from './permission.entity'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
@Injectable()
export class PermissionRepository extends AbstractRepository<Permission> {
	constructor(private dataSource: DataSource) {
		super(Permission, dataSource)
	}
	async findAllPermissionsAndCount(
		input: PaginationRequest
	): Promise<[Permission[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'slug',
			'active',
			'createdAt',
			'updatedAt'
		])
		const active = input.params?.active
		if (
			active !== undefined &&
			!['true', 'false', true, false].includes(active)
		)
			throw new BadRequestException('active must be true or false')
		const query = this.createQueryBuilder('permission').orderBy(
			`permission.${sortBy}`,
			sortOrder
		)
		if (sortBy !== 'id') query.addOrderBy('permission.id', sortOrder)
		if (keyword)
			query.where(`permission.slug ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		if (active !== undefined)
			query.andWhere('permission.active=:active', {
				active: active === 'true' || active === true
			})
		return query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
	}
}
