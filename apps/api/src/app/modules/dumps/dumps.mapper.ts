import { Injectable } from '@nestjs/common'
import { DumpItem } from './entities/dump.entity'
import { DumpType } from './dumps.types'
import {
	DumpItemResponseDto,
	SessionDumpResponseDto
} from './dto/dump-response.dto'
@Injectable()
export class DumpsAdminMapper {
	toDto(item: DumpItem): DumpItemResponseDto {
		return {
			id: item.id,
			sessionId: item.sessionId,
			userId: item.userId,
			body: item.body,
			type: item.type,
			createdAt: item.createdAt,
			updatedAt: item.updatedAt
		}
	}
}
@Injectable()
export class DumpsUserMapper {
	toSessionDto(sessionId: number, items: DumpItem[]): SessionDumpResponseDto {
		return {
			sessionId,
			items: items
				.filter((item) => item.type === DumpType.SAVE)
				.map((item) => ({
					id: item.id,
					sessionId: item.sessionId,
					body: item.body,
					type: DumpType.SAVE,
					createdAt: item.createdAt
				}))
		}
	}
}
