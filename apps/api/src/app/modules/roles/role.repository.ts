import { searchOperator } from '../../common/database/dialect'
import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Role } from './role.entity'
import { AbstractRepository } from '../../common/database/abstract.repository'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { queryPagination } from '../../common/helpers/query-pagination'
@Injectable()
export class RoleRepository extends AbstractRepository<Role> {
	constructor(private dataSource: DataSource) {
		super(Role, dataSource)
	}
	async findAllRolesAndCount(
		input: PaginationRequest
	): Promise<[Role[], number]> {
		const { page, limit, sortBy, sortOrder, keyword } = queryPagination(input, [
			'id',
			'name',
			'createdAt',
			'updatedAt'
		])
		const query = this.createQueryBuilder('role')
			.leftJoinAndSelect('role.permissions', 'permission')
			.orderBy(`role.${sortBy}`, sortOrder)
		if (sortBy !== 'id') query.addOrderBy('role.id', sortOrder)
		if (keyword)
			query.where(`role.name ${searchOperator} :keyword`, {
				keyword: `%${keyword}%`
			})
		return query
			.skip((page - 1) * limit)
			.take(limit)
			.getManyAndCount()
	}
	findOneRole(id: number) {
		return this.findOne({ where: { id }, relations: { permissions: true } })
	}
}
