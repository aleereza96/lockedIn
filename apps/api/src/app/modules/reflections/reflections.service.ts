import { NotImplementedException } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { ReflectionsRepository } from './reflections.repository'
import { ReflectionAdminMapper } from './reflections.mapper'
import { type PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'
import {
	ReflectionAdminResponseDto,
	UpdateReflectionAdminDto
} from './dto/admin-reflection.dto'

@Injectable()
export class ReflectionsService {
	constructor(
		private readonly userRepository: ReflectionsRepository,
		private readonly adminMapper: ReflectionAdminMapper
	) {}

	async findAll(
		pagination: PaginationRequest
	): Promise<PaginationResponseDto<ReflectionAdminResponseDto>> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	async findOne(id: number): Promise<ReflectionAdminResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	async update(
		id: number,
		updateReflectionDto: UpdateReflectionAdminDto
	): Promise<ReflectionAdminResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	async remove(id: number): Promise<void> {
		throw new NotImplementedException('This feature is not implemented yet')
	}
}
