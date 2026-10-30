import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import {
	CreatePlanAdminDto,
	PlanResponseAdminDto,
	UpdatePlanAdminDto
} from './dto/admin-plan.dto'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PlansRepository } from './plans.repository'
import { User } from '../users/entities/user.entity'
import { PlanResponseUserDto } from './dto/user-plan.dto'
import { PlanAdminMapper, PlanUserMapper } from './plans.mapper'
import { Pagination } from '../../common/helpers/pagination.helper'

@Injectable()
export class PlansService {
	constructor(
		@InjectRepository(PlansRepository)
		private readonly planRepository: PlansRepository,
		private readonly userMapper: PlanUserMapper,
		private readonly adminMapper: PlanAdminMapper
	) {}

	async choosePlan(user: User, id: number): Promise<PlanResponseUserDto> {}

	async findAllUserPlans(
		user: User,
		pagination: PaginationRequest
	): Promise<PaginationResponseDto<PlanResponseUserDto>> {}

	async createByAdmin(
		createPlanDto: CreatePlanAdminDto
	): Promise<PlanResponseAdminDto> {
		const plan = this.adminMapper.toCreateEntity(createPlanDto)
		return await this.planRepository.save(plan)
	}

	async findAllByAdmin(
		pagination: PaginationRequest
	): Promise<PaginationResponseDto<PlanResponseAdminDto>> {
		const [plans, count] =
			await this.planRepository.findAllPlansAndCount(pagination)
		const cbFunc = this.adminMapper.toDto
		const responseDtos = plans.map(cbFunc)
		return Pagination.of(pagination, count, responseDtos)
	}

	async findOneByAdmin(id: number): Promise<PlanResponseAdminDto> {
		const planEntity = await this.planRepository.findOne({ where: { id } })
		if (!planEntity) {
			throw new NotFoundException('Plan Not Found!')
		}
		return this.adminMapper.toDto(planEntity)
	}

	async updateByAdmin(
		id: number,
		updatePlanDto: UpdatePlanAdminDto
	): Promise<PlanResponseAdminDto> {
		const plan = await this.planRepository.findOne({ where: { id } })
		if (!plan) {
			throw new NotFoundException('Plan Not Found!')
		}
		const planEntity = this.adminMapper.toUpdateEntity(plan, updatePlanDto)
		const planDto = await this.planRepository.save(planEntity)
		return this.adminMapper.toDto(planDto)
	}

	async removeByAdmin(id: number): Promise<void> {
		const plan = await this.planRepository.findOne({ where: { id } })
		if (!plan) {
			throw new NotFoundException('Plan Not Found!')
		}
		await this.planRepository.delete(plan)
		return
	}
}
