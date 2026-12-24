import {
	writeLock,
	readLock,
	uniqueViolation
} from '../../common/database/dialect'
import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException
} from '@nestjs/common'
import { DataSource, QueryFailedError } from 'typeorm'
import {
	CreatePlanAdminDto,
	PlanResponseAdminDto,
	UpdatePlanAdminDto
} from './dto/admin-plan.dto'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'
import { PaginationRequest } from '../../common/interfaces/pagination.interface'
import { PlansRepository } from './plans.repository'
import { User } from '../users/entities/user.entity'
import { Plan } from './entities/plan.entity'
import { PlanResponseUserDto } from './dto/user-plan.dto'
import { PlanAdminMapper, PlanUserMapper } from './plans.mapper'
import { Pagination } from '../../common/helpers/pagination.helper'
@Injectable()
export class PlansService {
	constructor(
		private readonly planRepository: PlansRepository,
		private readonly userMapper: PlanUserMapper,
		private readonly adminMapper: PlanAdminMapper,
		private readonly dataSource: DataSource
	) {}
	async choosePlan(user: User, id: number): Promise<PlanResponseUserDto> {
		return this.dataSource.transaction(async (manager) => {
			// Read current counters under a lock; request.user may be stale.
			const current = await manager.findOne(User, {
				where: { id: user.id },
				loadEagerRelations: false,
				lock: writeLock
			})
			if (!current) throw new NotFoundException('User Not Found!')
			const plan = await manager.findOne(Plan, {
				where: { id },
				lock: readLock
			})
			if (!plan) throw new NotFoundException('Plan Not Found!')
			if (current.planId !== id) {
				const update: Partial<User> = { planId: id }
				if (current.totalSessions === 0)
					update.avgSessionSecs = plan.defaultSessionSecs ?? 0
				await manager.update(User, current.id, update)
			}
			return this.userMapper.toDto(plan)
		})
	}
	async findAllUserPlans(
		_user: User,
		pagination: PaginationRequest
	): Promise<PaginationResponseDto<PlanResponseUserDto>> {
		const [plans, count] =
			await this.planRepository.findAllPlansAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			plans.map((plan) => this.userMapper.toDto(plan))
		)
	}
	async createByAdmin(dto: CreatePlanAdminDto): Promise<PlanResponseAdminDto> {
		const plan = this.adminMapper.toCreateEntity(dto)
		this.validatePlan(plan)
		try {
			return this.adminMapper.toDto(await this.planRepository.save(plan))
		} catch (error) {
			this.rethrowConflict(error)
		}
	}
	async findAllByAdmin(
		pagination: PaginationRequest
	): Promise<PaginationResponseDto<PlanResponseAdminDto>> {
		const [plans, count] =
			await this.planRepository.findAllPlansAndCount(pagination)
		return Pagination.of(
			pagination,
			count,
			plans.map((plan) => this.adminMapper.toDto(plan))
		)
	}
	async findOneByAdmin(id: number): Promise<PlanResponseAdminDto> {
		return this.adminMapper.toDto(await this.getPlan(id))
	}
	async updateByAdmin(
		id: number,
		dto: UpdatePlanAdminDto
	): Promise<PlanResponseAdminDto> {
		const plan = this.adminMapper.toUpdateEntity(await this.getPlan(id), dto)
		this.validatePlan(plan)
		try {
			return this.adminMapper.toDto(await this.planRepository.save(plan))
		} catch (error) {
			this.rethrowConflict(error)
		}
	}
	async removeByAdmin(id: number): Promise<void> {
		await this.dataSource.transaction(async (manager) => {
			const plan = await manager.findOne(Plan, {
				where: { id },
				lock: writeLock
			})
			if (!plan) throw new NotFoundException('Plan Not Found!')
			if (await manager.existsBy(User, { planId: id }))
				throw new ConflictException('This plan is assigned to users')
			await manager.delete(Plan, id)
		})
	}
	private async getPlan(id: number): Promise<Plan> {
		const plan = await this.planRepository.findOneBy({ id })
		if (!plan) throw new NotFoundException('Plan Not Found!')
		return plan
	}
	private validatePlan(plan: Plan) {
		for (const value of [
			plan.defaultSessionSecs,
			plan.escalationMinSessions,
			plan.escalationStepPercent,
			plan.escalationCeilingSecs
		]) {
			if (
				value != null &&
				(!Number.isInteger(value) || value < 1 || value > 2147483647)
			)
				throw new BadRequestException(
					'Plan durations and escalation values must be positive integers'
				)
		}
		if (
			plan.escalationEnabled &&
			(plan.escalationMinSessions == null || plan.escalationStepPercent == null)
		)
			throw new BadRequestException(
				'Escalation requires a minimum session count and a step percentage'
			)
		if (
			plan.defaultSessionSecs != null &&
			plan.escalationCeilingSecs != null &&
			plan.defaultSessionSecs > plan.escalationCeilingSecs
		)
			throw new BadRequestException(
				'Escalation ceiling cannot be below the starting duration'
			)
	}
	private rethrowConflict(error: unknown): never {
		if (
			error instanceof QueryFailedError &&
			uniqueViolation((error.driverError as { code?: string }).code)
		)
			throw new ConflictException('Plan name already exists')
		throw error
	}
}
