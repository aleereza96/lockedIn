import { NotImplementedException } from '@nestjs/common'
import { Injectable } from '@nestjs/common'
import {
	CreateSessionPauseDto,
	SessionPauseResponseDto,
	UpdateSessionPauseDto
} from './dto/session-pause.dto'
import { SessionPausesRepository } from './session-pauses.repository'
import { SessionPauseMapper } from './session-pauses.mapper'

@Injectable()
export class SessionPausesService {
	constructor(
		private readonly sessionPauseRepository: SessionPausesRepository,
		private readonly sessionPauseMapper: SessionPauseMapper
	) {}

	async create(
		createSessionPauseDto: CreateSessionPauseDto
	): Promise<SessionPauseResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	async findOne(id: number): Promise<SessionPauseResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}

	async update(
		id: number,
		updateSessionPauseDto: UpdateSessionPauseDto
	): Promise<SessionPauseResponseDto> {
		throw new NotImplementedException('This feature is not implemented yet')
	}
}
