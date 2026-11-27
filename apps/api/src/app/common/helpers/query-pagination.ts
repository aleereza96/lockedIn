import { BadRequestException } from '@nestjs/common'
import { PaginationRequest } from '../interfaces/pagination.interface'
export function queryPagination(
	input: PaginationRequest,
	allowedSorts: string[]
) {
	const page = input.page ?? 1,
		limit = input.limit ?? 10
	if (
		!Number.isSafeInteger(page) ||
		page < 1 ||
		!Number.isSafeInteger(limit) ||
		limit < 1 ||
		limit > 100
	)
		throw new BadRequestException(
			'page must be a positive integer and limit must be between 1 and 100'
		)
	if (!Number.isSafeInteger((page - 1) * limit))
		throw new BadRequestException('page is too large')
	const sortBy = input.sortBy ?? 'id',
		sortOrder = input.sortOrder ?? 'ASC'
	if (!allowedSorts.includes(sortBy) || !['ASC', 'DESC'].includes(sortOrder))
		throw new BadRequestException('Invalid sort')
	const keyword = input.params?.keyword
	if (
		keyword !== undefined &&
		(typeof keyword !== 'string' || keyword.length > 200)
	)
		throw new BadRequestException('Invalid keyword')
	return { page, limit, sortBy, sortOrder, keyword }
}
