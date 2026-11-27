import { NotImplementedException } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import { DumpsRepository } from './dumps.repository'
import { DumpsAdminMapper, DumpsUserMapper } from './dumps.mapper'
import {
	CreateDumpItemAdminDto,
	CreateDumpItemDto
} from './dto/create-dump.dto'
import { User } from '../users/entities/user.entity'
import {
	DumpItemResponseDto,
	SessionDumpResponseDto
} from './dto/dump-response.dto'
import { DumpsPaginationRequest } from './dumps.types'
import { PaginationResponseDto } from '../../common/interfaces/pagination-response.interface'

@Injectable()
export class DumpsService {
	constructor(
		private readonly userRepository: DumpsRepository,
		private readonly userDumpMapper: DumpsUserMapper,
		private readonly adminDumpMapper: DumpsAdminMapper
	) {}

	public async createSessionDump(
		user: User,
		createSessionDumpDto: CreateDumpItemDto
	): Promise<SessionDumpResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async findAllUserDumps(
		user: User,
		pagination: DumpsPaginationRequest
	): Promise<PaginationResponseDto<SessionDumpResponseDto>> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async findBySessionId(
		user: User,
		id: number
	): Promise<SessionDumpResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async emptyTrash(user: User): Promise<void> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async create(
		createDumpDto: CreateDumpItemAdminDto
	): Promise<DumpItemResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async findAll(
		pagination: DumpsPaginationRequest
	): Promise<PaginationResponseDto<DumpItemResponseDto>> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async findOne(id: number): Promise<DumpItemResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	public async remove(id: number): Promise<void> {
		throw new NotImplementedException('This feature is not implemented yet')
	}
}
